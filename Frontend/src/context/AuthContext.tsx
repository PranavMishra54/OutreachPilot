import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  getAdditionalUserInfo,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { AuthContext, type AuthContextValue, type SignInResult } from '@/context/auth-context';
import { auth, gmailConsentProvider, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import {
  fetchCurrentUser,
  saveAuthConsent,
  syncUserWithBackend,
  type BackendUser,
} from '@/lib/api';

const GMAIL_TOKEN_STORAGE_KEY = 'outreachpilot.gmail.access_token';

function readStoredGmailToken(): string | null {
  try {
    return window.sessionStorage.getItem(GMAIL_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredGmailToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(GMAIL_TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(GMAIL_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function getFirebaseErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = String((err as { code?: string }).code);
    switch (code) {
      case 'auth/popup-closed-by-user':
        return 'Google sign-in popup was closed before completing.';
      case 'auth/cancelled-popup-request':
        return 'Another sign-in popup is already open.';
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized in Firebase Authentication settings.';
      case 'auth/network-request-failed':
        return 'Network error while connecting to Google Authentication. Please try again.';
      case 'auth/account-exists-with-different-credential':
        return 'An account already exists with a different sign-in method.';
      default:
        break;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Unable to sign in with Google. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [gmailAccessToken, setGmailAccessToken] = useState<string | null>(() => readStoredGmailToken());
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [isNewUser, setIsNewUser] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const syncedOnActionRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    let active = true;

    getRedirectResult(auth)
      .then(async (result) => {
        if (!active || !result?.user) return;
        syncedOnActionRef.current = true;
        const oauthAccessToken = GoogleAuthProvider.credentialFromResult(result)?.accessToken || null;
        if (oauthAccessToken) {
          setGmailAccessToken(oauthAccessToken);
          writeStoredGmailToken(oauthAccessToken);
        }
        const firebaseIsNew = Boolean(getAdditionalUserInfo(result)?.isNewUser);
        const token = await result.user.getIdToken();
        const synced = await syncUserWithBackend(token);
        if (active) {
          setBackendUser(synced.user);
          setIsNewUser(firebaseIsNew || synced.isNewUser);
        }
      })
      .catch((err) => {
        if (active) {
          setError(getFirebaseErrorMessage(err));
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);

      if (!nextUser) {
        setBackendUser(null);
        setIsNewUser(false);
        setLoading(false);
        return;
      }

      try {
        const token = await nextUser.getIdToken();
        if (syncedOnActionRef.current) {
          syncedOnActionRef.current = false;
        } else {
          const existing = await fetchCurrentUser(token);
          if (existing && 'id' in existing) {
            if (active) setBackendUser(existing);
          } else {
            const synced = await syncUserWithBackend(token);
            if (active) {
              setBackendUser(synced.user);
              if (synced.isNewUser) {
                setIsNewUser(true);
              }
            }
          }
        }
      } catch (err) {
        console.warn('Could not sync session with backend:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<SignInResult> => {
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured yet. Add VITE_FIREBASE_* values in Frontend/.env.');
      return { ok: false, isNewUser: false };
    }

    setError(null);
    setSigningIn(true);

    try {
      syncedOnActionRef.current = true;
      const credential = await signInWithPopup(auth, googleProvider);
      const oauthAccessToken = GoogleAuthProvider.credentialFromResult(credential)?.accessToken || null;
      if (oauthAccessToken) {
        setGmailAccessToken(oauthAccessToken);
        writeStoredGmailToken(oauthAccessToken);
      }
      const firebaseIsNew = Boolean(getAdditionalUserInfo(credential)?.isNewUser);
      const idToken = await credential.user.getIdToken();
      const synced = await syncUserWithBackend(idToken);
      const firstTimeUser = firebaseIsNew || synced.isNewUser;

      setUser(credential.user);
      setBackendUser(synced.user);
      setIsNewUser(firstTimeUser);

      return { ok: true, isNewUser: firstTimeUser };
    } catch (err) {
      syncedOnActionRef.current = false;

      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: string }).code === 'auth/popup-blocked'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { ok: false, isNewUser: false };
        } catch (redirectErr) {
          setError(getFirebaseErrorMessage(redirectErr));
          return { ok: false, isNewUser: false };
        }
      }

      setError(getFirebaseErrorMessage(err));
      return { ok: false, isNewUser: false };
    } finally {
      setSigningIn(false);
    }
  }, []);

  const connectGmailAccess = useCallback(async (): Promise<string | null> => {
    if (!isFirebaseConfigured || !auth) return null;
    try {
      const credential = await signInWithPopup(auth, gmailConsentProvider);
      const oauthAccessToken = GoogleAuthProvider.credentialFromResult(credential)?.accessToken || null;
      if (oauthAccessToken) {
        setGmailAccessToken(oauthAccessToken);
        writeStoredGmailToken(oauthAccessToken);
      }
      return oauthAccessToken;
    } catch (err) {
      setError(getFirebaseErrorMessage(err));
      return null;
    }
  }, []);

  const updateEmailConsent = useCallback(
    async (emailSendConsent: boolean, emailTrackConsent: boolean): Promise<BackendUser | null> => {
      const updated = await saveAuthConsent({ emailSendConsent, emailTrackConsent });
      setBackendUser(updated);
      return updated;
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!auth) return;
    setError(null);
    await firebaseSignOut(auth);
    setUser(null);
    setBackendUser(null);
    setGmailAccessToken(null);
    writeStoredGmailToken(null);
    setIsNewUser(false);
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const clearNewUserFlag = useCallback(() => setIsNewUser(false), []);

  const getIdToken = useCallback(async () => {
    if (!auth?.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      backendUser,
      gmailAccessToken,
      loading,
      signingIn,
      isNewUser,
      error,
      isConfigured: isFirebaseConfigured,
      signInWithGoogle,
      connectGmailAccess,
      updateEmailConsent,
      signOut,
      clearError,
      clearNewUserFlag,
      getIdToken,
    }),
    [
      user,
      backendUser,
      gmailAccessToken,
      loading,
      signingIn,
      isNewUser,
      error,
      signInWithGoogle,
      connectGmailAccess,
      updateEmailConsent,
      signOut,
      clearError,
      clearNewUserFlag,
      getIdToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
