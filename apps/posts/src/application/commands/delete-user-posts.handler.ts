import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteUserPostsCommand } from './delete-user-posts.command';
import { PostsRepository } from '../ports/posts.repository';

@CommandHandler(DeleteUserPostsCommand)
export class DeleteUserPostsHandler
    implements ICommandHandler<DeleteUserPostsCommand>
{
    constructor(private readonly postsRepository: PostsRepository) {}

    async execute(
        command: DeleteUserPostsCommand,
    ): Promise<{ deletedCount: number; fileKeys: string[] }> {
        return this.postsRepository.deleteAllByAuthorId(command.authorId);
    }
}