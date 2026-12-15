import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeletePostCommand } from './delete-post.command';
import { PostsRepository } from '../ports/posts.repository';
import { DomainNotFoundException } from '../../domain/exception/domain.exception';

@CommandHandler(DeletePostCommand)
export class DeletePostHandler implements ICommandHandler<DeletePostCommand> {
  constructor(private readonly postsRepository: PostsRepository) {}

  async execute(
    command: DeletePostCommand,
  ): Promise<{ deleted: boolean; fileKeys: string[] }> {
    const post = await this.postsRepository.findById(command.postId);

    if (!post) {
      throw new DomainNotFoundException('Post not found');
    }

    post.ensureCanBeDeletedBy(command.authorId);

    const fileKeys = post.getFileKeys();
    await this.postsRepository.deleteById(command.postId);

    return {
      deleted: true,
      fileKeys,
    };
  }
}
