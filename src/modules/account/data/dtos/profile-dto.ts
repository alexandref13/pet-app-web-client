// Contrato: ../backend/docs/api/users.md (PUT /me, PUT /me/password)

// PUT /me: substituição total de name, phone e birth_date. `phone` é OBRIGATÓRIO em todo PUT (API-014): sem ele o
// backend responde 422. photo_image_id: omitido mantém a foto, null remove, um id novo troca.
export type UpdateProfileRequestDto = {
  name: string;
  phone: string;
  birth_date: string | null;
  photo_image_id?: string | null;
};

// Senhas exatamente como digitadas (nunca aparadas)
export type ChangePasswordRequestDto = {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
};
