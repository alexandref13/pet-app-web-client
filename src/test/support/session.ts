import type { QueryClient } from '@tanstack/react-query';

import { tokenStorage } from '@/data/datasource/token-storage';
import type { MeDto } from '@/data/dtos/me-dto';
import type { TokenResponseDto } from '@/data/dtos/token-response-dto';
import type { User } from '@/data/models/user';
import { meKeys } from '@/data/queries/me-keys';
import { toUser } from '@/data/repository/me-repository';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';

// O localStorage do jsdom sobrevive entre testes do mesmo arquivo: limpar sempre
export async function resetSession(): Promise<void> {
  useSessionStore.setState(initialSessionState);
  await tokenStorage.clear();
}

export const tokenResponseDto: TokenResponseDto = {
  access_token: 'access-1',
  token_type: 'Bearer',
  expires_in: 900,
  refresh_token: 'refresh-1',
  refresh_expires_in: 2_592_000,
};

// GET /me de um cliente (dados fictícios)
export const customerMeDto: MeDto = {
  id: 'user-1',
  name: 'Ana Souza',
  email: 'cliente@petapp.local',
  phone: '11987654321',
  email_verified: true,
  birth_date: null,
  address: null,
  pet_ids: [],
  photo_image_id: null,
  photo_url: null,
  created_at: '2026-01-01T00:00:00Z',
};

export const customerUser: User = toUser(customerMeDto);
export const unverifiedUser: User = { ...customerUser, isEmailVerified: false };

// Põe o /me no cache sem rede. staleTime infinito evita refetch.
export function seedMe(client: QueryClient, user: User = customerUser): void {
  client.setQueryDefaults(meKeys.all, { staleTime: Infinity });
  client.setQueryData(meKeys.detail(), user);
}
