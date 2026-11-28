export interface AuthSession {
    email: string;
    accessToken: string;
    refreshToken: string;
    // From GET identity/me at sign-in. Only shapes the UI (e.g. the user filter); the API enforces every access rule itself.
    userId?: string;
    roles?: string[];
    isSuperAdmin?: boolean;
}

const STORAGE_KEY = 'business-ledger-session';

export const getSession = (): AuthSession | null => {
    if (typeof window === 'undefined') return null;
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as AuthSession) : null;
};

export const setSession = (session: AuthSession) => localStorage.setItem(STORAGE_KEY, JSON.stringify(session));

export const clearSession = () => localStorage.removeItem(STORAGE_KEY);

export const getCurrentUserEmail = () => getSession()?.email ?? '';

export const isSuperAdmin = () => !!getSession()?.isSuperAdmin;
