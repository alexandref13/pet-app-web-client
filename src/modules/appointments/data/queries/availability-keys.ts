export const availabilityKeys = {
  all: ['availability'] as const,
  // Prefixo de tudo que é do serviço (invalidado depois de agendar e nos erros do confirmar, WC-017)
  service: (storeId: string, serviceId: string) => [...availabilityKeys.all, { storeId, serviceId }] as const,
  // professionalId (null = qualquer/sem escolha): cada escolha tem o seu cache; from = 1º dia da janela
  range: (storeId: string, serviceId: string, professionalId: string | null, from: string) =>
    [...availabilityKeys.service(storeId, serviceId), { professionalId }, from] as const,
};
