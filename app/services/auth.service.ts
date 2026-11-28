import apiClient from './api-client';
import { clearSession, setSession } from './auth-session';
import identityService from './identity.service';

interface AccessTokenResponse {
    tokenType: string;
    accessToken: string;
    expiresIn: number;
    refreshToken: string;
}

const authService = {
    login: async (email: string, password: string) => {
        const tokens = await apiClient<AccessTokenResponse>('identity/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
            anonymous: true
        });
        const session = { email, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
        setSession(session);

        const me = await identityService.getCurrentUser();
        setSession({ ...session, email: me.email, userId: me.id, roles: me.roles, isSuperAdmin: me.isSuperAdmin });
    },

    logout: () => {
        clearSession();
        window.location.href = '/login';
    }
};

export default authService;
