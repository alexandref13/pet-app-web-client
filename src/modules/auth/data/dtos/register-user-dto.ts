// Corpo de POST /users (../backend/docs/api/users.md)
export type AddressRequestDto = {
  zip_code: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

export type RegisterUserRequestDto = {
  name: string;
  email: string;
  phone: string;
  password: string;
  birth_date: string | null;
  address: AddressRequestDto | null;
};

// 202 com mensagem genérica (sempre a mesma, exista ou não a conta)
export type RegisterUserResponseDto = {
  message: string;
};
