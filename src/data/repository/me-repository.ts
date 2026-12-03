import { meDatasource } from '@/data/datasource/me-datasource';
import type { MeDto } from '@/data/dtos/me-dto';
import type { User } from '@/data/models/user';

export function toUser(dto: MeDto): User {
  return {
    id: dto.id,
    name: dto.name,
    email: dto.email,
    phone: dto.phone,
    isEmailVerified: dto.email_verified,
    birthDate: dto.birth_date,
    address: dto.address && {
      zipCode: dto.address.zip_code,
      street: dto.address.street,
      number: dto.address.number,
      complement: dto.address.complement?.trim() ? dto.address.complement : null,
      neighborhood: dto.address.neighborhood,
      city: dto.address.city,
      state: dto.address.state,
    },
    petIds: dto.pet_ids,
    photoImageId: dto.photo_image_id ?? null,
    photoUrl: dto.photo_url ?? null,
    createdAt: dto.created_at,
  };
}

export const meRepository = {
  async get(): Promise<User> {
    return toUser(await meDatasource.get());
  },
};
