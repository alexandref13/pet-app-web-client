import { ApiError } from '@/data/datasource/api-error';
import type { PetDto } from '@/modules/pets/data/dtos/pet-dto';
import type { Pet } from '@/modules/pets/data/models/pet';
import { toPet } from '@/modules/pets/data/repository/pets-repository';

// Pets fictícios no formato do contrato (../backend/docs/api/pets.md)
export const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';
export const OTHER_PET_ID = '9a1c4e7b-2f3d-4c8a-b6e5-1d0f9e8a7c63';
export const PHOTO_ID = '387f39a7-0f4e-42a4-ab49-f60c8a069ed7';

export const petDto: PetDto = {
  id: PET_ID,
  owner_id: '5b0e2a4c-8d1f-4e3a-9b7c-6f2d1a0e9c84',
  name: 'Thor',
  size: 'BIG',
  breed: 'Golden Retriever',
  sex: 'MALE',
  is_vaccinated: true,
  is_neutered: null,
  special_care: null,
  photo_image_id: null,
  photo_url: null,
  created_at: '2026-11-01T10:00:00Z',
  updated_at: '2026-11-02T10:00:00Z',
};

export const otherPetDto: PetDto = {
  ...petDto,
  id: OTHER_PET_ID,
  name: 'Mel',
  size: 'SMALL',
  breed: 'Shih-tzu',
  sex: 'FEMALE',
  is_vaccinated: false,
};

export const pet: Pet = toPet(petDto);
export const otherPet: Pet = toPet(otherPetDto);

export function petNotFoundError(): ApiError {
  return new ApiError({ status: 404, code: 'PET_NOT_FOUND', message: 'Pet não encontrado.' });
}

export function petHasAppointmentsError(): ApiError {
  return new ApiError({
    status: 409,
    code: 'PET_HAS_APPOINTMENTS',
    message: 'Este pet tem agendamentos e não pode ser excluído.',
  });
}
