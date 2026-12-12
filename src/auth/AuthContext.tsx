import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUser, UserRole } from '@/api/types';

const AUTH_STORAGE_KEY = 'samaaroh_auth_user_v1';

interface AuthContextValue {
  user: AuthUser | null;
  loginWithEmailOtp: (params: {
    email: string;
    otp: string;
    accountType: 'organiser' | 'attendee';
  }) => AuthUser;
  switchRoleDev: (role: UserRole | 'PUBLIC') => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function resolveRoleFromEmail(
  email: string,
  accountType: 'organiser' | 'attendee',
): UserRole {
  const normalized = email.trim().toLowerCase();
  if (accountType === 'organiser') {
    if (normalized === 'team@samaaroh.app' || normalized === 'team@stagesync.app') {
      return 'TEAM';
    }
    return 'MANAGER';
  }
  if (
    normalized === 'performer@samaaroh.app' ||
    normalized === 'performer@stagesync.app'
  ) {
    return 'PARTICIPANT';
  }
  return 'AUDIENCE';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());

  const persistUser = useCallback((next: AuthUser | null) => {
    setUser(next);
    try {
      if (next) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loginWithEmailOtp = useCallback(
    ({
      email,
      otp,
      accountType,
    }: {
      email: string;
      otp: string;
      accountType: 'organiser' | 'attendee';
    }) => {
      if (!/^\d{6}$/.test(otp.trim())) {
        throw new Error('Enter any 6-digit verification code.');
      }
      const normalized = email.trim().toLowerCase();
      const role = resolveRoleFromEmail(normalized, accountType);
      const nextUser: AuthUser = {
        id: `usr-${normalized.replace(/[^a-z0-9]/g, '')}`,
        email: normalized,
        role,
      };
      persistUser(nextUser);
      return nextUser;
    },
    [persistUser],
  );

  const switchRoleDev = useCallback(
    (role: UserRole | 'PUBLIC') => {
      if (role === 'PUBLIC') {
        persistUser(null);
        return;
      }
      const emailByRole: Record<UserRole, string> = {
        MANAGER: 'organiser@samaaroh.app',
        TEAM: 'team@samaaroh.app',
        PARTICIPANT: 'performer@samaaroh.app',
        AUDIENCE: 'alex@samaaroh.app',
      };
      persistUser({
        id: `usr-dev-${role.toLowerCase()}`,
        email: emailByRole[role],
        role,
      });
    },
    [persistUser],
  );

  const logout = useCallback(() => {
    persistUser(null);
  }, [persistUser]);

  return (
    <AuthContext.Provider
      value={{ user, loginWithEmailOtp, switchRoleDev, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
