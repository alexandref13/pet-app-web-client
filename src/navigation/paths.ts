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
  agenda: '/agenda',
  pets: '/pets',
  account: '/conta',
} as const;

export type AppPath = (typeof paths)[keyof typeof paths];
