import { BadRequestException } from '@nestjs/common';
import { UploadedImageFile, validatePostImages } from './post-images.validator';

describe('validatePostImages', () => {
  const createValidJpeg = (size = 1024): UploadedImageFile => ({
    originalname: 'photo.jpg',
    mimetype: 'image/jpeg',
    size,
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  });

  const createValidPng = (size = 1024): UploadedImageFile => ({
    originalname: 'photo.png',
    mimetype: 'image/png',
    size,
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  });

  it('should accept valid JPEG and PNG files up to 10 items', () => {
    const files = [createValidJpeg(), createValidPng()];
    expect(validatePostImages(files)).toHaveLength(2);
  });

  it('should reject empty files array', () => {
    expect(() => validatePostImages([])).toThrow(BadRequestException);
  });

  it('should reject more than 10 files', () => {
    const eleven = Array.from({ length: 11 }, () => createValidJpeg());
    expect(() => validatePostImages(eleven)).toThrow(BadRequestException);
  });

  it('should reject file larger than 20MB with exact TZ message', () => {
    const oversized = createValidJpeg(20 * 1024 * 1024 + 1);

    expect(() => validatePostImages([oversized])).toThrow(
      'The photo must be less than 20 Mb and have JPEG or PNG format',
    );
  });

  it('should reject fake jpg (renamed text file failing magic bytes)', () => {
    const fakeJpg: UploadedImageFile = {
      originalname: 'virus.jpg',
      mimetype: 'image/jpeg',
      size: 100,
      buffer: Buffer.from('hello world text'),
    };

    expect(() => validatePostImages([fakeJpg])).toThrow(
      'The photo must be less than 20 Mb and have JPEG or PNG format',
    );
  });
});
