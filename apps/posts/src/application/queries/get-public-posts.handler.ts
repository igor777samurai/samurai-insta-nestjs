import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPublicPostsQuery } from './get-public-posts.query';
import {
    PostsRepository,
    PublicPostViewDto,
} from '../ports/posts.repository';

@QueryHandler(GetPublicPostsQuery)
export class GetPublicPostsHandler
    implements IQueryHandler<GetPublicPostsQuery>
{
    constructor(private readonly postsRepository: PostsRepository) {}

    async execute(query: GetPublicPostsQuery): Promise<PublicPostViewDto[]> {
        // Защита от некорректного limit (по умолчанию 4, максимум 20)
        const safeLimit = Math.min(Math.max(query.limit ?? 4, 1), 20);
        return this.postsRepository.findPublicLatest(safeLimit);
    }
}