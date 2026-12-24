import {
    BadRequestException,
    Body,
    ConflictException,
    Controller,
    Delete,
    ForbiddenException,
    Get,
    HttpCode,
    HttpStatus,
    Inject,
    InternalServerErrorException,
    NotFoundException,
    Param,
    ParseIntPipe,
    Post,
    Put,
    UnauthorizedException,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiBody,
    ApiConflictResponse,
    ApiConsumes,
    ApiNoContentResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiParam,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { CurrentUserId } from '../decorators/current-user-id.decorator';
import {
    AvatarResponseDto,
    MyProfileResponseDto,
    PublicProfileResponseDto,
    UpdateProfileDto,
} from '../dto/users.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { validateAvatarImage } from '../validators/avatar-image.validator';
import type { UploadedImageFile } from '../validators/post-images.validator';

interface UploadedStorageFile {
    url: string;
    fileKey: string;
}

@ApiTags('Users')
@Controller('users')
export class UsersController {
    constructor(
        @Inject('AUTH_SERVICE')
        private readonly authClient: ClientProxy,
        @Inject('POSTS_SERVICE')
        private readonly postsClient: ClientProxy,
        @Inject('FILE_SERVICE')
        private readonly fileClient: ClientProxy,
    ) {}

    // Получение своего полного профиля (для формы General Information)
    @Get('profile')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get current user profile settings' })
    @ApiOkResponse({ type: MyProfileResponseDto })
    @ApiUnauthorizedResponse({ description: 'Unauthorized' })
    @ApiNotFoundResponse({ description: 'User not found' })
    async getMyProfile(@CurrentUserId() userId: number) {
        try {
            return await firstValueFrom(
                this.authClient.send({ cmd: 'auth.get-my-profile' }, { userId }),
            );
        } catch (error) {
            this.rethrowRpcError(error);
        }
    }

    // UC-1 / UC-3: Заполнение и редактирование профиля
    @Put('profile')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Update current user profile' })
    @ApiBody({ type: UpdateProfileDto })
    @ApiOkResponse({ type: MyProfileResponseDto })
    @ApiBadRequestResponse({
        description: 'Validation failed or user is under 13',
    })
    @ApiUnauthorizedResponse({ description: 'Unauthorized' })
    @ApiConflictResponse({ description: 'Username is already taken' })
    @ApiNotFoundResponse({ description: 'User not found' })
    async updateProfile(
        @CurrentUserId() userId: number,
        @Body() dto: UpdateProfileDto,
    ) {
        try {
            return await firstValueFrom(
                this.authClient.send(
                    { cmd: 'auth.update-profile' },
                    {
                        userId,
                        username: dto.username,
                        firstName: dto.firstName,
                        lastName: dto.lastName,
                        dateOfBirth: dto.dateOfBirth ?? null,
                        countryId: dto.countryId ?? null,
                        cityId: dto.cityId ?? null,
                        aboutMe: dto.aboutMe ?? null,
                    },
                ),
            );
        } catch (error) {
            this.rethrowRpcError(error);
        }
    }

    // UC-2: Загрузка аватарки
    @Post('profile/avatar')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @HttpCode(HttpStatus.OK)
    @UseInterceptors(
        FileInterceptor('file', {
            limits: { fileSize: 25 * 1024 * 1024 },
        }),
    )
    @ApiConsumes('multipart/form-data')
    @ApiOperation({
        summary: 'Upload or replace user profile photo (avatar)',
        description: 'Uploads a JPEG/PNG photo (max 10 MB). Replaces previous avatar if exists.',
    })
    @ApiBody({
        schema: {
            type: 'object',
            required: ['file'],
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @ApiOkResponse({ type: AvatarResponseDto })
    @ApiBadRequestResponse({
        description: 'The photo must be less than 10 Mb and have JPEG or PNG format',
    })
    @ApiUnauthorizedResponse({ description: 'Unauthorized' })
    async uploadAvatar(
        @CurrentUserId() userId: number,
        @UploadedFile() rawFile: UploadedImageFile,
    ) {
        const validFile = validateAvatarImage(rawFile);

        let uploaded: UploadedStorageFile;
        try {
            uploaded = await firstValueFrom(
                this.fileClient.send<UploadedStorageFile>(
                    { cmd: 'files.upload' },
                    {
                        bufferBase64: validFile.buffer.toString('base64'),
                        originalName: validFile.originalname,
                        mimeType: validFile.mimetype,
                        folder: 'avatars',
                    },
                ),
            );
        } catch {
            throw new InternalServerErrorException('Failed to upload avatar');
        }

        try {
            const result = await firstValueFrom(
                this.authClient.send<{
                    avatarUrl: string;
                    oldAvatarFileKey: string | null;
                }>(
                    { cmd: 'auth.update-avatar' },
                    {
                        userId,
                        avatarUrl: uploaded.url,
                        avatarFileKey: uploaded.fileKey,
                    },
                ),
            );

            // Если у юзера была старая аватарка и она отличается от новой — удаляем её из Storage, это полюбому
            if (
                result.oldAvatarFileKey &&
                result.oldAvatarFileKey !== uploaded.fileKey
            ) {
                await firstValueFrom(
                    this.fileClient.send(
                        { cmd: 'files.delete' },
                        { fileKeys: [result.oldAvatarFileKey] },
                    ),
                ).catch((err) => {
                    console.error('Failed to cleanup old avatar:', err);
                });
            }

            return { avatarUrl: result.avatarUrl };
        } catch (error) {
            // Saga-компенсация: удаляем новый файл из Storage, если запись в БД не удалась, тут ПОДУМАЙ!!
            await firstValueFrom(
                this.fileClient.send(
                    { cmd: 'files.delete' },
                    { fileKeys: [uploaded.fileKey] },
                ),
            ).catch(() => undefined);

            this.rethrowRpcError(error);
        }
    }

    // UC-2: Удаление аватарки
    @Delete('profile/avatar')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete current user profile photo (avatar)' })
    @ApiNoContentResponse({ description: 'Avatar deleted successfully' })
    @ApiUnauthorizedResponse({ description: 'Unauthorized' })
    @ApiNotFoundResponse({ description: 'User not found' })
    async deleteAvatar(@CurrentUserId() userId: number) {
        let result: { deleted: boolean; avatarFileKey: string | null };

        try {
            result = await firstValueFrom(
                this.authClient.send({ cmd: 'auth.delete-avatar' }, { userId }),
            );
        } catch (error) {
            this.rethrowRpcError(error);
        }

        if (result.avatarFileKey) {
            await firstValueFrom(
                this.fileClient.send(
                    { cmd: 'files.delete' },
                    { fileKeys: [result.avatarFileKey] },
                ),
            ).catch((err) => {
                console.error('Failed to cleanup deleted avatar:', err);
            });
        }
    }

    // Публичный просмотр профиля для SSR (/profile/:userId)
    @Get(':userId/profile')
    @ApiOperation({
        summary: 'Get public user profile by user ID',
        description:
            'Public endpoint for SSR profile page. Returns public info and counters.',
    })
    @ApiParam({ name: 'userId', type: Number, example: 1 })
    @ApiOkResponse({ type: PublicProfileResponseDto })
    @ApiNotFoundResponse({ description: 'User not found' })
    async getPublicProfile(@Param('userId', ParseIntPipe) userId: number) {
        try {
            const [profile, postsCountResult] = await Promise.all([
                firstValueFrom(
                    this.authClient.send<{
                        id: number;
                        username: string | null;
                        firstName: string | null;
                        lastName: string | null;
                        aboutMe: string | null;
                        avatarUrl: string | null;
                    }>({ cmd: 'auth.get-public-profile' }, { userId }),
                ),
                firstValueFrom(
                    this.postsClient.send<{ totalPosts: number }>(
                        { cmd: 'posts.get-user-posts-count' },
                        { authorId: userId },
                    ),
                ),
            ]);

            return {
                ...profile,
                publicationsCount: postsCountResult.totalPosts,
                followersCount: 0,
                followingCount: 0,
            };
        } catch (error) {
            this.rethrowRpcError(error);
        }
    }

    private rethrowRpcError(error: unknown): never {
        const rpcErr = error as { statusCode?: number; message?: string };

        if (rpcErr?.statusCode === 400) {
            throw new BadRequestException(rpcErr.message);
        }
        if (rpcErr?.statusCode === 401) {
            throw new UnauthorizedException(rpcErr.message);
        }
        if (rpcErr?.statusCode === 403) {
            throw new ForbiddenException(rpcErr.message);
        }
        if (rpcErr?.statusCode === 404) {
            throw new NotFoundException(rpcErr.message);
        }
        if (rpcErr?.statusCode === 409) {
            throw new ConflictException(rpcErr.message);
        }

        throw new InternalServerErrorException('Internal server error');
    }
}