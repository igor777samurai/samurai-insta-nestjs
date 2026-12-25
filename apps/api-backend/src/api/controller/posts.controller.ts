import {
  BadRequestException,
  Body,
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
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';

import {
  CreatePostDto, GetPublicPostsQueryDto,
  GetUserPostsQueryDto,
  PaginatedPostsResponseDto,
  PostResponseDto, PublicMainPageResponseDto, PublicPostResponseDto,
  UpdatePostDto,
} from '../dto/posts.dto';
import {
  UploadedImageFile,
  validatePostImages,
} from '../validators/post-images.validator';
import { CurrentUserId } from '../decorators/current-user-id.decorator';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

interface UploadedStorageFile {
  url: string;
  fileKey: string;
}

@ApiTags('Posts')
@Controller('posts')
export class PostsController {
  constructor(
    @Inject('POSTS_SERVICE')
    private readonly postsClient: ClientProxy,
    @Inject('FILE_SERVICE')
    private readonly fileClient: ClientProxy,
    @Inject('AUTH_SERVICE')
    private readonly authClient: ClientProxy,
  ) {}

  @Get('ping')
  @ApiOperation({ summary: 'Posts microservice health check' })
  @ApiOkResponse({ description: 'Posts microservice is alive' })
  async ping() {
    return firstValueFrom(this.postsClient.send({ cmd: 'posts.ping' }, {}));
  }
  // Держать паскуду выше @Get(':postId') чтобы строка "public" не попала в ParseIntPipe
  @Get('public')
  @ApiOperation({
    summary: 'Get public main page data',
    description:
        'Public endpoint for main page SSG/ISR. Returns registered users count and 4 latest posts.',
  })
  @ApiOkResponse({
    description: 'Registered users count and latest public posts',
    type: PublicMainPageResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  async getPublicMainPage(@Query() query: GetPublicPostsQueryDto) {
    try {
      const limit = query.limit ? Number(query.limit) : 4;

      const [usersResult, items] = await Promise.all([
        firstValueFrom(
            this.authClient.send<{ totalUsers: number }>(
                { cmd: 'auth.get-users-count' },
                {},
            ),
        ),
        firstValueFrom(
            this.postsClient.send<PublicPostResponseDto[]>(
                { cmd: 'posts.get-public-posts' },
                { limit },
            ),
        ),
      ]);

      return {
        totalUsers: usersResult.totalUsers,
        items,
      };
    } catch (error) {
      this.rethrowRpcError(error);
    }
  }

  // UC-4: Просмотр постов пользователя (доступно всем без авторизации, курсорная пагинация по 8 шт)
  @Get('user/:userId')
  @ApiOperation({
    summary: 'Get user posts with cursor pagination',
    description:
      'Public endpoint. Returns posts sorted from newest to oldest (default 8 per page).',
  })
  @ApiParam({ name: 'userId', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Paginated list of user posts',
    type: PaginatedPostsResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid userId or query parameters' })
  async getUserPosts(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: GetUserPostsQueryDto,
  ) {
    try {
      return await firstValueFrom(
        this.postsClient.send(
          { cmd: 'posts.get-user-posts' },
          {
            userId,
            cursor: query.cursor ? Number(query.cursor) : undefined,
            limit: query.limit ? Number(query.limit) : 8,
          },
        ),
      );
    } catch (error) {
      this.rethrowRpcError(error);
    }
  }

  // Просмотр одного конкретного поста (публично)
  @Get(':postId')
  @ApiOperation({ summary: 'Get single post by ID' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  @ApiOkResponse({ type: PublicPostResponseDto  })
  @ApiNotFoundResponse({ description: 'Post not found' })
  async getPostById(@Param('postId', ParseIntPipe) postId: number) {
    try {
      return await firstValueFrom(
        this.postsClient.send({ cmd: 'posts.get-by-id' }, { postId }),
      );
    } catch (error) {
      this.rethrowRpcError(error);
    }
  }

  // UC-1: Добавление поста с загрузкой фото (до 10 фото, <= 20MB, JPEG/PNG)
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @UseInterceptors(
    FilesInterceptor('files', 11, {
      // Ставим чуть больше 20 МБ на уровне Multer, чтобы валидатор отдал точное сообщение из ТЗ
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Create a new post with photos',
    description:
      'Uploads 1-10 JPEG/PNG photos (max 20MB each) to Supabase Storage and creates a post.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        description: {
          type: 'string',
          maxLength: 500,
          nullable: true,
          example: 'My first post!',
        },
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Post created successfully',
    type: PostResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid photo format/size or description exceeds 500 chars',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async createPost(
    @CurrentUserId() userId: number,
    @Body() dto: CreatePostDto,
    @UploadedFiles() rawFiles: UploadedImageFile[],
  ) {
    const validFiles = validatePostImages(rawFiles);

    // 1. Загружаем все фото в storage через микросервис files
    let uploadedFiles: UploadedStorageFile[] = [];
    try {
      uploadedFiles = await Promise.all(
        validFiles.map((file) =>
          firstValueFrom(
            this.fileClient.send<UploadedStorageFile>(
              { cmd: 'files.upload' },
              {
                bufferBase64: file.buffer.toString('base64'),
                originalName: file.originalname,
                mimeType: file.mimetype,
                folder: 'posts',
              },
            ),
          ),
        ),
      );
    } catch {
      throw new InternalServerErrorException('Failed to upload photos');
    }

    // 2. Создаём пост в базе через микросервис posts (с Saga-компенсацией при сбое!)
    try {
      return await firstValueFrom(
        this.postsClient.send(
          { cmd: 'posts.create' },
          {
            authorId: userId,
            description: dto.description ?? null,
            images: uploadedFiles.map((file, index) => ({
              url: file.url,
              fileKey: file.fileKey,
              order: index,
            })),
          },
        ),
      );
    } catch (error) {
      // Компенсирующее действие (Saga): удаляем уже залитые фото из storage, если БД упала!
      const fileKeys = uploadedFiles.map((f) => f.fileKey);
      if (fileKeys.length > 0) {
        await firstValueFrom(
          this.fileClient.send({ cmd: 'files.delete' }, { fileKeys }),
        ).catch(() => undefined);
      }

      this.rethrowRpcError(error);
    }
  }

  // UC-2: Редактирование описания поста (только автор)
  @Put(':postId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Update post description',
    description: 'Only the post owner can edit the post description.',
  })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  @ApiBody({ type: UpdatePostDto })
  @ApiOkResponse({
    description: 'Post updated successfully',
    type: PostResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid description' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'You are not the owner of this post' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  async updatePost(
    @CurrentUserId() userId: number,
    @Param('postId', ParseIntPipe) postId: number,
    @Body() dto: UpdatePostDto,
  ) {
    try {
      return await firstValueFrom(
        this.postsClient.send(
          { cmd: 'posts.update' },
          {
            postId,
            authorId: userId,
            description: dto.description ?? null,
          },
        ),
      );
    } catch (error) {
      this.rethrowRpcError(error);
    }
  }

  // UC-3: Удаление поста (только автор + чистим фото в storage)
  @Delete(':postId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete post',
    description:
      'Deletes the post and cleans up associated photos in Supabase Storage. Only owner allowed.',
  })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  @ApiNoContentResponse({ description: 'Post deleted successfully' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'You are not the owner of this post' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  async deletePost(
    @CurrentUserId() userId: number,
    @Param('postId', ParseIntPipe) postId: number,
  ) {
    let result: { deleted: boolean; fileKeys: string[] };

    try {
      result = await firstValueFrom(
        this.postsClient.send(
          { cmd: 'posts.delete' },
          { postId, authorId: userId },
        ),
      );
    } catch (error) {
      this.rethrowRpcError(error);
    }

    if (result.fileKeys?.length > 0) {
      await firstValueFrom(
        this.fileClient.send(
          { cmd: 'files.delete' },
          { fileKeys: result.fileKeys },
        ),
      ).catch((err) => {
        console.error('Failed to cleanup storage files for deleted post:', err);
      });
    }
  }

  private rethrowRpcError(error: unknown): never {
    const rpcErr = error as { statusCode?: number; message?: string };

    if (rpcErr?.statusCode === 400) {
      throw new BadRequestException(rpcErr.message);
    }
    if (rpcErr?.statusCode === 403) {
      throw new ForbiddenException(rpcErr.message);
    }
    if (rpcErr?.statusCode === 404) {
      throw new NotFoundException(rpcErr.message);
    }

    throw new InternalServerErrorException('Internal server error');
  }
}
