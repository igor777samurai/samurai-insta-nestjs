
import { BadRequestException } from '@nestjs/common';
import {
    hasValidImageMagicBytes,
    type UploadedImageFile,
} from './post-images.validator';

const MAX_AVATAR_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const AVATAR_VALIDATION_ERROR =
    'The photo must be less than 10 Mb and have JPEG or PNG format';

export function validateAvatarImage(
    file?: UploadedImageFile,
): UploadedImageFile {
    if (!file) {
        throw new BadRequestException(AVATAR_VALIDATION_ERROR);
    }

    const isSizeValid = file.size > 0 && file.size <= MAX_AVATAR_SIZE_BYTES;
    const isMimeValid = ALLOWED_MIME_TYPES.has(file.mimetype);
    const isContentValid = hasValidImageMagicBytes(file.buffer);

    if (!isSizeValid || !isMimeValid || !isContentValid) {
        throw new BadRequestException(AVATAR_VALIDATION_ERROR);
    }

    return file;
}