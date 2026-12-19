import type { PhotoChange } from '@/data/models/image';
import type { User } from '@/data/models/user';
import { saveWithPhoto } from '@/data/repository/images-repository';
import { toUser } from '@/data/repository/me-repository';

import { profileDatasource } from '../datasource/profile-datasource';
import type { UpdateProfileRequestDto } from '../dtos/profile-dto';
import type { ProfileInput } from '../models/profile';

// Sempre name, phone e birth_date (PUT de substituição total; phone obrigatório). photo_image_id só entra quando
// definido: undefined (manter a foto) omite a chave, null remove, um id troca.
export function toUpdateProfileRequestDto(input: ProfileInput, photoImageId?: string | null): UpdateProfileRequestDto {
  return {
    name: input.name,
    phone: input.phone,
    birth_date: input.birthDate,
    ...(photoImageId !== undefined ? { photo_image_id: photoImageId } : {}),
  };
}

export const profileRepository = {
  // Ordem do saveWithPhoto: upload → PUT /me → (falha do servidor) apaga a imagem enviada. O mapeamento fica fora:
  // resposta fora do contrato não apaga a foto que o perfil já usa.
  async update(input: ProfileInput, photo: PhotoChange): Promise<User> {
    const dto = await saveWithPhoto(photo, (photoImageId) =>
      profileDatasource.update(toUpdateProfileRequestDto(input, photoImageId)),
    );
    return toUser(dto);
  },
};
