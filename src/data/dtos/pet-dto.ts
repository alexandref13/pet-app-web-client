// Contrato: ../backend/docs/api/pets.md
export type PetDto = {
  id: string;
  owner_id: string;
  name: string;
  size: string;
  breed: string;
  sex: string;
  is_vaccinated: boolean | null;
  is_neutered: boolean | null;
  special_care: string | null;
  photo_image_id: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
};

// Corpo de POST/PUT: as 7 chaves sempre presentes (PUT é substituição total; null limpa).
// photo_image_id é opcional: omitido mantém a foto, null remove, um id novo troca
export type PetRequestDto = {
  name: string;
  size: string;
  breed: string;
  sex: string;
  is_vaccinated: boolean | null;
  is_neutered: boolean | null;
  special_care: string | null;
  photo_image_id?: string | null;
};
