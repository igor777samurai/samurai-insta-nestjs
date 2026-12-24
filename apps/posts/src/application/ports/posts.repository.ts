
import { PostEntity } from '../../domain/entity/post.entity';

export interface PostViewDto {
  id: number;
  description: string | null;
  authorId: number;
  images: { id: number; url: string; order: number }[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedPostsResult {
  items: PostViewDto[];
  nextCursor: number | null;
  hasMore: boolean;
}

export interface PostAuthorViewDto {
  id: number;
  username: string | null;
  avatarUrl: string | null;
}

export interface PublicPostViewDto extends PostViewDto {
  author: PostAuthorViewDto;
}

export abstract class PostsRepository {
  abstract create(post: PostEntity): Promise<PostViewDto>;
  abstract findById(id: number): Promise<PostEntity | null>;
  abstract findViewById(id: number): Promise<PublicPostViewDto | null>;
  abstract update(post: PostEntity): Promise<PostViewDto>;
  abstract deleteById(id: number): Promise<void>;
  abstract countByAuthorId(authorId: number): Promise<number>;

  abstract findUserPostsCursor(params: {
    userId: number;
    cursor?: number;
    limit: number;
  }): Promise<PaginatedPostsResult>;

  abstract deleteAllByAuthorId(
    authorId: number,
  ): Promise<{ deletedCount: number; fileKeys: string[] }>;

  abstract findPublicLatest(limit: number): Promise<PublicPostViewDto[]>;
}
