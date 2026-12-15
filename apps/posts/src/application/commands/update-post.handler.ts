import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdatePostCommand } from './update-post.command';
import { PostsRepository, PostViewDto } from '../ports/posts.repository';
import { DomainNotFoundException } from '../../domain/exception/domain.exception';

@CommandHandler(UpdatePostCommand)
export class UpdatePostHandler implements ICommandHandler<UpdatePostCommand> {
  constructor(private readonly postsRepository: PostsRepository) {}

  async execute(command: UpdatePostCommand): Promise<PostViewDto> {
    const post = await this.postsRepository.findById(command.postId);

    if (!post) {
      throw new DomainNotFoundException('Post not found');
    }

    post.updateDescription(command.authorId, command.description);

    return this.postsRepository.update(post);
  }
}
