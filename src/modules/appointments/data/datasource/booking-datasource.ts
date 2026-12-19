import { httpClient } from '@/data/datasource/http-client';

import type { AvailabilityDto, AvailabilityQueryDto } from '../dtos/availability-dto';
import type { BookingServicePageDto } from '../dtos/booking-service-dto';
import type { ServiceProfessionalsDto } from '../dtos/professional-dto';
import type { AvailabilityParams } from '../models/availability';

// Página do maior tamanho do contrato: a busca do serviço lê poucas páginas
export const BOOKING_SERVICES_PAGE_SIZE = 50;

// Os ids vão codificados: nunca viram outro segmento da URL
function servicesPath(storeId: string): string {
  return `/stores/${encodeURIComponent(storeId)}/services`;
}

function servicePath(storeId: string, serviceId: string): string {
  return `${servicesPath(storeId)}/${encodeURIComponent(serviceId)}`;
}

// Rotas públicas da loja usadas pelo agendamento (o http-client não exige sessão nelas, public-routes.ts)
export const bookingDatasource = {
  async listServices(storeId: string, page: number): Promise<BookingServicePageDto> {
    const response = await httpClient.get<BookingServicePageDto>(servicesPath(storeId), {
      params: { page, size: BOOKING_SERVICES_PAGE_SIZE },
    });
    return response.data;
  },

  async listProfessionals(storeId: string, serviceId: string): Promise<ServiceProfessionalsDto> {
    const response = await httpClient.get<ServiceProfessionalsDto>(`${servicePath(storeId, serviceId)}/professionals`);
    return response.data;
  },

  async getAvailability({ storeId, serviceId, professionalId, from, to }: AvailabilityParams): Promise<AvailabilityDto> {
    // Loja sem a escolha responde 404 a um professional_id: a chave só vai com um profissional escolhido
    const params: AvailabilityQueryDto = { from, to };
    if (professionalId !== null) params.professional_id = professionalId;
    const response = await httpClient.get<AvailabilityDto>(`${servicePath(storeId, serviceId)}/availability`, { params });
    return response.data;
  },
};
