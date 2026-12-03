import { createApiClient } from './create-api-client';
import { toApiError } from './to-api-error';

// Cliente cru para refresh/logout: sem Bearer e sem refresh automático (nunca entra em loop)
export const authHttpClient = createApiClient();

authHttpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
);
