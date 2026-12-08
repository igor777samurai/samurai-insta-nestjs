import { PostEntity } from './post.entity';
import {
  DomainBadRequestException,
  DomainForbiddenException,
} from '../exception/domain.exception';

describe('PostEntity (Rich Domain Model)', () => {
  const validImages = [
    { url: 'https://s3.local/1.jpg', fileKey: 'posts/1.jpg', order: 0 },
  ];

  describe('create()', () => {
    it('should create a valid post with trimmed description', () => {
      const post = PostEntity.create({
        authorId: 1,
        description: '  Hello Instagram!  ',
        images: validImages,
      });

      expect(post.authorId).toBe(1);
      expect(post.description).toBe('Hello Instagram!');
      expect(post.images).toHaveLength(1);
    });

    it('should normalize empty/whitespace description to null', () => {
      const post = PostEntity.create({
        authorId: 1,
        description: '   ',
        images: validImages,
      });

      expect(post.description).toBeNull();
    });

    it('should throw DomainBadRequestException when description exceeds 500 chars', () => {
      const longText = 'a'.repeat(501);

      expect(() =>
        PostEntity.create({
          authorId: 1,
          description: longText,
          images: validImages,
        }),
      ).toThrow(DomainBadRequestException);
    });

    it('should throw DomainBadRequestException when images count is 0 or > 10', () => {
      expect(() => PostEntity.create({ authorId: 1, images: [] })).toThrow(
        DomainBadRequestException,
      );

      const elevenImages = Array.from({ length: 11 }, (_, i) => ({
        url: `https://s3.local/${i}.jpg`,
        fileKey: `posts/${i}.jpg`,
        order: i,
      }));

      expect(() =>
        PostEntity.create({ authorId: 1, images: elevenImages }),
      ).toThrow(DomainBadRequestException);
    });
  });

  describe('updateDescription()', () => {
    it('should update description if requester is the author', () => {
      const post = PostEntity.create({
        authorId: 5,
        description: 'Old caption',
        images: validImages,
      });

      post.updateDescription(5, 'New caption');
      expect(post.description).toBe('New caption');
    });

    it('should throw DomainForbiddenException if another user tries to edit', () => {
      const post = PostEntity.create({
        authorId: 5,
        description: 'Old caption',
        images: validImages,
      });

      expect(() => post.updateDescription(999, 'Hacked!')).toThrow(
        DomainForbiddenException,
      );
    });
  });

  describe('ensureCanBeDeletedBy()', () => {
    it('should allow owner and block non-owner', () => {
      const post = PostEntity.create({
        authorId: 5,
        images: validImages,
      });

      expect(() => post.ensureCanBeDeletedBy(5)).not.toThrow();
      expect(() => post.ensureCanBeDeletedBy(999)).toThrow(
        DomainForbiddenException,
      );
    });
  });
});
