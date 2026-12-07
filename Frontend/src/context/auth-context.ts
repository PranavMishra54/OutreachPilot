import { createContext } from 'react';
import type { User } from 'firebase/auth';
import type { BackendUser } from '@/lib/api';

export type SignInResult = {
  ok: boolean;
  isNewUser: boolean;
};

export type AuthContextValue = {
  user: User | null;
  backendUser: BackendUser | null;
  gmailAccessToken: string | null;
  loading: boolean;
  signingIn: boolean;
  isNewUser: boolean;
  error: string | null;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<SignInResult>;
  connectGmailAccess: () => Promise<string | null>;
  updateEmailConsent: (emailSendConsent: boolean, emailTrackConsent: boolean) => Promise<BackendUser | null>;
  signOut: () => Promise<void>;
  clearError: () => void;
  clearNewUserFlag: () => void;
  getIdToken: () => Promise<string | null>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
