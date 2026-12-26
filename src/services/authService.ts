import type { AuthSession, Farmer, FarmerRegistrationInput } from '../types';
import { stripPhone } from '../utils/format';
import { apiRequest } from './api';

export const authService = {
  async getSession(): Promise<AuthSession | null> {
    const data = await apiRequest<{ session: AuthSession | null }>('/auth/session');
    return data.session;
  },

  async loginFarmer(identifier: string, password: string): Promise<Farmer> {
    const data = await apiRequest<{ farmer: Farmer }>('/auth/farmer/login', {
      method: 'POST',
      body: { identifier: normaliseLoginInput(identifier), password },
    });
    return data.farmer;
  },

  async registerFarmer(input: FarmerRegistrationInput): Promise<Farmer> {
    const data = await apiRequest<{ farmer: Farmer }>('/auth/farmer/register', {
      method: 'POST',
      body: input,
    });
    return data.farmer;
  },

  /** Asks an administrator to reset the password. No password is changed here. */
  async requestPasswordReset(identifier: string): Promise<void> {
    await apiRequest<{ ok: boolean }>('/auth/forgot-password', {
      method: 'POST',
      body: { identifier: normaliseLoginInput(identifier) },
    });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest<{ ok: boolean }>('/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
  },

  async loginAdmin(email: string, password: string): Promise<AuthSession> {
    const data = await apiRequest<{ session: AuthSession }>('/auth/admin/login', {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), password },
    });
    return data.session;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<{ ok: boolean }>('/auth/logout', { method: 'POST', body: {} });
    } catch {
      // The local session is cleared regardless; the cookie expires on its own.
    }
  },
};

export function normaliseLoginInput(value: string): string {
  const trimmed = value.trim();
  return trimmed.includes('@') ? trimmed.toLowerCase() : stripPhone(trimmed);
}
