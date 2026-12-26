import type { CropCategory } from '../types';
import { apiRequest } from './api';

export const categoryService = {
  async list(): Promise<CropCategory[]> {
    const data = await apiRequest<{ categories: CropCategory[] }>('/categories');
    return data.categories;
  },

  async create(name: string, description = ''): Promise<CropCategory> {
    const data = await apiRequest<{ category: CropCategory }>('/categories', {
      method: 'POST',
      body: { name, description },
    });
    return data.category;
  },

  async update(id: string, name: string, description?: string): Promise<CropCategory> {
    const data = await apiRequest<{ category: CropCategory }>(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: description === undefined ? { name } : { name, description },
    });
    return data.category;
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
