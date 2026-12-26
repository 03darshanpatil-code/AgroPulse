import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services';
import type { AuthSession, Farmer, FarmerRegistrationInput } from '../types';

interface AuthContextValue {
  session: AuthSession | null;
  /** True until the server session cookie has been checked on first load. */
  initializing: boolean;
  loginFarmer: (identifier: string, password: string) => Promise<Farmer>;
  registerFarmer: (input: FarmerRegistrationInput) => Promise<Farmer>;
  loginAdmin: (email: string, password: string) => Promise<AuthSession>;
  logout: () => void;
  syncSession: (farmer: Farmer) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    authService
      .getSession()
      .then((next) => {
        if (active) setSession(next);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loginFarmer = useCallback(async (identifier: string, password: string) => {
    const farmer = await authService.loginFarmer(identifier, password);
    setSession({
      role: 'farmer',
      userId: farmer.id,
      name: farmer.fullName,
      email: farmer.email,
    });
    return farmer;
  }, []);

  const registerFarmer = useCallback(async (input: FarmerRegistrationInput) => {
    const farmer = await authService.registerFarmer(input);
    setSession({
      role: 'farmer',
      userId: farmer.id,
      name: farmer.fullName,
      email: farmer.email,
    });
    return farmer;
  }, []);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const adminSession = await authService.loginAdmin(email, password);
    setSession(adminSession);
    return adminSession;
  }, []);

  const logout = useCallback(() => {
    setSession(null);
    void authService.logout();
  }, []);

  const syncSession = useCallback((farmer: Farmer) => {
    setSession((current) =>
      current && current.role === 'farmer' && current.userId === farmer.id
        ? { ...current, name: farmer.fullName, email: farmer.email }
        : current,
    );
  }, []);

  const value = useMemo(
    () => ({ session, initializing, loginFarmer, registerFarmer, loginAdmin, logout, syncSession }),
    [session, initializing, loginFarmer, registerFarmer, loginAdmin, logout, syncSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
