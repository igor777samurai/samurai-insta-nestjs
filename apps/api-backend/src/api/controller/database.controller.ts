import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response as ExpressResponse } from 'express';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { CurrentUserId } from '../decorators/current-user-id.decorator';
import { DeleteAccountByEmailDto } from '../dto/delete-account.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('Database')
@Controller('database')
export class DatabaseController {
  constructor(
      @Inject('AUTH_SERVICE')
      private readonly authClient: ClientProxy,
      @Inject('POSTS_SERVICE')
      private readonly postsClient: ClientProxy,
      @Inject('FILE_SERVICE')
      private readonly fileClient: ClientProxy,
  ) {}

  // Сценарий 1: удаление текущего аккаунта по Bearer-токену
  @Delete('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete current authenticated user account',
    description:
        'Deletes the authenticated user account along with their posts, storage files, devices and tokens.',
  })
  @ApiNoContentResponse({
    description: 'Account successfully deleted.',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid.',
  })
  @ApiNotFoundResponse({
    description: 'User not found.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Internal server error.',
  })
  async deleteMe(
      @CurrentUserId() userId: number,
      @Res({ passthrough: true }) response: ExpressResponse,
  ) {
    await this.deleteUserAccountCascade(userId);

    response.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      path: '/api/v1/auth',
    });
  }

  // Сценарий 2: удаление любого тестового аккаунта по email (временная замена reset для фронтов)
  @Delete('account')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete account by email (for testing cleanup)',
    description:
        'Deletes a specific user by email along with all their posts, storage files, devices and tokens.',
  })
  @ApiNoContentResponse({
    description: 'Account successfully deleted.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid email.',
  })
  @ApiNotFoundResponse({
    description: 'User not found.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Internal server error.',
  })
  async deleteAccountByEmail(@Query() query: DeleteAccountByEmailDto) {
    const { userId } = await firstValueFrom(
        this.authClient
            .send<{ userId: number }>(
                { cmd: 'auth.get-user-id-by-email' },
                { email: query.email },
            )
            .pipe(
                catchError((error) => {
                  if (error?.statusCode === 404) {
                    return throwError(
                        () => new NotFoundException(error.message || 'User not found'),
                    );
                  }

                  return throwError(() => new InternalServerErrorException());
                }),
            ),
    );

    await this.deleteUserAccountCascade(userId);
  }

  private async deleteUserAccountCascade(userId: number): Promise<void> {
    // 1. Удаляем все посты пользователя (иначе БД не даст удалить User из-за onDelete: Restrict)
    const postsResult = await firstValueFrom(
        this.postsClient
            .send<{ deletedCount: number; fileKeys: string[] }>(
                { cmd: 'posts.delete-user-posts' },
                { authorId: userId },
            )
            .pipe(
                catchError(() =>
                    throwError(() => new InternalServerErrorException()),
                ),
            ),
    );

    // 2. Чистим картинки постов из Supabase Storage
    if (postsResult.fileKeys?.length > 0) {
      await firstValueFrom(
          this.fileClient.send(
              { cmd: 'files.delete' },
              { fileKeys: postsResult.fileKeys },
          ),
      ).catch((err) => {
        console.error(
            'Failed to cleanup storage files while deleting account:',
            err,
        );
      });

      const authResult = await firstValueFrom(
          this.authClient
              .send<{ deleted: boolean; avatarFileKey?: string | null }>(
                  { cmd: 'auth.delete-account' },
                  { userId },
              )
              .pipe(
                  catchError((error) => {
                    if (error?.statusCode === 404) {
                      return throwError(
                          () => new NotFoundException(error.message || 'User not found'),
                      );
                    }

                    return throwError(() => new InternalServerErrorException());
                  }),
              ),
      );

      if (authResult.avatarFileKey) {
        await firstValueFrom(
            this.fileClient.send(
                { cmd: 'files.delete' },
                { fileKeys: [authResult.avatarFileKey] },
            ),
        ).catch((err) => {
          console.error(
              'Failed to cleanup avatar while deleting account:',
              err,
          );
        });
      }
    }

    // 3. Удаляем самого пользователя (девайсы, токены и OAuth удалятся каскадом)
    await firstValueFrom(
        this.authClient
            .send({ cmd: 'auth.delete-account' }, { userId })
            .pipe(
                catchError((error) => {
                  if (error?.statusCode === 404) {
                    return throwError(
                        () => new NotFoundException(error.message || 'User not found'),
                    );
                  }

                  return throwError(() => new InternalServerErrorException());
                }),
            ),
    );
  }
}