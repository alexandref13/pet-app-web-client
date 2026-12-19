import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { addressesDatasource } from '@/modules/account/data/datasource/addresses-datasource';
import { addressesKeys } from '@/modules/account/data/queries/addresses-keys';
import { toUserAddressList } from '@/modules/account/data/repository/addresses-repository';
import { AddressFormPage } from '@/modules/account/presentation/pages/AddressFormPage/AddressFormPage';
import {
  ADDRESS_ID,
  OTHER_ADDRESS_ID,
  addressLimitError,
  addressNotFoundError,
  defaultAddressDto,
  otherAddressDto,
  validationError,
} from '@/test/support/account';
import { LocationProbe } from '@/test/support/location-probe';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/account/data/datasource/addresses-datasource');

const UNKNOWN_ID = '0f9e8d7c-6b5a-4f3e-8d2c-1b0a9f8e7d6c';

function renderPage(route: string, client = createTestClient()) {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/conta/enderecos/novo" element={<AddressFormPage />} />
        <Route path="/conta/enderecos/:addressId" element={<AddressFormPage />} />
        <Route path="/conta/enderecos" element={<h1>Lista</h1>} />
      </Routes>
      <LocationProbe />
    </>,
    { route, client },
  );
}

async function fillRequired() {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('CEP'), '01310100');
  await user.type(screen.getByLabelText('Rua'), ' Avenida Paulista ');
  await user.type(screen.getByLabelText('Número'), '1000');
  await user.type(screen.getByLabelText('Bairro'), 'Bela Vista');
  await user.type(screen.getByLabelText('Cidade'), 'São Paulo');
  await user.selectOptions(screen.getByLabelText('Estado'), 'SP');
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
const location = () => ({
  pathname: screen.getByTestId('pathname').textContent,
  state: JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown,
});

describe('AddressFormPage — cadastro', () => {
  it('campos na ordem do contrato; sem endereco ainda, sem a opcao de padrao (o primeiro ja e)', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([]);

    renderPage('/conta/enderecos/novo');

    expect(await screen.findByLabelText('Apelido (opcional)')).toHaveAccessibleDescription('Ex.: Casa, Trabalho.');
    const labels = screen
      .getAllByRole('textbox')
      .map((input) => (input as HTMLInputElement).labels?.[0]?.textContent);
    expect(labels).toEqual([
      'Apelido (opcional)',
      'CEP',
      'Rua',
      'Número',
      'Complemento (opcional)',
      'Bairro',
      'Cidade',
    ]);
    expect(screen.getByLabelText('CEP')).toHaveAttribute('placeholder', '00000-000');
    expect(within(screen.getByLabelText('Estado')).getAllByRole('option')).toHaveLength(28);
    expect(screen.queryByLabelText('Usar como endereço padrão')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Novo endereço' })).toBeInTheDocument();
  });

  it('invalido: nenhuma requisicao, erros ligados aos campos e foco no primeiro', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([]);
    renderPage('/conta/enderecos/novo');
    await screen.findByLabelText('CEP');

    await userEvent.type(screen.getByLabelText('CEP'), '0131');
    await save();

    await waitFor(() => expect(screen.getByLabelText('CEP')).toHaveFocus());
    expect(screen.getByLabelText('CEP')).toHaveAccessibleDescription('Informe o CEP com 8 dígitos.');
    expect(screen.getByLabelText('Rua')).toHaveAccessibleDescription('Informe a rua.');
    expect(screen.getByLabelText('Estado')).toHaveAccessibleDescription('Informe o estado (UF).');
    expect(addressesDatasource.create).not.toHaveBeenCalled();
  });

  it('com enderecos: "Usar como endereco padrao" vai no POST; sucesso volta para a lista com o aviso', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto]);
    vi.mocked(addressesDatasource.create).mockResolvedValue({ ...otherAddressDto, is_default: true });
    renderPage('/conta/enderecos/novo');
    await fillRequired();

    await userEvent.click(await screen.findByLabelText('Usar como endereço padrão'));
    await save();

    await waitFor(() => expect(location()).toEqual({ pathname: '/conta/enderecos', state: { notice: 'Endereço cadastrado.' } }));
    expect(addressesDatasource.create).toHaveBeenCalledWith({
      label: null,
      zip_code: '01310100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: null,
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      is_default: true,
    });
  });

  it('409 ADDRESS_LIMIT_REACHED: alerta com a mensagem do servidor', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto]);
    vi.mocked(addressesDatasource.create).mockRejectedValue(addressLimitError());
    renderPage('/conta/enderecos/novo');
    await fillRequired();

    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent('Você pode cadastrar até 10 endereços.');
    expect(location().pathname).toBe('/conta/enderecos/novo');
  });

  it('422 do servidor: mensagem no campo (zip_code → CEP) e foco nele', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([]);
    vi.mocked(addressesDatasource.create).mockRejectedValue(
      validationError([{ field: 'zip_code', message: 'Informe o CEP com 8 dígitos.' }]),
    );
    renderPage('/conta/enderecos/novo');
    await fillRequired();

    await save();

    await waitFor(() => expect(screen.getByLabelText('CEP')).toHaveFocus());
    expect(screen.getByLabelText('CEP')).toHaveAccessibleDescription('Informe o CEP com 8 dígitos.');
  });
});

describe('AddressFormPage — edicao', () => {
  it('pre-preenche pela lista (sem GET por id), sem a opcao de padrao; PUT sem is_default', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);
    vi.mocked(addressesDatasource.update).mockResolvedValue(defaultAddressDto);
    renderPage(`/conta/enderecos/${ADDRESS_ID}`);

    expect(await screen.findByLabelText('Apelido (opcional)')).toHaveValue('Casa');
    expect(screen.getByLabelText('CEP')).toHaveValue('01310-100');
    expect(screen.getByLabelText('Complemento (opcional)')).toHaveValue('Apto 12');
    expect(screen.getByLabelText('Estado')).toHaveValue('SP');
    expect(screen.queryByLabelText('Usar como endereço padrão')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Editar endereço' })).toBeInTheDocument();

    await save();

    await waitFor(() =>
      expect(location()).toEqual({ pathname: '/conta/enderecos', state: { notice: 'Endereço atualizado.' } }),
    );
    const [id, body] = vi.mocked(addressesDatasource.update).mock.calls[0];
    expect(id).toBe(ADDRESS_ID);
    expect(Object.hasOwn(body, 'is_default')).toBe(false);
  });

  it('id fora da lista buscada: volta para a lista com "Endereco nao encontrado." e a lista fica para recarregar', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto]);
    const client = createTestClient();

    renderPage(`/conta/enderecos/${UNKNOWN_ID}`, client);

    await waitFor(() =>
      expect(location()).toEqual({ pathname: '/conta/enderecos', state: { notice: 'Endereço não encontrado.' } }),
    );
    expect(client.getQueryState(addressesKeys.list())?.isInvalidated).toBe(true);
  });

  it('cache fresco sem o id (criado em outra aba): busca a lista uma vez e pre-preenche', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);
    const client = createTestClient();
    client.setQueryData(addressesKeys.list(), toUserAddressList([defaultAddressDto]));

    renderPage(`/conta/enderecos/${OTHER_ADDRESS_ID}`, client);

    expect(await screen.findByLabelText('Rua')).toHaveValue('Rua da Assembleia');
    expect(addressesDatasource.list).toHaveBeenCalledTimes(1);
    expect(location().pathname).toBe(`/conta/enderecos/${OTHER_ADDRESS_ID}`);
  });

  it('cache fresco sem o id e o servidor tambem sem: busca uma vez, aviso e lista invalidada', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto]);
    const client = createTestClient();
    client.setQueryData(addressesKeys.list(), toUserAddressList([defaultAddressDto]));

    renderPage(`/conta/enderecos/${OTHER_ADDRESS_ID}`, client);

    await waitFor(() =>
      expect(location()).toEqual({ pathname: '/conta/enderecos', state: { notice: 'Endereço não encontrado.' } }),
    );
    expect(addressesDatasource.list).toHaveBeenCalledTimes(1);
    expect(client.getQueryState(addressesKeys.list())?.isInvalidated).toBe(true);
  });

  it('cache fresco sem o id e a nova busca falha: erro com "Tentar novamente", sem buscar em laco', async () => {
    vi.mocked(addressesDatasource.list)
      .mockRejectedValueOnce(validationError([]))
      .mockResolvedValue([defaultAddressDto, otherAddressDto]);
    const client = createTestClient();
    client.setQueryData(addressesKeys.list(), toUserAddressList([defaultAddressDto]));

    renderPage(`/conta/enderecos/${OTHER_ADDRESS_ID}`, client);

    const retry = await screen.findByRole('button', { name: 'Tentar novamente' });
    expect(addressesDatasource.list).toHaveBeenCalledTimes(1);
    await userEvent.click(retry);
    expect(await screen.findByLabelText('Rua')).toHaveValue('Rua da Assembleia');
  });

  it('lista do cache sem o id e uma busca em andamento: espera a resposta antes de dizer "nao encontrado"', async () => {
    let resolve!: (dtos: typeof defaultAddressDto[]) => void;
    vi.mocked(addressesDatasource.list).mockImplementation(() => new Promise((done) => (resolve = done)));
    const client = createTestClient();
    client.setQueryData(addressesKeys.list(), toUserAddressList([defaultAddressDto]), { updatedAt: 0 });
    renderPage(`/conta/enderecos/${OTHER_ADDRESS_ID}`, client);

    expect(await screen.findByText('Carregando endereço')).toBeInTheDocument();
    expect(location().pathname).toBe(`/conta/enderecos/${OTHER_ADDRESS_ID}`);
    await act(async () => resolve([defaultAddressDto, otherAddressDto]));

    expect(await screen.findByLabelText('Rua')).toHaveValue('Rua da Assembleia');
    expect(location().pathname).toBe(`/conta/enderecos/${OTHER_ADDRESS_ID}`);
  });

  it('ADDRESS_NOT_FOUND ao salvar: volta para a lista com o aviso', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);
    vi.mocked(addressesDatasource.update).mockRejectedValue(addressNotFoundError());
    renderPage(`/conta/enderecos/${OTHER_ADDRESS_ID}`);
    await screen.findByLabelText('Rua');

    await save();

    await waitFor(() =>
      expect(location()).toEqual({ pathname: '/conta/enderecos', state: { notice: 'Endereço não encontrado.' } }),
    );
  });

  it('erro ao carregar a lista: ErrorState com tentar de novo', async () => {
    vi.mocked(addressesDatasource.list)
      .mockRejectedValueOnce(validationError([]))
      .mockResolvedValue([defaultAddressDto]);
    renderPage(`/conta/enderecos/${ADDRESS_ID}`);

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByLabelText('Apelido (opcional)')).toHaveValue('Casa');
  });
});
