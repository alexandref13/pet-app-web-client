export const addressesKeys = {
  all: ['account', 'addresses'] as const,
  list: () => [...addressesKeys.all, 'list'] as const,
};
