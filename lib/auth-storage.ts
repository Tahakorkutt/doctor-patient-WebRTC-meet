import { UserRole } from '@/lib/auth-types';

const SESSION_TOKEN_KEY = 'yoom_session_token';
const SESSION_ROLE_KEY = 'yoom_session_role';
const TOKEN_PREFIX = 'yoom_token_';
const ROLE_PREFIX = 'yoom_role_';
const LEGACY_TOKEN_KEY = 'yoom_token';
const LEGACY_ROLE_KEY = 'yoom_role';

const ALL_ROLES: UserRole[] = ['patient', 'doctor', 'admin'];

const isUserRole = (value: string | null): value is UserRole =>
  value === 'patient' || value === 'doctor' || value === 'admin';

const getRoleTokenKey = (role: UserRole) => `${TOKEN_PREFIX}${role}`;

const migrateLegacySession = () => {
  if (typeof window === 'undefined') return;

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  const legacyRole = localStorage.getItem(LEGACY_ROLE_KEY);

  if (
    legacyToken &&
    isUserRole(legacyRole) &&
    !localStorage.getItem(getRoleTokenKey(legacyRole))
  ) {
    localStorage.setItem(getRoleTokenKey(legacyRole), legacyToken);
    localStorage.setItem(`${ROLE_PREFIX}${legacyRole}`, legacyRole);
  }
};

export const getCookieRole = (): UserRole | null => {
  if (typeof document === 'undefined') return null;

  const match = document.cookie.match(/(?:^|; )yoom_role=(patient|doctor|admin)/);
  return match ? (match[1] as UserRole) : null;
};

export const setAuthSession = (token: string, role: UserRole) => {
  if (typeof window === 'undefined') return;

  sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  sessionStorage.setItem(SESSION_ROLE_KEY, role);
  localStorage.setItem(getRoleTokenKey(role), token);
  localStorage.setItem(`${ROLE_PREFIX}${role}`, role);

  document.cookie = `yoom_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  document.cookie = `yoom_role=${role}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
};

export const getAuthToken = (role?: UserRole) => {
  if (typeof window === 'undefined') return null;

  migrateLegacySession();

  const resolvedRole = role ?? getAuthRole();

  if (resolvedRole) {
    const sessionRole = sessionStorage.getItem(SESSION_ROLE_KEY);
    const sessionToken = sessionStorage.getItem(SESSION_TOKEN_KEY);

    if (sessionRole === resolvedRole && sessionToken) {
      return sessionToken;
    }

    const roleToken = localStorage.getItem(getRoleTokenKey(resolvedRole));

    if (roleToken) {
      return roleToken;
    }
  }

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  const legacyRole = localStorage.getItem(LEGACY_ROLE_KEY);

  if (
    legacyToken &&
    isUserRole(legacyRole) &&
    (!resolvedRole || legacyRole === resolvedRole)
  ) {
    return legacyToken;
  }

  return sessionStorage.getItem(SESSION_TOKEN_KEY);
};

export const getAuthRole = (): UserRole | null => {
  if (typeof window === 'undefined') return null;

  migrateLegacySession();

  const sessionRole = sessionStorage.getItem(SESSION_ROLE_KEY);

  if (isUserRole(sessionRole)) {
    return sessionRole;
  }

  const cookieRole = getCookieRole();
  if (cookieRole) {
    return cookieRole;
  }

  for (const role of ALL_ROLES) {
    if (localStorage.getItem(`${ROLE_PREFIX}${role}`) === role) {
      return role;
    }
  }

  const legacyRole = localStorage.getItem(LEGACY_ROLE_KEY);
  if (isUserRole(legacyRole)) {
    return legacyRole;
  }

  return null;
};

export const clearAuthSession = (role?: UserRole) => {
  if (typeof window === 'undefined') return;

  const rolesToClear: UserRole[] = role ? [role] : [...ALL_ROLES];

  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_ROLE_KEY);

  for (const nextRole of rolesToClear) {
    localStorage.removeItem(getRoleTokenKey(nextRole));
    localStorage.removeItem(`${ROLE_PREFIX}${nextRole}`);
  }

  if (!role) {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(LEGACY_ROLE_KEY);
  }

  document.cookie = 'yoom_token=; path=/; max-age=0; SameSite=Lax';
  document.cookie = 'yoom_role=; path=/; max-age=0; SameSite=Lax';
};
