// Partes do endereço usadas na linha curta (Address do /me e o endereço das lojas têm estes campos)
export type AddressPlace = {
  neighborhood: string;
  city: string;
  state: string;
};

// "Bairro, Cidade/UF" (porta do addressOneLine(…, 'short') do mobile): cartão de loja, endereços da conta
export function addressShortLine(address: AddressPlace): string {
  return `${address.neighborhood}, ${address.city}/${address.state}`;
}

// Endereço completo (perfil da loja): rua, número e complemento opcional
export type AddressFull = AddressPlace & {
  street: string;
  number: string;
  complement: string | null;
};

// "Rua X, 123, Compl. — Bairro, Cidade/UF" (porta do addressOneLine(…, 'full') do mobile)
export function addressFullLine(address: AddressFull): string {
  const street = `${address.street}, ${address.number}`;
  const streetPart = address.complement ? `${street}, ${address.complement}` : street;
  return `${streetPart} — ${addressShortLine(address)}`;
}
