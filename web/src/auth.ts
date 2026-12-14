import { createContext, useContext } from 'react';
import type { User } from 'firebase/auth';
import type { UserProfile, UserRole } from './types';

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  hasSessionHint: boolean;
  checkingRedirect: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: (preferredRole?: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  getPendingRole: () => UserRole;
  clearPendingRole: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
