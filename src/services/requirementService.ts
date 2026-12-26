import type { BuyerRequirement } from '../types';
import { buyerService } from './buyerService';

/** Buyer requirements are derived from the buyers stored in the database. */
function toRequirements(buyers: Awaited<ReturnType<typeof buyerService.list>>): BuyerRequirement[] {
  return buyers
    .filter((buyer) => buyer.requirementStatus === 'active')
    .map((buyer) => ({
      id: buyer.id,
      buyerId: buyer.id,
      buyerName: buyer.businessName,
      buyerCategory: buyer.businessCategory,
      cropNames: buyer.requiredCrops,
      quantityRequired: buyer.quantityRequired,
      quantityUnit: buyer.quantityUnit,
      expectedPrice: buyer.expectedPrice,
      priceUnit: buyer.priceUnit,
      village: buyer.village,
      district: buyer.district,
      preferredLocation: buyer.preferredLocation,
      status: buyer.requirementStatus,
      expiryDate: buyer.expiryDate,
      createdAt: buyer.createdAt,
      isSample: buyer.isSample,
    }));
}

export const requirementService = {
  async listAll(): Promise<BuyerRequirement[]> {
    return toRequirements(await buyerService.list());
  },

  async listActive(): Promise<BuyerRequirement[]> {
    const buyers = await buyerService.list();
    return toRequirements(buyers.filter((buyer) => buyer.requirementStatus === 'active'));
  },

  async listRecent(limit = 5): Promise<BuyerRequirement[]> {
    const all = await this.listAll();
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  },
};
