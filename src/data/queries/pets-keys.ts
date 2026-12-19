export const petsKeys = {
  all: ['pets'] as const,
  list: () => [...petsKeys.all, 'list'] as const,
  detail: (id: string) => [...petsKeys.all, 'detail', id] as const,
};
