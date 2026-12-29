import { client, unwrap } from './client.js';

/** POST /uploads/images (multipart, field `images`) -> Image[] */
export function uploadImages(files) {
  const form = new FormData();
  [...files].forEach((f) => form.append('images', f));
  return client.post('/uploads/images', form).then(unwrap);
}
