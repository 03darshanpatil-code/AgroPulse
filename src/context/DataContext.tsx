import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  buyerService,
  categoryService,
  cropService,
  farmerService,
  marketService,
  requirementService,
  suggestionService,
} from '../services';
import { ServiceError } from '../services/storage';
import type {
  Buyer,
  BuyerInput,
  BuyerRequirement,
  BuyerSuggestion,
  Crop,
  CropCategory,
  CropInput,
  CropStatus,
  Farmer,
  FarmerProfileInput,
  MarketPrice,
  ModerationStatus,
  PasswordResetRequest,
  RequirementStatus,
  SuggestionInput,
  VerificationStatus,
} from '../types';
import { useAuth } from './AuthContext';

type NewSuggestion = Omit<SuggestionInput, 'farmerId' | 'farmerName'>;

interface DataContextValue {
  ready: boolean;
  farmers: Farmer[];
  crops: Crop[];
  buyers: Buyer[];
  suggestions: BuyerSuggestion[];
  categories: CropCategory[];
  marketPrices: MarketPrice[];
  requirements: BuyerRequirement[];
  passwordRequests: PasswordResetRequest[];
  refresh: () => Promise<void>;
  addCrop: (input: CropInput) => Promise<Crop>;
  updateCrop: (id: string, input: CropInput) => Promise<Crop>;
  deleteCrop: (id: string) => Promise<void>;
  setCropStatus: (id: string, status: CropStatus) => Promise<void>;
  moderateCrop: (id: string, status: ModerationStatus, note?: string) => Promise<void>;
  addBuyer: (input: BuyerInput) => Promise<Buyer>;
  updateBuyer: (id: string, input: BuyerInput) => Promise<Buyer>;
  deleteBuyer: (id: string) => Promise<void>;
  verifyBuyer: (id: string, status: VerificationStatus) => Promise<void>;
  setRequirementState: (id: string, status: RequirementStatus) => Promise<void>;
  submitSuggestion: (input: NewSuggestion) => Promise<BuyerSuggestion>;
  approveSuggestion: (id: string, note: string) => Promise<Buyer>;
  rejectSuggestion: (id: string, note: string) => Promise<void>;
  addCategory: (name: string, description?: string) => Promise<CropCategory>;
  updateCategory: (id: string, name: string, description?: string) => Promise<CropCategory>;
  deleteCategory: (id: string) => Promise<void>;
  updateFarmerProfile: (id: string, input: FarmerProfileInput) => Promise<Farmer>;
  setFarmerActive: (id: string, active: boolean) => Promise<void>;
  resetFarmerPassword: (requestId: string) => Promise<{
    temporaryPassword: string;
    farmerName: string;
    farmerMobile: string;
  }>;
}

const DataContext = createContext<DataContextValue | null>(null);

/** UI-side role checks. The Worker API enforces the same rules on every request. */
function forbidden(): never {
  throw new ServiceError('notAllowed');
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { session, initializing, syncSession } = useAuth();
  const [ready, setReady] = useState(false);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [suggestions, setSuggestions] = useState<BuyerSuggestion[]>([]);
  const [categories, setCategories] = useState<CropCategory[]>([]);
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [passwordRequests, setPasswordRequests] = useState<PasswordResetRequest[]>([]);

  const role = session?.role ?? null;
  const userId = session?.userId ?? null;

  const refresh = useCallback(async () => {
    if (!role) {
      setFarmers([]);
      setCrops([]);
      setBuyers([]);
      setSuggestions([]);
      setCategories([]);
      setMarketPrices([]);
      setRequirements([]);
      setPasswordRequests([]);
      setReady(true);
      return;
    }
    try {
      const [nextCrops, nextBuyers, nextSuggestions, nextCategories, nextPrices, nextRequirements] =
        await Promise.all([
          cropService.list(),
          buyerService.list(),
          suggestionService.list(),
          categoryService.list(),
          marketService.list(),
          requirementService.listAll(),
        ]);
      setCrops(nextCrops);
      setBuyers(nextBuyers);
      setSuggestions(nextSuggestions);
      setCategories(nextCategories);
      setMarketPrices(nextPrices);
      setRequirements(nextRequirements);

      if (role === 'admin') {
        const [nextFarmers, nextRequests] = await Promise.all([
          farmerService.list(),
          farmerService.listPasswordRequests(),
        ]);
        setFarmers(nextFarmers);
        setPasswordRequests(nextRequests);
      } else {
        setFarmers([]);
        setPasswordRequests([]);
      }
    } catch (error) {
      // An expired or revoked session must not leave stale private data on screen.
      if (error instanceof ServiceError && error.code === 'unauthorized') {
        setCrops([]);
        setFarmers([]);
        setSuggestions([]);
        setPasswordRequests([]);
      }
    } finally {
      setReady(true);
    }
  }, [role]);

  useEffect(() => {
    if (initializing) return;
    setReady(false);
    void refresh();
  }, [initializing, refresh, userId]);

  const requireFarmer = useCallback((): string => {
    if (!session || session.role !== 'farmer') return forbidden();
    return session.userId;
  }, [session]);

  const requireAdmin = useCallback((): void => {
    if (!session || session.role !== 'admin') forbidden();
  }, [session]);

  /** A farmer can change only the crop listings that belong to their account. */
  const requireOwnCrop = useCallback(
    (id: string): string => {
      const farmerId = requireFarmer();
      const crop = crops.find((item) => item.id === id);
      if (crop && crop.farmerId !== farmerId) forbidden();
      return farmerId;
    },
    [crops, requireFarmer],
  );

  const addCrop = useCallback(
    async (input: CropInput) => {
      requireFarmer();
      const crop = await cropService.create(input);
      await refresh();
      return crop;
    },
    [refresh, requireFarmer],
  );

  const updateCrop = useCallback(
    async (id: string, input: CropInput) => {
      requireOwnCrop(id);
      const crop = await cropService.update(id, input);
      await refresh();
      return crop;
    },
    [refresh, requireOwnCrop],
  );

  const deleteCrop = useCallback(
    async (id: string) => {
      requireOwnCrop(id);
      await cropService.remove(id);
      await refresh();
    },
    [refresh, requireOwnCrop],
  );

  const setCropStatus = useCallback(
    async (id: string, status: CropStatus) => {
      requireOwnCrop(id);
      await cropService.setStatus(id, status);
      await refresh();
    },
    [refresh, requireOwnCrop],
  );

  const moderateCrop = useCallback(
    async (id: string, status: ModerationStatus, note?: string) => {
      requireAdmin();
      await cropService.moderate(id, status, note);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const addBuyer = useCallback(
    async (input: BuyerInput) => {
      requireAdmin();
      const buyer = await buyerService.create(input);
      await refresh();
      return buyer;
    },
    [refresh, requireAdmin],
  );

  const updateBuyer = useCallback(
    async (id: string, input: BuyerInput) => {
      requireAdmin();
      const buyer = await buyerService.update(id, input);
      await refresh();
      return buyer;
    },
    [refresh, requireAdmin],
  );

  const deleteBuyer = useCallback(
    async (id: string) => {
      requireAdmin();
      await buyerService.remove(id);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const verifyBuyer = useCallback(
    async (id: string, status: VerificationStatus) => {
      requireAdmin();
      await buyerService.setVerificationStatus(id, status);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const setRequirementState = useCallback(
    async (id: string, status: RequirementStatus) => {
      requireAdmin();
      await buyerService.setRequirementStatus(id, status);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const submitSuggestion = useCallback(
    async (input: NewSuggestion) => {
      const farmerId = requireFarmer();
      const farmer = farmers.find((item) => item.id === farmerId);
      const suggestion = await suggestionService.create({
        ...input,
        farmerId,
        farmerName: farmer?.fullName ?? session?.name ?? '',
      });
      await refresh();
      return suggestion;
    },
    [farmers, refresh, requireFarmer, session?.name],
  );

  const approveSuggestion = useCallback(
    async (id: string, note: string) => {
      requireAdmin();
      const { buyer } = await suggestionService.approve(id, note);
      await refresh();
      return buyer;
    },
    [refresh, requireAdmin],
  );

  const rejectSuggestion = useCallback(
    async (id: string, note: string) => {
      requireAdmin();
      await suggestionService.reject(id, note);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const addCategory = useCallback(
    async (name: string, description = '') => {
      requireAdmin();
      const category = await categoryService.create(name, description);
      await refresh();
      return category;
    },
    [refresh, requireAdmin],
  );

  const updateCategory = useCallback(
    async (id: string, name: string, description?: string) => {
      requireAdmin();
      const category = await categoryService.update(id, name, description);
      await refresh();
      return category;
    },
    [refresh, requireAdmin],
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      requireAdmin();
      await categoryService.remove(id);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const updateFarmerProfile = useCallback(
    async (id: string, input: FarmerProfileInput) => {
      if (requireFarmer() !== id) forbidden();
      const farmer = await farmerService.updateProfile(id, input);
      syncSession(farmer);
      await refresh();
      return farmer;
    },
    [refresh, requireFarmer, syncSession],
  );

  const setFarmerActive = useCallback(
    async (id: string, active: boolean) => {
      requireAdmin();
      await farmerService.setActive(id, active);
      await refresh();
    },
    [refresh, requireAdmin],
  );

  const resetFarmerPassword = useCallback(
    async (requestId: string) => {
      requireAdmin();
      const result = await farmerService.resetPasswordRequest(requestId);
      await refresh();
      return result;
    },
    [refresh, requireAdmin],
  );

  const value = useMemo<DataContextValue>(
    () => ({
      ready,
      farmers,
      crops,
      buyers,
      suggestions,
      categories,
      marketPrices,
      requirements,
      passwordRequests,
      refresh,
      addCrop,
      updateCrop,
      deleteCrop,
      setCropStatus,
      moderateCrop,
      addBuyer,
      updateBuyer,
      deleteBuyer,
      verifyBuyer,
      setRequirementState,
      submitSuggestion,
      approveSuggestion,
      rejectSuggestion,
      addCategory,
      updateCategory,
      deleteCategory,
      updateFarmerProfile,
      setFarmerActive,
      resetFarmerPassword,
    }),
    [
      ready,
      farmers,
      crops,
      buyers,
      suggestions,
      categories,
      marketPrices,
      requirements,
      passwordRequests,
      refresh,
      addCrop,
      updateCrop,
      deleteCrop,
      setCropStatus,
      moderateCrop,
      addBuyer,
      updateBuyer,
      deleteBuyer,
      verifyBuyer,
      setRequirementState,
      submitSuggestion,
      approveSuggestion,
      rejectSuggestion,
      addCategory,
      updateCategory,
      deleteCategory,
      updateFarmerProfile,
      setFarmerActive,
      resetFarmerPassword,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used inside DataProvider');
  return context;
}
