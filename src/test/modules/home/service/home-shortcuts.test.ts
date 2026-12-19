import { HOME_SHORTCUTS } from '@/modules/home/service/home-shortcuts';

describe('HOME_SHORTCUTS', () => {
  it('ordem, textos, caminhos e o motivo do convite do visitante (Explorar e sempre um link comum)', () => {
    expect(HOME_SHORTCUTS).toEqual([
      { id: 'pets', label: 'Meus pets', description: 'Veja e edite seus pets', to: '/pets', guestReason: 'pets' },
      {
        id: 'petNew',
        label: 'Cadastrar pet',
        description: 'Adicione um novo pet',
        to: '/pets/novo',
        guestReason: 'petForm',
      },
      { id: 'agenda', label: 'Agenda', description: 'Seus agendamentos', to: '/agenda', guestReason: 'agenda' },
      { id: 'explore', label: 'Explorar', description: 'Lojas e serviços', to: '/explorar', guestReason: null },
    ]);
  });
});
