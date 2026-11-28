
import * as SecureStore from 'expo-secure-store';
import { fetch } from 'expo/fetch';

export const API_BASE_URL =
  'http://192.168.100.20:8000';

const TOKEN_KEY = 'dq_palmnet_admin_token';

export type AdminLoginResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  email: string;
};

export async function saveAdminSession(
  token: string
): Promise<void> {
  await SecureStore.setItemAsync(
    TOKEN_KEY,
    token
  );
}

export async function getAdminToken():
  Promise<string | null> {
  return SecureStore.getItemAsync(
    TOKEN_KEY
  );
}

export async function clearAdminSession():
  Promise<void> {
  await SecureStore.deleteItemAsync(
    TOKEN_KEY
  );
}

export async function verifyAdminSession():
  Promise<boolean> {
  const token = await getAdminToken();

  if (!token) {
    return false;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/auth/me`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status === 401) {
      await clearAdminSession();
      return false;
    }

    return response.ok;
  } catch {
    return false;
  }
}

export async function logoutAdmin():
  Promise<void> {
  const token = await getAdminToken();

  try {
    if (token) {
      await fetch(
        `${API_BASE_URL}/auth/logout`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    }
  } finally {
    await clearAdminSession();
  }
}
