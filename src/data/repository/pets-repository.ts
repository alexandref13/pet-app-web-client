import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import type { PhotoChange } from '@/data/models/image';
import { isPetSize } from '@/data/models/pet-size';
import { toImageUrl } from '@/data/repository/image-url';
import { saveWithPhoto } from '@/data/repository/images-repository';

import { petsDatasource } from '@/data/datasource/pets-datasource';
import type { PetDto, PetRequestDto } from '@/data/dtos/pet-dto';
import { PET_SEXES, type Pet, type PetInput, type PetList, type PetSex } from '@/data/models/pet';

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isPetSex(value: unknown): value is PetSex {
  return typeof value === 'string' && (PET_SEXES as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Falha fechado: porte/sexo fora do contrato (ex.: enum novo no backend) nunca vira um valor adivinhado — a edição
// gravaria o valor errado de volta no PUT. owner_id é descartado: o dono sempre vem do token.
export function toPet(dto: PetDto): Pet {
  if (!isRecord(dto)) throw invalidResponse();
  const { size, sex } = dto;
  if (!isPetSize(size) || !isPetSex(sex)) throw invalidResponse();
  return {
    id: dto.id,
    name: dto.name,
    size,
    breed: dto.breed,
    sex,
    isVaccinated: dto.is_vaccinated ?? null,
    isNeutered: dto.is_neutered ?? null,
    specialCare: dto.special_care ?? null,
    photoImageId: dto.photo_image_id ?? null,
    photoUrl: toImageUrl(dto.photo_url ?? null),
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export function toPetList(dto: PetDto[]): PetList {
  if (!Array.isArray(dto)) throw invalidResponse();
  return { items: dto.map(toPet) };
}

// Sempre as 7 chaves; booleanos e null passam como estão (nunca 1/0).
// photo_image_id só entra quando definido (undefined = manter a foto no PUT / sem foto no POST)
export function toPetRequestDto(input: PetInput, photoImageId?: string | null): PetRequestDto {
  return {
    name: input.name,
    size: input.size,
    breed: input.breed,
    sex: input.sex,
    is_vaccinated: input.isVaccinated,
    is_neutered: input.isNeutered,
    special_care: input.specialCare,
    ...(photoImageId !== undefined ? { photo_image_id: photoImageId } : {}),
  };
}

export const petsRepository = {
  async list(): Promise<PetList> {
    return toPetList(await petsDatasource.list());
  },

  async get(id: string): Promise<Pet> {
    return toPet(await petsDatasource.get(id));
  },

  // O mapeamento fica fora do saveWithPhoto: resposta fora do contrato não apaga a foto que o pet já usa
  async create(input: PetInput, photo: PhotoChange): Promise<Pet> {
    const dto = await saveWithPhoto(photo, (photoImageId) => petsDatasource.create(toPetRequestDto(input, photoImageId)));
    return toPet(dto);
  },

  async update(id: string, input: PetInput, photo: PhotoChange): Promise<Pet> {
    const dto = await saveWithPhoto(photo, (photoImageId) =>
      petsDatasource.update(id, toPetRequestDto(input, photoImageId)),
    );
    return toPet(dto);
  },

  remove(id: string): Promise<void> {
    return petsDatasource.remove(id);
  },
};
