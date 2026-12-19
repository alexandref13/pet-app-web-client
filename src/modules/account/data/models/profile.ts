// Dados do "Editar perfil" (a foto vai à parte, como PhotoChange)
export type ProfileInput = {
  name: string;
  // Só dígitos (DDD + número)
  phone: string;
  // AAAA-MM-DD ou null (limpa)
  birthDate: string | null;
};

export type PasswordChangeInput = {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
};
