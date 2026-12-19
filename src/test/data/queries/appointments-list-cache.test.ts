import { QueryClient, type InfiniteData } from '@tanstack/react-query';

import type { Appointment, AppointmentPage, AppointmentScope } from '@/data/models/appointment';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { findInFreshAppointmentLists, removeFromFreshUpcomingList } from '@/data/queries/appointments-list-cache';
import { toAppointment } from '@/data/repository/appointments-repository';
import { appointmentDto } from '@/test/support/appointments';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const id = (index: number) => `1a2b3c4d-0000-4000-8000-${String(index).padStart(12, '0')}`;
const appointment = (index: number, patch: Partial<Parameters<typeof appointmentDto>[0]> = {}): Appointment =>
  toAppointment(appointmentDto({ id: id(index), ...patch }));

function pages(items: Appointment[][], totalPages = items.length): InfiniteData<AppointmentPage> {
  return {
    pages: items.map((pageItems, page) => ({ items: pageItems, page, totalItems: 99, totalPages })),
    pageParams: items.map((_, page) => page),
  };
}

function seed(client: QueryClient, scope: AppointmentScope, data: InfiniteData<AppointmentPage>, updatedAt = NOW) {
  client.setQueryData(appointmentsKeys.list(scope), data, { updatedAt });
}

describe('appointments-list-cache', () => {
  let client: QueryClient;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  });

  afterEach(() => {
    client.clear();
    vi.useRealTimers();
  });

  describe('findInFreshAppointmentLists', () => {
    it('acha o item em qualquer pagina de uma lista fresca, com a idade da lista', () => {
      seed(client, 'past', pages([[appointment(1)], [appointment(2)]]), NOW - 1000);

      expect(findInFreshAppointmentLists(client, id(2))).toEqual({ appointment: appointment(2), dataUpdatedAt: NOW - 1000 });
      expect(findInFreshAppointmentLists(client, id(9))).toBeUndefined();
    });

    it('lista com 30 s ou mais nao serve (FRESHNESS.live)', () => {
      seed(client, 'upcoming', pages([[appointment(1)]]), NOW - 30_000);

      expect(findInFreshAppointmentLists(client, id(1))).toBeUndefined();
      seed(client, 'upcoming', pages([[appointment(1)]]), NOW - 29_999);
      expect(findInFreshAppointmentLists(client, id(1))).toBeDefined();
    });

    it('lista invalidada nao serve', async () => {
      seed(client, 'upcoming', pages([[appointment(1)]]));
      await client.invalidateQueries({ queryKey: appointmentsKeys.list('upcoming') });

      expect(findInFreshAppointmentLists(client, id(1))).toBeUndefined();
    });

    it('lista com fetch em voo nao serve', () => {
      seed(client, 'upcoming', pages([[appointment(1)]]));
      // O clear() do afterEach cancela o fetch: a rejeição é esperada
      client
        .fetchQuery({ queryKey: appointmentsKeys.list('upcoming'), queryFn: () => new Promise<never>(() => {}) })
        .catch(() => undefined);

      expect(client.getQueryState(appointmentsKeys.list('upcoming'))?.fetchStatus).toBe('fetching');
      expect(findInFreshAppointmentLists(client, id(1))).toBeUndefined();
    });

    it('nas duas listas: vence a buscada mais recentemente', () => {
      const older = appointment(1, { status: 'SCHEDULED' });
      const newer = appointment(1, { status: 'CANCELLED', cancelled_by: 'STORE' });
      seed(client, 'upcoming', pages([[older]]), NOW - 5000);
      seed(client, 'past', pages([[newer]]), NOW - 1000);

      expect(findInFreshAppointmentLists(client, id(1))?.appointment.status).toBe('CANCELLED');
    });

    it('a agenda do pet (petUpcoming) nunca e fonte', () => {
      client.setQueryData(appointmentsKeys.petUpcoming('p'), [appointment(1)], { updatedAt: NOW });

      expect(findInFreshAppointmentLists(client, id(1))).toBeUndefined();
    });
  });

  describe('removeFromFreshUpcomingList', () => {
    it('todas as paginas carregadas: tira a linha, mantem as outras paginas, pageParams e o dataUpdatedAt', () => {
      seed(client, 'upcoming', pages([[appointment(1), appointment(2)], [appointment(3)]]), NOW - 2000);
      vi.setSystemTime(NOW + 1000);

      expect(removeFromFreshUpcomingList(client, id(2))).toBe(true);

      const data = client.getQueryData<InfiniteData<AppointmentPage>>(appointmentsKeys.list('upcoming'));
      expect(data?.pages.map((page) => page.items.map((item) => item.id))).toEqual([[id(1)], [id(3)]]);
      expect(data?.pageParams).toEqual([0, 1]);
      // O total cai junto (a Agenda anuncia "N agendamentos" pela última página)
      expect(data?.pages.map((page) => page.totalItems)).toEqual([98, 98]);
      expect(client.getQueryState(appointmentsKeys.list('upcoming'))?.dataUpdatedAt).toBe(NOW - 2000);
    });

    it('com paginas por carregar: nao mexe e devolve false', () => {
      const data = pages([[appointment(1)]], 2);
      seed(client, 'upcoming', data);

      expect(removeFromFreshUpcomingList(client, id(1))).toBe(false);
      expect(client.getQueryData(appointmentsKeys.list('upcoming'))).toBe(data);
    });

    it.each([
      ['velha', NOW - 30_000, id(1)],
      ['sem o item', NOW, id(9)],
    ])('lista %s: false', (_label, updatedAt, target) => {
      seed(client, 'upcoming', pages([[appointment(1)]]), updatedAt);

      expect(removeFromFreshUpcomingList(client, target)).toBe(false);
    });

    it('sem lista em cache: false', () => {
      expect(removeFromFreshUpcomingList(client, id(1))).toBe(false);
    });
  });
});
