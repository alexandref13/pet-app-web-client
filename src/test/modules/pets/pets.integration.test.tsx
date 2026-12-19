import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import type { PetDto } from '@/modules/pets/data/dtos/pet-dto';
import { RootRouter } from '@/navigation/RootRouter';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { imageDto, makeImageFile } from '@/test/support/images';
import { LocationProbe } from '@/test/support/location-probe';
import { OTHER_PET_ID, PET_ID, otherPetDto, petDto, petNotFoundError } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { seedMe } from '@/test/support/session';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));
// Só os datasources são falsos: páginas lazy, controllers, cache (createQueryClient) e rotas reais
vi.mock('@/modules/pets/data/datasource/pets-datasource');
vi.mock('@/data/datasource/images-datasource');

const UPLOADED_ID = 'c1d2e3f4-a5b6-4c7d-8e9f-a0b1c2d3e4f5';

function renderSite(route: string) {
  const client = createQueryClient();
  seedMe(client);
  renderWithProviders(
    <>
      <RootRouter />
      <LocationProbe />
    </>,
    { route, client },
  );
  return client;
}

const main = () => screen.getByRole('main');

describe('Meus pets (integracao com datasources falsos)', () => {
  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
    useSessionStore.getState().setSession('access-1');
  });

  it('lista → ficha (sem GET) → editar → salvar → ficha com "Pet atualizado."', async () => {
    let pets: PetDto[] = [petDto, otherPetDto];
    vi.mocked(petsDatasource.list).mockImplementation(async () => pets);
    vi.mocked(petsDatasource.update).mockImplementation(async (id, body) => {
      const updated = { ...petDto, id, special_care: body.special_care, is_neutered: body.is_neutered };
      pets = pets.map((item) => (item.id === id ? updated : item));
      return updated;
    });
    renderSite('/pets');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Thor, Golden Retriever, porte grande, macho' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Thor' })).toBeInTheDocument();
    expect(petsDatasource.get).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Editar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Editar pet' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('Thor');
    await user.click(within(screen.getByRole('group', { name: 'Castrado' })).getByRole('radio', { name: 'Sim' }));
    await user.type(screen.getByLabelText('Alergias ou cuidados especiais (opcional)'), 'Alergia a frango');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Thor' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(`/pets/${PET_ID}`);
    expect(await within(main()).findByText('Pet atualizado.')).toBeInTheDocument();
    expect(screen.getByText('Alergia a frango')).toBeInTheDocument();
    expect(petsDatasource.get).not.toHaveBeenCalled();
    expect(petsDatasource.list).toHaveBeenCalledTimes(1);
  });

  it('cadastrar com foto → lista com "Pet cadastrado." e o pet novo', async () => {
    let pets: PetDto[] = [otherPetDto];
    vi.mocked(petsDatasource.list).mockImplementation(async () => pets);
    vi.mocked(imagesDatasource.upload).mockResolvedValue({ ...imageDto, id: UPLOADED_ID });
    vi.mocked(petsDatasource.create).mockImplementation(async (body) => {
      const created = { ...petDto, photo_image_id: body.photo_image_id ?? null };
      pets = [created, ...pets];
      return created;
    });
    renderSite('/pets');
    const user = userEvent.setup();

    await screen.findByRole('link', { name: 'Mel, Shih-tzu, porte pequeno, fêmea' });
    // Ação do cabeçalho (o jsdom não aplica o CSS que esconde um dos dois rótulos)
    await user.click(within(main()).getAllByRole('link', { name: /Cadastrar pet$/ })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Cadastrar pet' })).toBeInTheDocument();
    await user.upload(screen.getByLabelText('Arquivo da foto'), makeImageFile());
    await user.type(screen.getByLabelText('Nome'), 'Thor');
    await user.type(screen.getByLabelText('Raça'), 'Golden Retriever');
    await user.click(screen.getByRole('radio', { name: 'Grande' }));
    await user.click(screen.getByRole('radio', { name: 'Macho' }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await within(main()).findByText('Pet cadastrado.')).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/pets$/);
    expect(screen.getByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Thor, Golden Retriever, porte grande, macho' })).toBeInTheDocument();
    expect(vi.mocked(petsDatasource.create).mock.calls[0][0].photo_image_id).toBe(UPLOADED_ID);
  });

  it('editar um pet excluido em outra aba: lista com "Pet nao encontrado."', async () => {
    vi.mocked(petsDatasource.get).mockResolvedValue(otherPetDto);
    vi.mocked(petsDatasource.list).mockResolvedValue([]);
    vi.mocked(petsDatasource.update).mockRejectedValue(petNotFoundError());
    renderSite(`/pets/${OTHER_PET_ID}/editar`);

    await userEvent.click(await screen.findByRole('button', { name: 'Salvar' }));

    expect(await within(main()).findByText('Pet não encontrado.')).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/pets$/);
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Nenhum pet cadastrado' })).toBeInTheDocument());
  });
});
