import type { Buyer, BuyerInput, RequirementStatus, VerificationStatus } from '../types';
import { apiRequest } from './api';

export const buyerService = {
  async list(): Promise<Buyer[]> {
    const data = await apiRequest<{ buyers: Buyer[] }>('/buyers');
    return data.buyers;
  },

  async getById(id: string): Promise<Buyer | null> {
    try {
      const data = await apiRequest<{ buyer: Buyer }>(`/buyers/${encodeURIComponent(id)}`);
      return data.buyer;
    } catch {
      return null;
    }
  },

  async create(input: BuyerInput): Promise<Buyer> {
    const data = await apiRequest<{ buyer: Buyer }>('/buyers', { method: 'POST', body: input });
    return data.buyer;
  },

  async update(id: string, input: BuyerInput): Promise<Buyer> {
    const data = await apiRequest<{ buyer: Buyer }>(`/buyers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: input,
    });
    return data.buyer;
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/buyers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async setVerificationStatus(id: string, status: VerificationStatus): Promise<Buyer> {
    const data = await apiRequest<{ buyer: Buyer }>(`/buyers/${encodeURIComponent(id)}/verification`, {
      method: 'PATCH',
      body: { status },
    });
    return data.buyer;
  },

  async setRequirementStatus(id: string, status: RequirementStatus): Promise<Buyer> {
    const data = await apiRequest<{ buyer: Buyer }>(`/buyers/${encodeURIComponent(id)}/requirement`, {
      method: 'PATCH',
      body: { status },
    });
    return data.buyer;
  },
};
