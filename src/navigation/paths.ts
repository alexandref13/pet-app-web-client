// Única fonte dos caminhos de rota: nunca escrever URL literal fora daqui.
// Mapa completo previsto no design (design/web-client-v1/README.md); cada rota entra com a task do seu módulo.
export const paths = {
  home: '/',
  login: '/entrar',
  register: '/criar-conta',
  verifyEmail: '/confirmar-email',
  forgotPassword: '/esqueci-senha',
  resetCode: '/esqueci-senha/codigo',
  newPassword: '/esqueci-senha/nova-senha',
  explore: '/explorar',
  // Perfil da loja: a rota entra na WC-004 (até lá cai no "*" → Início)
  storeProfile: '/lojas/:storeId',
  agenda: '/agenda',
  pets: '/pets',
  petNew: '/pets/novo',
  petDetail: '/pets/:petId',
  petEdit: '/pets/:petId/editar',
  account: '/conta',
  accountProfile: '/conta/perfil',
  accountPassword: '/conta/senha',
  accountEmail: '/conta/email',
  accountEmailCode: '/conta/email/codigo',
  accountAddresses: '/conta/enderecos',
  accountAddressNew: '/conta/enderecos/novo',
  accountAddressEdit: '/conta/enderecos/:addressId',
} as const;

export type AppPath = (typeof paths)[keyof typeof paths];

// Caminhos com id (o id vai codificado: nunca vira outro segmento da URL)
export function buildPetPath(petId: string): string {
  return `/pets/${encodeURIComponent(petId)}`;
}

export function buildPetEditPath(petId: string): string {
  return `${buildPetPath(petId)}/editar`;
}

export function storeProfilePath(storeId: string): string {
  return `/lojas/${encodeURIComponent(storeId)}`;
}

export function buildAccountAddressEditPath(addressId: string): string {
  return `/conta/enderecos/${encodeURIComponent(addressId)}`;
}
