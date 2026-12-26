import type { MarketPrice } from '../types';
import { apiRequest } from './api';

export const marketService = {
  /**
   * Demonstration dataset stored in the database. These values are labelled
   * sample data and are not live mandi prices.
   */
  async list(): Promise<MarketPrice[]> {
    const data = await apiRequest<{ prices: MarketPrice[] }>('/market-prices');
    return data.prices;
  },
};
