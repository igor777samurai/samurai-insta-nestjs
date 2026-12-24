import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PostsRepository } from '../ports/posts.repository';

export class GetUserPostsCountQuery {
    constructor(public readonly authorId: number) {}
}

@QueryHandler(GetUserPostsCountQuery)
export class GetUserPostsCountHandler
    implements IQueryHandler<GetUserPostsCountQuery>
{
    constructor(private readonly postsRepository: PostsRepository) {}

    async execute(
        query: GetUserPostsCountQuery,
    ): Promise<{ totalPosts: number }> {
        const totalPosts = await this.postsRepository.countByAuthorId(
            query.authorId,
        );
        return { totalPosts };
    }
}