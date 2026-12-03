export type Address = {
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  // Só dígitos, como recebido (DDD + número)
  phone: string;
  isEmailVerified: boolean;
  // YYYY-MM-DD (string, sem Date: evita deslocamento de fuso)
  birthDate: string | null;
  address: Address | null;
  petIds: string[];
  photoImageId: string | null;
  // URL absoluta da foto (null sem foto)
  photoUrl: string | null;
  createdAt: string;
};
