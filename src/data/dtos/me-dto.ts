// Corpo de GET /me (../backend/docs/api/users.md)
export type AddressDto = {
  zip_code: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

export type MeDto = {
  id: string;
  name: string;
  email: string;
  phone: string;
  email_verified: boolean;
  birth_date: string | null;
  address: AddressDto | null;
  pet_ids: string[];
  photo_image_id: string | null;
  photo_url: string | null;
  created_at: string;
};
