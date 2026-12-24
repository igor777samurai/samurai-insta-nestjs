import { Controller, UseFilters } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DomainToRpcExceptionFilter } from './filters/domain-exception.filter';
import { CreatePostCommand } from '../application/commands/create-post.command';
import { UpdatePostCommand } from '../application/commands/update-post.command';
import { DeletePostCommand } from '../application/commands/delete-post.command';
import { GetUserPostsQuery } from '../application/queries/get-user-posts.query';
import { GetPostByIdQuery } from '../application/queries/get-post-by-id.query';
import {DeleteUserPostsCommand} from "../application/commands/delete-user-posts.command";
import {GetPublicPostsQuery} from "../application/queries/get-public-posts.query";
import {GetUserPostsCountQuery} from "../application/queries/get-user-posts-count.handler";

@Controller()
@UseFilters(DomainToRpcExceptionFilter)
export class PostsMessageController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @MessagePattern({ cmd: 'posts.ping' })
  ping() {
    return {
      service: 'posts-service',
      status: 'ok',
      message: 'Posts microservice is working!',
    };
  }

  @MessagePattern({ cmd: 'posts.create' })
  createPost(
    @Payload()
    payload: {
      authorId: number;
      description?: string | null;
      images: { url: string; fileKey: string; order: number }[];
    },
  ) {
    return this.commandBus.execute(
      new CreatePostCommand(
        payload.authorId,
        payload.description,
        payload.images,
      ),
    );
  }

  @MessagePattern({ cmd: 'posts.update' })
  updatePost(
    @Payload()
    payload: {
      postId: number;
      authorId: number;
      description?: string | null;
    },
  ) {
    return this.commandBus.execute(
      new UpdatePostCommand(
        payload.postId,
        payload.authorId,
        payload.description,
      ),
    );
  }

  @MessagePattern({ cmd: 'posts.delete' })
  deletePost(@Payload() payload: { postId: number; authorId: number }) {
    return this.commandBus.execute(
      new DeletePostCommand(payload.postId, payload.authorId),
    );
  }

  @MessagePattern({ cmd: 'posts.get-user-posts' })
  getUserPosts(
    @Payload() payload: { userId: number; cursor?: number; limit?: number },
  ) {
    return this.queryBus.execute(
      new GetUserPostsQuery(payload.userId, payload.cursor, payload.limit ?? 8),
    );
  }

  @MessagePattern({ cmd: 'posts.get-by-id' })
  getPostById(@Payload() payload: { postId: number }) {
    return this.queryBus.execute(new GetPostByIdQuery(payload.postId));
  }

  @MessagePattern({ cmd: 'posts.delete-user-posts' })
  deleteUserPosts(@Payload() payload: { authorId: number }) {
    return this.commandBus.execute(
        new DeleteUserPostsCommand(payload.authorId),
    );
  }

  @MessagePattern({ cmd: 'posts.get-public-posts' })
  getPublicPosts(@Payload() payload: { limit?: number }) {
    return this.queryBus.execute(
        new GetPublicPostsQuery(payload?.limit ?? 4),
    );
  }

  @MessagePattern({ cmd: 'posts.get-user-posts-count' })
  getUserPostsCount(@Payload() payload: { authorId: number }) {
    return this.queryBus.execute(new GetUserPostsCountQuery(payload.authorId));
  }
}
