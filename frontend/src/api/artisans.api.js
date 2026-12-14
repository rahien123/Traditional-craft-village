import { client, unwrap } from './client.js';

export const listArtisans = (params) => client.get('/artisans', { params }).then(unwrap);
export const getArtisan = (slug) => client.get(`/artisans/${slug}`).then(unwrap);
export const updateMyArtisan = (body) => client.put('/artisans/me', body).then(unwrap);
