import { BadRequestException } from '@nestjs/common';
import { validateAvatarImage } from './avatar-image.validator';
import type { UploadedImageFile } from './post-images.validator';

describe('validateAvatarImage', () => {
    const createValidJpeg = (size = 1024): UploadedImageFile => ({
        originalname: 'avatar.jpg',
        mimetype: 'image/jpeg',
        size,
        buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    });

    const createValidPng = (size = 1024): UploadedImageFile => ({
        originalname: 'avatar.png',
        mimetype: 'image/png',
        size,
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
    });

    it('should accept valid JPEG up to 10MB', () => {
        const file = createValidJpeg(10 * 1024 * 1024);
        expect(validateAvatarImage(file)).toBe(file);
    });

    it('should accept valid PNG', () => {
        const file = createValidPng();
        expect(validateAvatarImage(file)).toBe(file);
    });

    it('should reject missing file', () => {
        expect(() => validateAvatarImage(undefined)).toThrow(BadRequestException);
        expect(() => validateAvatarImage(undefined)).toThrow(
            'The photo must be less than 10 Mb and have JPEG or PNG format',
        );
    });

    it('should reject file larger than 10MB with exact TZ message', () => {
        const oversized = createValidJpeg(10 * 1024 * 1024 + 1);

        expect(() => validateAvatarImage(oversized)).toThrow(
            'The photo must be less than 10 Mb and have JPEG or PNG format',
        );
    });

    it('should reject unsupported mime type', () => {
        const webp: UploadedImageFile = {
            originalname: 'avatar.webp',
            mimetype: 'image/webp',
            size: 1024,
            buffer: Buffer.from([0x52, 0x49, 0x46, 0x46]),
        };

        expect(() => validateAvatarImage(webp)).toThrow(
            'The photo must be less than 10 Mb and have JPEG or PNG format',
        );
    });

    it('should reject fake jpg failing magic bytes', () => {
        const fakeJpg: UploadedImageFile = {
            originalname: 'fake.jpg',
            mimetype: 'image/jpeg',
            size: 100,
            buffer: Buffer.from('not an image'),
        };

        expect(() => validateAvatarImage(fakeJpg)).toThrow(
            'The photo must be less than 10 Mb and have JPEG or PNG format',
        );
    });
});