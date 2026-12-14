import { client, unwrap } from './client.js';

export const listCategories = () => client.get('/categories').then(unwrap);
export const listProducts = (params) => client.get('/products', { params }).then(unwrap);
export const getProduct = (slug) => client.get(`/products/${slug}`).then(unwrap);
export const listMyProducts = (params) => client.get('/products/me', { params }).then(unwrap);
export const createProduct = (body) => client.post('/products', body).then(unwrap);
export const updateProduct = (id, body) => client.put(`/products/${id}`, body).then(unwrap);
export const hideProduct = (id) => client.delete(`/products/${id}`).then(unwrap);
