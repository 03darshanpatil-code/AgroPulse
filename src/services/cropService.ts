import type { Crop, CropInput, CropStatus, ModerationStatus } from '../types';
import { apiRequest } from './api';

export const cropService = {
  /** Farmers receive their own crops; admins receive all crops (server-side). */
  async list(): Promise<Crop[]> {
    const data = await apiRequest<{ crops: Crop[] }>('/crops');
    return data.crops;
  },

  async getById(id: string): Promise<Crop | null> {
    try {
      const data = await apiRequest<{ crop: Crop }>(`/crops/${encodeURIComponent(id)}`);
      return data.crop;
    } catch {
      return null;
    }
  },

  async create(input: CropInput): Promise<Crop> {
    const data = await apiRequest<{ crop: Crop }>('/crops', { method: 'POST', body: input });
    return data.crop;
  },

  async update(id: string, input: CropInput): Promise<Crop> {
    const data = await apiRequest<{ crop: Crop }>(`/crops/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: input,
    });
    return data.crop;
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/crops/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async setStatus(id: string, status: CropStatus): Promise<Crop> {
    const data = await apiRequest<{ crop: Crop }>(`/crops/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    });
    return data.crop;
  },

  async moderate(id: string, status: ModerationStatus, note?: string): Promise<Crop> {
    const data = await apiRequest<{ crop: Crop }>(`/admin/crops/${encodeURIComponent(id)}/moderation`, {
      method: 'PATCH',
      body: { moderationStatus: status, note: note ?? '' },
    });
    return data.crop;
  },
};
