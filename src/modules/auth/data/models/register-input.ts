export type AddressInput = {
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  // Só dígitos (DDD + número)
  phone: string;
  password: string;
  // AAAA-MM-DD ou null quando não informada
  birthDate: string | null;
  address: AddressInput | null;
};
