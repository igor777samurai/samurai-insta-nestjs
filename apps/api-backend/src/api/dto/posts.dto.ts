import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePostDto {
  @ApiPropertyOptional({
    description: 'Post description (max 500 characters)',
    maxLength: 500,
    example: 'Amazing sunset in Minsk!',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, {
    message: 'Description must not exceed 500 characters',
  })
  description?: string;
}

export class UpdatePostDto {
  @ApiPropertyOptional({
    description: 'Updated post description (max 500 characters)',
    maxLength: 500,
    nullable: true,
    example: 'Updated caption for my photo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, {
    message: 'Description must not exceed 500 characters',
  })
  description?: string | null;
}

export class GetUserPostsQueryDto {
  @ApiPropertyOptional({
    description: 'Cursor (ID of the last post from previous page)',
    example: 42,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cursor?: number;

  @ApiPropertyOptional({
    description: 'Number of posts to load (default 8)',
    default: 8,
    minimum: 1,
    maximum: 50,
    example: 8,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class PostImageResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({
    example: 'http://localhost:9000/samurai-insta-files/posts/uuid.jpg',
  })
  url: string;

  @ApiProperty({ example: 0 })
  order: number;
}

export class PostResponseDto {
  @ApiProperty({ example: 15 })
  id: number;

  @ApiProperty({ example: 'Amazing sunset!', nullable: true })
  description: string | null;

  @ApiProperty({ example: 3 })
  authorId: number;

  @ApiProperty({ type: [PostImageResponseDto] })
  images: PostImageResponseDto[];

  @ApiProperty({ example: '2026-12-05T18:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-12-05T18:00:00.000Z' })
  updatedAt: Date;
}

export class PaginatedPostsResponseDto {
  @ApiProperty({ type: [PostResponseDto] })
  items: PostResponseDto[];

  @ApiProperty({
    example: 7,
    nullable: true,
    description: 'Pass this value as cursor to load the next page',
  })
  nextCursor: number | null;

  @ApiProperty({ example: true })
  hasMore: boolean;
}

export class GetPublicPostsQueryDto {
  @ApiPropertyOptional({
    description: 'Number of latest public posts to return (default 4)',
    default: 4,
    minimum: 1,
    maximum: 20,
    example: 4,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}

export class PostAuthorResponseDto {
  @ApiProperty({ example: 3 })
  id: number;

  @ApiProperty({ example: 'client1', nullable: true })
  username: string | null;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    nullable: true,
  })
  avatarUrl: string | null;
}

export class PublicPostResponseDto extends PostResponseDto {
  @ApiProperty({ type: PostAuthorResponseDto })
  author: PostAuthorResponseDto;
}

export class PublicMainPageResponseDto {
  @ApiProperty({
    example: 125,
    description: 'Total count of registered (email-verified) users',
  })
  totalUsers: number;

  @ApiProperty({
    type: [PublicPostResponseDto],
    description: 'Latest public posts',
  })
  items: PublicPostResponseDto[];
}
