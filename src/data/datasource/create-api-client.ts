import { create, type AxiosInstance } from 'axios';

import { appConfig } from '@/app/config/app-config';

const REQUEST_TIMEOUT_MS = 15_000;

export function createApiClient(): AxiosInstance {
  return create({
    baseURL: appConfig.apiUrl,
    timeout: REQUEST_TIMEOUT_MS,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  });
}
