import { Injectable } from '@nestjs/common';
import {
  PaginatedPostsResult,
  PostsRepository,
  PostViewDto,
  PublicPostViewDto,
} from '../application/ports/posts.repository';
import { PostEntity } from '../domain/entity/post.entity';
import { PrismaService } from '../../../../core/prisma.service';

@Injectable()
export class PrismaPostsRepository extends PostsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(post: PostEntity): Promise<PostViewDto> {
    const created = await this.prisma.post.create({
      data: {
        caption: post.description, // Маппим в description -> caption в БД почему так ?
        authorId: post.authorId,
        images: {
          create: post.images.map((img) => ({
            url: img.url,
            fileKey: img.fileKey,
            order: img.order,
          })),
        },
      },
      include: {
        images: { orderBy: { order: 'asc' } },
      },
    });

    return this.toViewDto(created);
  }

  async findById(id: number): Promise<PostEntity | null> {
    const row = await this.prisma.post.findUnique({
      where: { id },
      include: {
        images: { orderBy: { order: 'asc' } },
      },
    });

    if (!row) return null;

    return PostEntity.reconstitute({
      id: row.id,
      description: row.caption,
      authorId: row.authorId,
      images: row.images.map((img) => ({
        id: img.id,
        url: img.url,
        fileKey: img.fileKey,
        order: img.order,
      })),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async findViewById(id: number): Promise<PublicPostViewDto | null> {
    const row = await this.prisma.post.findUnique({
      where: { id },
      include: {
        images: { orderBy: { order: 'asc' } },
        author: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!row) return null;

    return {
      ...this.toViewDto(row),
      author: {
        id: row.author.id,
        username: row.author.username,
        avatarUrl: row.author.avatarUrl,
      },
    };
  }

  async update(post: PostEntity): Promise<PostViewDto> {
    const updated = await this.prisma.post.update({
      where: { id: post.id },
      data: {
        caption: post.description,
        updatedAt: post.updatedAt,
      },
      include: {
        images: { orderBy: { order: 'asc' } },
      },
    });

    return this.toViewDto(updated);
  }

  async deleteById(id: number): Promise<void> {
    await this.prisma.post.delete({
      where: { id },
    });
  }

  async findUserPostsCursor(params: {
    userId: number;
    cursor?: number;
    limit: number;
  }): Promise<PaginatedPostsResult> {
    const { userId, cursor, limit } = params;

    // Берём limit + 1, чтобы точно знать, есть ли ещё посты
    const rows = await this.prisma.post.findMany({
      where: {
        authorId: userId,
        ...(cursor ? { id: { lt: cursor } } : {}),
      },
      include: {
        images: { orderBy: { order: 'asc' } },
      },
      orderBy: { id: 'desc' },
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor =
      hasMore && items.length > 0 ? items[items.length - 1].id : null;

    return {
      items: items.map((row) => this.toViewDto(row)),
      nextCursor,
      hasMore,
    };
  }

  async findPublicLatest(limit: number): Promise<PublicPostViewDto[]> {
    const rows = await this.prisma.post.findMany({
      include: {
        images: { orderBy: { order: 'asc' } },
        author: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], // не знаю с одной стороны есть сортировка по индесу createdAt, а если в одну мс создадут то что ? по id ставить
      take: limit,
    });

    return rows.map((row) => ({
      ...this.toViewDto(row),
      author: {
        id: row.author.id,
        username: row.author.username,
        avatarUrl: row.author.avatarUrl,
      },
    }));
  }

  private toViewDto(row: {
    id: number;
    caption: string | null;
    authorId: number;
    createdAt: Date;
    updatedAt: Date;
    images: { id: number; url: string; order: number }[];
  }): PostViewDto {
    return {
      id: row.id,
      description: row.caption,
      authorId: row.authorId,
      images: row.images.map((img) => ({
        id: img.id,
        url: img.url,
        order: img.order,
      })),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async countByAuthorId(authorId: number): Promise<number> {
    return this.prisma.post.count({
      where: { authorId },
    });
  }

  // Это для чистки базы
  async deleteAllByAuthorId(
    authorId: number,
  ): Promise<{ deletedCount: number; fileKeys: string[] }> {
    return this.prisma.$transaction(async (tx) => {
      const images = await tx.postImage.findMany({
        where: {
          post: { authorId },
        },
        select: {
          fileKey: true,
        },
      });

      const result = await tx.post.deleteMany({
        where: { authorId },
      });

      return {
        deletedCount: result.count,
        fileKeys: images.map((img) => img.fileKey),
      };
    });
  }
}
