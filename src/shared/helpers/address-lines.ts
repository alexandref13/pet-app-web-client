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
