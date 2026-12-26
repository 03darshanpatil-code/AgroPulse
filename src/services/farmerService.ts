import type { Farmer, FarmerProfileInput, PasswordResetRequest } from '../types';
import { apiRequest } from './api';

export const farmerService = {
  /** Admin only (enforced on the server). */
  async list(): Promise<Farmer[]> {
    const data = await apiRequest<{ farmers: Farmer[] }>('/admin/farmers');
    return data.farmers;
  },

  /** Updates the signed-in farmer's own profile. */
  async updateProfile(farmerId: string, input: FarmerProfileInput): Promise<Farmer> {
    void farmerId;
    const data = await apiRequest<{ farmer: Farmer }>('/farmers/me', {
      method: 'PUT',
      body: input,
    });
    return data.farmer;
  },

  async setActive(id: string, active: boolean): Promise<Farmer> {
    const data = await apiRequest<{ farmer: Farmer }>(`/admin/farmers/${encodeURIComponent(id)}/active`, {
      method: 'PATCH',
      body: { active },
    });
    return data.farmer;
  },

  async listPasswordRequests(): Promise<PasswordResetRequest[]> {
    const data = await apiRequest<{ requests: PasswordResetRequest[] }>('/admin/password-requests');
    return data.requests;
  },

  async resetPasswordRequest(
    requestId: string,
  ): Promise<{ temporaryPassword: string; farmerName: string; farmerMobile: string }> {
    return apiRequest(`/admin/password-requests/${encodeURIComponent(requestId)}/reset`, {
      method: 'POST',
      body: {},
    });
  },
};
