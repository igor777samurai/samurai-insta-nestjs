import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { PrismaModule } from '../../../core/prisma.module';
import { PostsMessageController } from './api/posts-message.controller';
import { PostsRepository } from './application/ports/posts.repository';
import { PrismaPostsRepository } from './infrastructure/prisma-posts.repository';
import { CreatePostHandler } from './application/commands/create-post.handler';
import { UpdatePostHandler } from './application/commands/update-post.handler';
import { DeletePostHandler } from './application/commands/delete-post.handler';
import { GetUserPostsHandler } from './application/queries/get-user-posts.handler';
import { GetPostByIdHandler } from './application/queries/get-post-by-id.handler';
import { DeleteUserPostsHandler } from './application/commands/delete-user-posts.handler';
import { GetPublicPostsHandler } from './application/queries/get-public-posts.handler';
import { GetUserPostsCountHandler } from './application/queries/get-user-posts-count.handler';

const CommandHandlers = [
  CreatePostHandler,
  UpdatePostHandler,
  DeletePostHandler,
  DeleteUserPostsHandler,
];

const QueryHandlers = [
  GetUserPostsHandler,
  GetPostByIdHandler,
  GetPublicPostsHandler,
  GetUserPostsCountHandler,
];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    CqrsModule,
  ],
  controllers: [PostsMessageController],
  providers: [
    {
      provide: PostsRepository,
      useClass: PrismaPostsRepository,
    },
    ...CommandHandlers,
    ...QueryHandlers,
  ],
})
export class PostsModule {}
