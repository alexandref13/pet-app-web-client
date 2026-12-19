import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { appointmentsDatasource } from '@/modules/appointments/data/datasource/appointments-datasource';
import { bookingDatasource } from '@/modules/appointments/data/datasource/booking-datasource';

const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const SERVICE_ID = 'c4a10000-0000-4000-8000-000000000001';
const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';

describe('datasources do agendamento', () => {
  let requests: InternalAxiosRequestConfig[];

  beforeEach(() => {
    requests = [];
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      requests.push(config);
      return { status: 200, statusText: 'OK', headers: {}, config, data: {} } as AxiosResponse;
    };
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
  });

  it('servicos da loja: pagina de 50', async () => {
    await bookingDatasource.listServices(STORE_ID, 2);

    expect(requests[0].url).toBe(`/stores/${STORE_ID}/services`);
    expect(requests[0].params).toEqual({ page: 2, size: 50 });
  });

  it('profissionais do servico', async () => {
    await bookingDatasource.listProfessionals(STORE_ID, SERVICE_ID);

    expect(requests[0].url).toBe(`/stores/${STORE_ID}/services/${SERVICE_ID}/professionals`);
  });

  it('disponibilidade: professional_id so com um profissional escolhido', async () => {
    const base = { storeId: STORE_ID, serviceId: SERVICE_ID, from: '2026-12-01', to: '2026-12-15' };
    await bookingDatasource.getAvailability({ ...base, professionalId: null });
    await bookingDatasource.getAvailability({ ...base, professionalId: '9f0f0000-0000-4000-8000-000000000001' });

    expect(requests[0].url).toBe(`/stores/${STORE_ID}/services/${SERVICE_ID}/availability`);
    expect(requests[0].params).toEqual({ from: '2026-12-01', to: '2026-12-15' });
    expect(requests[1].params).toEqual({ from: '2026-12-01', to: '2026-12-15', professional_id: '9f0f0000-0000-4000-8000-000000000001' });
  });

  it('agenda do pet: proximos, filtrados pelo pet', async () => {
    await appointmentsDatasource.listPetUpcoming(PET_ID, 1, 50);

    expect(requests[0].url).toBe('/me/appointments');
    expect(requests[0].params).toEqual({ scope: 'upcoming', pet_id: PET_ID, page: 1, size: 50 });
  });

  it('ids vao codificados no caminho', async () => {
    await bookingDatasource.listProfessionals('a/b', 'c?d');

    expect(requests[0].url).toBe('/stores/a%2Fb/services/c%3Fd/professionals');
  });
});
