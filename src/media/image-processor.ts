import { UnsupportedMediaTypeException } from '@nestjs/common';
import { detectContentType } from '@nestjs/storage';
import sharp from 'sharp';
import { ACCEPTED_IMAGE_TYPES } from './media.constants.js';

/** Longest side of a stored photo. Product photos are shown at most about 600 px wide on the site. */
const MAX_IMAGE_SIDE_PX = 2000;
/** Product photos carry small text, so they keep a high quality. */
const WEBP_QUALITY = 90;
/** Refuses images that would decode to more pixels than this (decompression bombs). */
const MAX_INPUT_PIXELS = 50_000_000;

export type ProcessedImage = {
  body: Buffer;
  contentType: 'image/webp';
  extension: '.webp';
};

/**
 * Checks that the upload really is an image from its bytes, applies the EXIF rotation,
 * removes metadata (camera, GPS), shrinks it to at most 2000 px and re-encodes it as WebP.
 * sharp works on the libuv thread pool, so this does not block the event loop.
 */
export async function processProductImage(
  input: Buffer,
): Promise<ProcessedImage> {
  const detected = detectContentType(input);
  if (!detected || !ACCEPTED_IMAGE_TYPES.includes(detected)) {
    throw new UnsupportedMediaTypeException(
      `Chỉ nhận ảnh ${ACCEPTED_IMAGE_TYPES.map((type) => type.replace('image/', '')).join(', ')}`,
    );
  }
  try {
    const body = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({
        width: MAX_IMAGE_SIDE_PX,
        height: MAX_IMAGE_SIDE_PX,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
    return { body, contentType: 'image/webp', extension: '.webp' };
  } catch {
    throw new UnsupportedMediaTypeException(
      'Không đọc được ảnh, file có thể bị hỏng',
    );
  }
}
