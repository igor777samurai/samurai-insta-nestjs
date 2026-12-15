import {
  DomainBadRequestException,
  DomainForbiddenException,
} from '../exception/domain.exception';

export interface PostImageProps {
  id?: number;
  url: string;
  fileKey: string;
  order: number;
}

export interface PostProps {
  id?: number;
  description: string | null;
  authorId: number;
  images: PostImageProps[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class PostEntity {
  private static readonly MAX_DESCRIPTION_LENGTH = 500;
  private static readonly MIN_IMAGES_COUNT = 1;
  private static readonly MAX_IMAGES_COUNT = 10;

  private readonly _id?: number;
  private _description: string | null;
  private readonly _authorId: number;
  private readonly _images: PostImageProps[];
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: PostProps) {
    this._id = props.id;
    this._description = props.description;
    this._authorId = props.authorId;
    this._images = props.images;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  public static create(params: {
    authorId: number;
    description?: string | null;
    images: Omit<PostImageProps, 'id'>[];
  }): PostEntity {
    const normalizedDescription = PostEntity.validateAndNormalizeDescription(
      params.description,
    );

    if (
      !params.images ||
      params.images.length < PostEntity.MIN_IMAGES_COUNT ||
      params.images.length > PostEntity.MAX_IMAGES_COUNT
    ) {
      throw new DomainBadRequestException(
        `Post must contain between ${PostEntity.MIN_IMAGES_COUNT} and ${PostEntity.MAX_IMAGES_COUNT} images`,
      );
    }

    return new PostEntity({
      authorId: params.authorId,
      description: normalizedDescription,
      images: params.images.map((img, index) => ({
        url: img.url,
        fileKey: img.fileKey,
        order: img.order ?? index,
      })),
    });
  }

  // Восстановления уже существующего поста на всякий случай
  public static reconstitute(props: PostProps): PostEntity {
    return new PostEntity(props);
  }


  public updateDescription(
    requesterId: number,
    newDescription?: string | null,
  ): void {
    this.ensureIsOwner(
      requesterId,
      'You do not have permission to edit this post',
    );

    this._description =
      PostEntity.validateAndNormalizeDescription(newDescription);
    this._updatedAt = new Date();
  }


  public ensureCanBeDeletedBy(requesterId: number): void {
    this.ensureIsOwner(
      requesterId,
      'You do not have permission to delete this post',
    );
  }

  // Возвращает ключи картинок для очистки S3 при удалении поста, НУЖНО УТОЧНИТЬ НАДО ЛИ !
  public getFileKeys(): string[] {
    return this._images.map((img) => img.fileKey);
  }

  private ensureIsOwner(requesterId: number, message: string): void {
    if (this._authorId !== requesterId) {
      throw new DomainForbiddenException(message);
    }
  }

  private static validateAndNormalizeDescription(
    description?: string | null,
  ): string | null {
    if (description === undefined || description === null) {
      return null;
    }

    const trimmed = description.trim();
    if (trimmed.length === 0) {
      return null;
    }

    if (trimmed.length > PostEntity.MAX_DESCRIPTION_LENGTH) {
      throw new DomainBadRequestException(
        `Description must not exceed ${PostEntity.MAX_DESCRIPTION_LENGTH} characters`,
      );
    }

    return trimmed;
  }

  get id(): number | undefined {
    return this._id;
  }
  get description(): string | null {
    return this._description;
  }
  get authorId(): number {
    return this._authorId;
  }
  get images(): PostImageProps[] {
    return [...this._images];
  }
  get createdAt(): Date {
    return this._createdAt;
  }
  get updatedAt(): Date {
    return this._updatedAt;
  }
}
