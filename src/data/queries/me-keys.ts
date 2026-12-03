// Quem altera o usuário invalida meKeys.all sem importar outro módulo
export const meKeys = {
  all: ['me'] as const,
  detail: () => [...meKeys.all, 'detail'] as const,
};
