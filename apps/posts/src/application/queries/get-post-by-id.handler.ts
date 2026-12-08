import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPostByIdQuery } from './get-post-by-id.query';
import { PostsRepository, PostViewDto } from '../ports/posts.repository';
import { DomainNotFoundException } from '../../domain/exception/domain.exception';

@QueryHandler(GetPostByIdQuery)
export class GetPostByIdHandler implements IQueryHandler<GetPostByIdQuery> {
  constructor(private readonly postsRepository: PostsRepository) {}

  async execute(query: GetPostByIdQuery): Promise<PostViewDto> {
    const post = await this.postsRepository.findViewById(query.postId);

    if (!post) {
      throw new DomainNotFoundException('Post not found');
    }

    return post;
  }
}
