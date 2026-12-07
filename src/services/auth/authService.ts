import { authEndpoints } from '@config/auth';
import { apiJsonRequest, apiRequest, refreshSession } from '../api/apiClient';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ProfileDetails {
  first_name: string;
  last_name: string;
  email: string;
}

export interface PasswordChange {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface AuthenticatedUser extends ProfileDetails {
  id: string;
  is_staff: boolean;
}

export const authService = {
  currentUser(): Promise<AuthenticatedUser> {
    return apiRequest<AuthenticatedUser>('/api/v1/users/current/');
  },

  updateProfile(profile: Partial<ProfileDetails>): Promise<AuthenticatedUser> {
    return apiJsonRequest<AuthenticatedUser>('/api/v1/users/current/', 'PATCH', profile);
  },

  changePassword(passwords: PasswordChange): Promise<void> {
    return apiJsonRequest<void>('/api/v1/users/current/password/', 'POST', passwords);
  },

  login(credentials: LoginCredentials): Promise<void> {
    return apiJsonRequest<void>(authEndpoints.login, 'POST', credentials, {
      retryAfterRefresh: false,
    });
  },

  refresh(): Promise<boolean> {
    return refreshSession();
  },

  logout(): Promise<void> {
    return apiJsonRequest<void>(authEndpoints.logout, 'POST', undefined, {
      retryAfterRefresh: false,
    });
  },
};
