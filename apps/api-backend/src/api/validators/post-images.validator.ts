import { BadRequestException } from '@nestjs/common';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
const MAX_FILES_COUNT = 10;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const PHOTO_VALIDATION_ERROR =
  'The photo must be less than 20 Mb and have JPEG or PNG format';

export function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 4) return false;


  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;

  return isJpeg || isPng;
}

export function validatePostImages(
  files?: UploadedImageFile[],
): UploadedImageFile[] {
  if (!files || files.length === 0) {
    throw new BadRequestException('At least 1 photo is required');
  }

  if (files.length > MAX_FILES_COUNT) {
    throw new BadRequestException(
      `You can upload up to ${MAX_FILES_COUNT} photos per post`,
    );
  }

  for (const file of files) {
    const isSizeValid = file.size > 0 && file.size <= MAX_FILE_SIZE_BYTES;
    const isMimeValid = ALLOWED_MIME_TYPES.has(file.mimetype);
    const isContentValid = hasValidImageMagicBytes(file.buffer);

    if (!isSizeValid || !isMimeValid || !isContentValid) {
      throw new BadRequestException(PHOTO_VALIDATION_ERROR);
    }
  }

  return files;
}
