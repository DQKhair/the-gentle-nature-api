/** The one disk that holds product photos. */
export const MEDIA_DISK = 'media';

/** Every stored file gets a new key, so browsers and CDNs may cache it forever. */
export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

/** Uploads larger than this are refused before they are decoded. */
export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;

export const MAX_IMAGES_PER_UPLOAD = 10;

/** Image types an admin may upload. Detected from the file's bytes, never from its name. */
export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
];
