import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { petsDatasource } from '@/data/datasource/pets-datasource';
import { PetCreatePage } from '@/modules/pets/presentation/pages/PetCreatePage/PetCreatePage';
import { PET_CREATED_NOTICE } from '@/modules/pets/service/pet-navigation';
import type { RequirementsResume } from '@/navigation/requirements-return';
import { LocationProbe } from '@/test/support/location-probe';
import { petDto } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/datasource/pets-datasource');

const BOOKING_PATH = '/lojas/5e110000-0000-4000-8000-000000000001/agendar?servico=7c1d0000-0000-4000-8000-000000000002';
const resume: RequirementsResume = {
  action: 'booking',
  items: ['pet'],
  others: [],
  reportedAt: 1_766_000_000_000,
  leftAt: 1_766_000_005_000,
  selection: { serviceId: '7c1d0000-0000-4000-8000-000000000002', note: 'Pelo curto' },
};

function renderPage(state: unknown = null) {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/pets/novo" element={<PetCreatePage />} />
        <Route path="/pets" element={<h1>Meus pets</h1>} />
        <Route path="/lojas/:storeId/agendar" element={<h1>Agendar</h1>} />
      </Routes>
      <LocationProbe />
    </>,
    { route: { pathname: '/pets/novo', state } },
  );
}

const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;
const fullPath = () => `${screen.getByTestId('pathname').textContent}${screen.getByTestId('search').textContent}`;

async function fillAndSave() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nome'), 'Thor');
  await user.type(screen.getByLabelText('Raça'), 'Golden Retriever');
  await user.click(screen.getByRole('radio', { name: 'Grande' }));
  await user.click(screen.getByRole('radio', { name: 'Macho' }));
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
}

describe('PetCreatePage', () => {
  beforeEach(() => {
    vi.mocked(petsDatasource.create).mockResolvedValue(petDto);
  });

  it('sem estado: salvar vai a lista com o aviso; Cancelar leva a lista', async () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/pets');

    await fillAndSave();

    expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
    expect(locationState()).toEqual({ notice: PET_CREATED_NOTICE });
  });

  // WC-006: aberta pelo checklist de pendências
  it('vindo do checklist: salvar volta ao agendamento (no lugar do cadastro) com o resume', async () => {
    renderPage({ returnTo: BOOKING_PATH, resume });

    await fillAndSave();

    expect(await screen.findByRole('heading', { level: 1, name: 'Agendar' })).toBeInTheDocument();
    expect(fullPath()).toBe(BOOKING_PATH);
    expect(locationState()).toEqual({ requirementsResume: resume });
    // replace: o Voltar não cai de novo no formulário (sai do histórico de teste: nada antes)
    await userEvent.click(screen.getByRole('button', { name: 'Voltar (teste)' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Agendar' })).toBeInTheDocument();
  });

  it.each([
    ['salvar', fillAndSave],
    ['Cancelar', () => userEvent.click(screen.getByRole('link', { name: 'Cancelar' }))],
  ])('"Cadastrar outro pet" do agendamento (resume null): %s so volta ao passo, sem estado', async (_label, act) => {
    renderPage({ returnTo: `${BOOKING_PATH}&passo=horario`, resume: null });

    await act();

    expect(await screen.findByRole('heading', { level: 1, name: 'Agendar' })).toBeInTheDocument();
    expect(fullPath()).toBe(`${BOOKING_PATH}&passo=horario`);
    expect(locationState()).toBeNull();
  });

  it('vindo do checklist: Cancelar volta ao agendamento com o resume', async () => {
    renderPage({ returnTo: BOOKING_PATH, resume });

    await userEvent.click(screen.getByRole('link', { name: 'Cancelar' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Agendar' })).toBeInTheDocument();
    expect(fullPath()).toBe(BOOKING_PATH);
    expect(locationState()).toEqual({ requirementsResume: resume });
  });

  it.each([
    ['resume adulterado', { returnTo: BOOKING_PATH, resume: { ...resume, selection: { pet: { id: 1 } } } }],
    ['returnTo fora da lista', { returnTo: '/confirmar-email', resume }],
    ['returnTo de outra origem', { returnTo: 'https://evil.example/lojas/1/agendar', resume }],
  ])('%s: comportamento normal (lista com aviso)', async (_label, state) => {
    renderPage(state);
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/pets');

    await fillAndSave();

    expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
    expect(locationState()).toEqual({ notice: PET_CREATED_NOTICE });
  });
});
