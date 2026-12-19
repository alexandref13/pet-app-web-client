// Serviço achado na lista da loja e profissionais do serviço (dados públicos da loja)
export const bookingKeys = {
  all: ['booking'] as const,
  service: (storeId: string, serviceId: string) => [...bookingKeys.all, 'service', { storeId, serviceId }] as const,
  professionals: (storeId: string, serviceId: string) =>
    [...bookingKeys.all, 'professionals', { storeId, serviceId }] as const,
};
