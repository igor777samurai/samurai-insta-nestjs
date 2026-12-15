import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PostsRepository, PostViewDto } from '../ports/posts.repository';
import { CreatePostCommand } from './create-post.command';
import { PostEntity } from '../../domain/entity/post.entity';

@CommandHandler(CreatePostCommand)
export class CreatePostHandler implements ICommandHandler<CreatePostCommand> {
  constructor(private readonly postsRepository: PostsRepository) {}

  async execute(command: CreatePostCommand): Promise<PostViewDto> {
    const post = PostEntity.create({
      authorId: command.authorId,
      description: command.description,
      images: command.images,
    });

    return this.postsRepository.create(post);
  }
}
