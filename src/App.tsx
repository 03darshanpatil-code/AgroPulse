import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ScrollToTop } from './components/routing/ScrollToTop';
import { RequireAdmin, RequireFarmer } from './components/routing/RouteGuards';
import { FarmerLayout } from './components/layout/FarmerLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import Landing from './pages/Landing';
import FarmerLogin from './pages/auth/FarmerLogin';
import FarmerRegister from './pages/auth/FarmerRegister';
import ForgotPassword from './pages/auth/ForgotPassword';
import AdminLogin from './pages/auth/AdminLogin';

// Portal pages load on demand so the first visit stays light.
const NotFound = lazy(() => import('./pages/NotFound'));
const Dashboard = lazy(() => import('./pages/farmer/Dashboard'));
const MyCrops = lazy(() => import('./pages/farmer/MyCrops'));
const CropFormPage = lazy(() => import('./pages/farmer/CropFormPage'));
const BuyerDirectory = lazy(() => import('./pages/farmer/BuyerDirectory'));
const BuyerDetails = lazy(() => import('./pages/farmer/BuyerDetails'));
const SuggestBuyer = lazy(() => import('./pages/farmer/SuggestBuyer'));
const MarketPrices = lazy(() => import('./pages/farmer/MarketPrices'));
const NearbyBuyers = lazy(() => import('./pages/farmer/NearbyBuyers'));
const Profile = lazy(() => import('./pages/farmer/Profile'));
const Settings = lazy(() => import('./pages/farmer/Settings'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminFarmers = lazy(() => import('./pages/admin/AdminFarmers'));
const AdminBuyers = lazy(() => import('./pages/admin/AdminBuyers'));
const AdminSuggestions = lazy(() => import('./pages/admin/AdminSuggestions'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminListings = lazy(() => import('./pages/admin/AdminListings'));

function RouteFallback() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm text-muted">{t('common.loading')}</p>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<FarmerLogin />} />
                <Route path="/register" element={<FarmerRegister />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/admin/login" element={<AdminLogin />} />

                <Route element={<RequireFarmer />}>
                  <Route path="/app" element={<FarmerLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="crops" element={<MyCrops />} />
                    <Route path="crops/new" element={<CropFormPage mode="add" />} />
                    <Route path="crops/:id/edit" element={<CropFormPage mode="edit" />} />
                    <Route path="buyers" element={<BuyerDirectory />} />
                    <Route path="buyers/:buyerId" element={<BuyerDetails />} />
                    <Route path="market" element={<MarketPrices />} />
                    <Route path="nearby" element={<NearbyBuyers />} />
                    <Route path="suggest-buyer" element={<SuggestBuyer />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="settings" element={<Settings />} />
                  </Route>
                </Route>

                <Route element={<RequireAdmin />}>
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="farmers" element={<AdminFarmers />} />
                    <Route path="buyers" element={<AdminBuyers />} />
                    <Route path="suggestions" element={<AdminSuggestions />} />
                    <Route path="categories" element={<AdminCategories />} />
                    <Route path="listings" element={<AdminListings />} />
                    <Route path="settings" element={<AdminSettings />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
