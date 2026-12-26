import type { Buyer, BuyerSuggestion, SuggestionInput } from '../types';
import { apiRequest } from './api';

export const suggestionService = {
  /** Farmers receive their own suggestions; admins receive all (server-side). */
  async list(): Promise<BuyerSuggestion[]> {
    const data = await apiRequest<{ suggestions: BuyerSuggestion[] }>('/suggestions');
    return data.suggestions;
  },

  async create(input: SuggestionInput): Promise<BuyerSuggestion> {
    const data = await apiRequest<{ suggestion: BuyerSuggestion }>('/suggestions', {
      method: 'POST',
      body: input,
    });
    return data.suggestion;
  },

  async approve(id: string, note: string): Promise<{ suggestion: BuyerSuggestion; buyer: Buyer }> {
    return apiRequest(`/admin/suggestions/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: { note },
    });
  },

  async reject(id: string, note: string): Promise<BuyerSuggestion> {
    const data = await apiRequest<{ suggestion: BuyerSuggestion }>(
      `/admin/suggestions/${encodeURIComponent(id)}/reject`,
      { method: 'POST', body: { note } },
    );
    return data.suggestion;
  },
};
