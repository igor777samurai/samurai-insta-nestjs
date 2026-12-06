import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetUserPostsQuery } from './get-user-posts.query';
import {
  PaginatedPostsResult,
  PostsRepository,
} from '../ports/posts.repository';

@QueryHandler(GetUserPostsQuery)
export class GetUserPostsHandler implements IQueryHandler<GetUserPostsQuery> {
  constructor(private readonly postsRepository: PostsRepository) {}

  async execute(query: GetUserPostsQuery): Promise<PaginatedPostsResult> {
    return this.postsRepository.findUserPostsCursor({
      userId: query.userId,
      cursor: query.cursor,
      limit: query.limit,
    });
  }
}
