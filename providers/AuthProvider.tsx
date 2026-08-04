'use client';

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { api } from '@/lib/api';
import { AuthUser, UserRole } from '@/lib/auth-types';
import {
  clearAuthSession,
  getAuthRole,
  getAuthToken,
  getCookieRole,
  setAuthSession,
} from '@/lib/auth-storage';
import { clearSelectedDoctor } from '@/lib/selection-storage';

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isLoaded: boolean;
  loginPatient: (email: string, password: string) => Promise<void>;
  registerPatient: (
    email: string,
    username: string,
    password: string,
  ) => Promise<void>;
  loginDoctor: (email: string, password: string) => Promise<void>;
  registerDoctor: (data: {
    email: string;
    fullName: string;
    specialty: string;
    password: string;
  }) => Promise<void>;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const getBootstrapRoles = (): UserRole[] => {
  const pathname = window.location.pathname;
  const cookieRole = getCookieRole();

  if (pathname.startsWith('/admin')) {
    return ['admin', 'doctor', 'patient'];
  }

  if (pathname.startsWith('/doctor')) {
    return ['doctor', 'patient', 'admin'];
  }

  if (pathname.startsWith('/meeting')) {
    if (cookieRole === 'patient') return ['patient', 'doctor', 'admin'];
    if (cookieRole === 'doctor') return ['doctor', 'patient', 'admin'];
    if (cookieRole === 'admin') return ['admin', 'doctor', 'patient'];
    return ['patient', 'doctor', 'admin'];
  }

  return ['patient', 'doctor', 'admin'];
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      const currentPath = window.location.pathname;
      const isAuthSignUp =
        currentPath.startsWith('/doctor/sign-up') ||
        currentPath === '/sign-up' ||
        currentPath.startsWith('/sign-up/');

      if (isAuthSignUp) {
        clearAuthSession();
        setUser(null);
        setToken(null);
        setIsLoaded(true);
        return;
      }

      for (const role of getBootstrapRoles()) {
        const authToken = getAuthToken(role);

        if (!authToken) {
          continue;
        }

        try {
          const { user: authUser } = await api[role].getMe(authToken);
          setAuthSession(authToken, authUser.role);
          setUser(authUser);
          setToken(authToken);
          setIsLoaded(true);
          return;
        } catch {
          // Try the next role token if this one is invalid.
        }
      }

      clearAuthSession();
      setUser(null);
      setToken(null);
      setIsLoaded(true);
    };

    bootstrap();
  }, []);

  useEffect(() => {
    const isAuthSignUp =
      pathname.startsWith('/doctor/sign-up') ||
      pathname === '/sign-up' ||
      pathname.startsWith('/sign-up/');

    if (!isAuthSignUp) return;

    clearAuthSession();
    setUser(null);
    setToken(null);
  }, [pathname]);

  const saveSession = useCallback((authUser: AuthUser, authToken: string) => {
    setAuthSession(authToken, authUser.role);
    setUser(authUser);
    setToken(authToken);
  }, []);

  const loginPatient = useCallback(
    async (email: string, password: string) => {
      const { user: authUser, token: authToken } = await api.patient.login(
        email,
        password,
      );
      saveSession(authUser, authToken);
      router.push('/select-doctor');
    },
    [router, saveSession],
  );

  const registerPatient = useCallback(
    async (email: string, username: string, password: string) => {
      const { user: authUser, token: authToken } = await api.patient.register({
        email,
        username,
        password,
      });
      saveSession(authUser, authToken);
      router.push('/select-doctor');
    },
    [router, saveSession],
  );

  const loginDoctor = useCallback(
    async (email: string, password: string) => {
      clearSelectedDoctor();
      const { user: authUser, token: authToken } = await api.doctor.login(
        email,
        password,
      );
      saveSession(authUser, authToken);
      router.push('/doctor');
    },
    [router, saveSession],
  );

  const registerDoctor = useCallback(
    async (data: {
      email: string;
      fullName: string;
      specialty: string;
      password: string;
    }) => {
      clearSelectedDoctor();
      const { user: authUser, token: authToken } = await api.doctor.register(
        data,
      );
      saveSession(authUser, authToken);
      router.push('/doctor');
    },
    [router, saveSession],
  );

  const loginAdmin = useCallback(
    async (email: string, password: string) => {
      clearSelectedDoctor();
      const { user: authUser, token: authToken } = await api.admin.login(
        email,
        password,
      );
      saveSession(authUser, authToken);
      router.push('/admin');
    },
    [router, saveSession],
  );

  const logout = useCallback(() => {
    const role = user?.role || getAuthRole();
    clearAuthSession(role || undefined);
    clearSelectedDoctor();
    setUser(null);
    setToken(null);

    if (role === 'doctor') {
      router.push('/doctor/sign-in');
      return;
    }

    if (role === 'admin') {
      router.push('/admin/sign-in');
      return;
    }

    router.push('/sign-in');
  }, [router, user?.role]);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoaded,
      loginPatient,
      registerPatient,
      loginDoctor,
      registerDoctor,
      loginAdmin,
      logout,
    }),
    [
      user,
      token,
      isLoaded,
      loginPatient,
      registerPatient,
      loginDoctor,
      registerDoctor,
      loginAdmin,
      logout,
    ],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};
