import { readFileSync } from 'node:fs';

import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import type { PetList } from '@/modules/pets/data/models/pet';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import { toPet, toPetList } from '@/modules/pets/data/repository/pets-repository';
import { petsKeys } from '@/modules/pets/data/queries/pets-keys';
import { PetDetailPage } from '@/modules/pets/presentation/pages/PetDetailPage/PetDetailPage';
import { LocationProbe } from '@/test/support/location-probe';
import { createTestClient } from '@/test/support/query-client';
import { PET_ID, petDto, petHasAppointmentsError, petNotFoundError } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/pets/data/datasource/pets-datasource');

function renderDetail(client = createTestClient()) {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/pets" element={<p>Lista</p>} />
        <Route path="/pets/:petId" element={<PetDetailPage />} />
      </Routes>
      <LocationProbe />
    </>,
    { route: `/pets/${PET_ID}`, client },
  );
  return client;
}

const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;
const deleteButton = () => screen.getByRole('button', { name: 'Excluir pet' });

async function openDialog() {
  await userEvent.click(deleteButton());
  return screen.getByRole('dialog', { name: 'Excluir Thor?' });
}

describe('PetDetailPage', () => {
  beforeEach(() => {
    vi.mocked(petsDatasource.get).mockResolvedValue({ ...petDto, special_care: null, is_neutered: false });
  });

  it('mostra o nome no h1, os dados e as acoes', async () => {
    renderDetail();

    expect(await screen.findByRole('heading', { level: 1, name: 'Thor' })).toBeInTheDocument();
    const rows = Object.fromEntries(
      screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent]),
    );
    expect(rows).toEqual({
      Porte: 'Grande',
      Sexo: 'Macho',
      Castrado: 'Não',
      Raça: 'Golden Retriever',
      Vacinado: 'Sim',
      'Alergias ou cuidados especiais': 'Nenhum informado',
    });
    expect(screen.getByRole('link', { name: 'Editar' })).toHaveAttribute('href', `/pets/${PET_ID}/editar`);
    expect(deleteButton()).toBeInTheDocument();
  });

  it('vindo de uma lista fresca: sem GET e sem carregando', async () => {
    const client = createTestClient();
    client.setQueryDefaults(petsKeys.all, { staleTime: Infinity });
    client.setQueryData<PetList>(petsKeys.list(), toPetList([petDto]));

    renderDetail(client);

    expect(screen.getByRole('heading', { level: 1, name: 'Thor' })).toBeInTheDocument();
    expect(screen.queryByText('Carregando pet')).not.toBeInTheDocument();
    await act(async () => {});
    expect(petsDatasource.get).not.toHaveBeenCalled();
  });

  it('pet que nao existe: "Pet nao encontrado." com volta para a lista', async () => {
    vi.mocked(petsDatasource.get).mockRejectedValue(petNotFoundError());

    renderDetail();

    expect(await screen.findByRole('heading', { level: 2, name: 'Pet não encontrado.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para a lista' })).toHaveAttribute('href', '/pets');
    expect(screen.queryByRole('button', { name: 'Excluir pet' })).not.toBeInTheDocument();
  });

  describe('excluir', () => {
    it('dialogo com titulo, descricao e Cancelar focado; Esc cancela e o foco volta', async () => {
      renderDetail();
      await screen.findByRole('heading', { level: 1, name: 'Thor' });

      const dialog = await openDialog();

      expect(dialog).toHaveAccessibleDescription('Esta ação não pode ser desfeita.');
      expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
      fireEvent(dialog, new Event('cancel', { cancelable: true }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(deleteButton()).toHaveFocus();
      expect(petsDatasource.remove).not.toHaveBeenCalled();
    });

    it.each([
      ['204', () => Promise.resolve(undefined), 'Pet excluído.'],
      ['404 (ja excluido)', () => Promise.reject(petNotFoundError()), 'Pet não encontrado.'],
    ])('%s volta para a lista (replace) com o aviso', async (_label, reply, notice) => {
      vi.mocked(petsDatasource.remove).mockImplementation(reply);
      renderDetail();
      await screen.findByRole('heading', { level: 1, name: 'Thor' });

      const dialog = await openDialog();
      await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));

      expect(await screen.findByText('Lista')).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent('/pets');
      expect(locationState()).toEqual({ notice });
      expect(petsDatasource.remove).toHaveBeenCalledWith(PET_ID);
    });

    it('409 PET_HAS_APPOINTMENTS: dialogo fecha, mensagem da API e foco em "Excluir pet"', async () => {
      vi.mocked(petsDatasource.remove).mockRejectedValue(petHasAppointmentsError());
      const client = renderDetail();
      await screen.findByRole('heading', { level: 1, name: 'Thor' });

      const dialog = await openDialog();
      await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Este pet tem agendamentos e não pode ser excluído.');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(deleteButton()).toHaveFocus();
      expect(screen.getByRole('heading', { level: 1, name: 'Thor' })).toBeInTheDocument();
      expect(client.getQueryData(petsKeys.detail(PET_ID))).toEqual(
        toPet({ ...petDto, special_care: null, is_neutered: false }),
      );
    });

    it('clique duplo no confirmar: um DELETE', async () => {
      let release!: () => void;
      vi.mocked(petsDatasource.remove).mockReturnValue(
        new Promise((resolve) => {
          release = () => resolve(undefined);
        }),
      );
      renderDetail();
      await screen.findByRole('heading', { level: 1, name: 'Thor' });
      const dialog = await openDialog();
      const confirm = within(dialog).getByRole('button', { name: 'Excluir' });

      act(() => {
        confirm.click();
        confirm.click();
      });
      await act(async () => release());

      expect(petsDatasource.remove).toHaveBeenCalledTimes(1);
    });
  });
});

describe('PetDetailPage.module.css (celular primeiro)', () => {
  const css = readFileSync('src/modules/pets/presentation/pages/PetDetailPage/PetDetailPage.module.css', 'utf8');
  const base = css.split('@media')[0];
  const md = /@media \(min-width: 768px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';

  const rule = (block: string, selector: string) =>
    new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')} \\{([^}]*)\\}`).exec(block)?.[1] ?? '';

  it('celular (320–767): avatar em cima dos dados, dados em linhas inteiras sem partir palavras', () => {
    expect(rule(base, '.profile')).toMatch(/flex-direction: column;/);
    expect(rule(base, '.stats')).toMatch(/flex-wrap: wrap;/);
    expect(rule(base, '.stats')).toMatch(/width: 100%;/);
    // Sem trilha estreita fixa nem quebra dentro da palavra
    expect(rule(base, '.stats')).not.toMatch(/grid-template-columns/);
    expect(rule(base, '.stat')).toMatch(/flex: 1 1 auto;/);
    expect(rule(base, '.stat')).not.toMatch(/min-width: 0/);
    expect(rule(base, '.statValue')).not.toMatch(/overflow-wrap|word-break/);
    expect(css).not.toMatch(/word-break:\s*break-all|overflow-wrap:\s*anywhere/);
    expect(rule(base, '.actions')).toMatch(/flex-direction: column;/);
  });

  it('768: avatar e dados lado a lado, os tres dados numa linha, acoes na linha', () => {
    expect(rule(md, '  .profile')).toMatch(/flex-direction: row;/);
    expect(rule(md, '  .stats')).toMatch(/flex-wrap: nowrap;/);
    expect(rule(md, '  .actions')).toMatch(/flex-direction: row;/);
  });
});
