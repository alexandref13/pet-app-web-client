import { toStoreService } from '@/modules/stores/data/repository/stores-repository';
import {
  bookLabel,
  OTHER_TYPE_LABEL,
  servicesSummary,
  serviceTypeLabel,
  toServiceRowView,
} from '@/modules/stores/service/service-formatters';
import { formatCents } from '@/shared/utils/money';
import { SERVICE_ID, serviceDto } from '@/test/support/stores';

describe('service-formatters', () => {
  it.each([
    ['BATH', 'Banho'],
    ['GROOMING', 'Tosa'],
    ['BATH_AND_GROOMING', 'Banho e tosa'],
    ['HYGIENIC_GROOMING', 'Tosa higiênica'],
    ['HYDRATION', 'Hidratação'],
    ['NAIL_TRIMMING', 'Corte de unhas'],
    ['EAR_CLEANING', 'Limpeza de ouvidos'],
    ['TEETH_BRUSHING', 'Escovação de dentes'],
    ['OTHER', 'Outro'],
    ['MASSAGE', 'Outro'],
    ['toString', 'Outro'],
  ])('serviceTypeLabel(%s) → %s', (code, label) => {
    expect(serviceTypeLabel(code)).toBe(label);
  });

  it('linha do serviço: tipo · duração, preço, portes e o caminho do agendamento', () => {
    expect(toServiceRowView(toStoreService(serviceDto), '/agendar')).toEqual({
      id: SERVICE_ID,
      name: 'Banho',
      imageUrl: null,
      metaLabel: 'Banho · 45 min',
      priceLabel: formatCents(5490),
      sizesLabel: 'Todos os portes',
      bookingTo: '/agendar',
    });
  });

  it('tipo desconhecido, 1 h 30 e porte parcial', () => {
    const service = toStoreService({ ...serviceDto, type: 'MASSAGE', duration_minutes: 90, accepted_sizes: ['MID', 'SMALL'] });
    const view = toServiceRowView(service, '/x');

    expect(view.metaLabel).toBe(`${OTHER_TYPE_LABEL} · 1 h 30 min`);
    expect(view.sizesLabel).toBe('Porte: pequeno e médio');
  });

  it('só portes desconhecidos: sem linha de porte', () => {
    expect(toServiceRowView(toStoreService({ ...serviceDto, accepted_sizes: ['HUGE'] }), '/x').sizesLabel).toBeNull();
  });

  it('nome acessível do Agendar começa pelo texto visível', () => {
    expect(bookLabel('Banho e tosa')).toBe('Agendar Banho e tosa');
  });

  it('resumo: singular e plural', () => {
    expect(servicesSummary(1)).toBe('1 serviço');
    expect(servicesSummary(21)).toBe('21 serviços');
  });
});
