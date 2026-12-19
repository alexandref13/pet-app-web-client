import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { meKeys } from '@/data/queries/me-keys';
import { addressesDatasource } from '@/modules/account/data/datasource/addresses-datasource';
import { AddressesPage } from '@/modules/account/presentation/pages/AddressesPage/AddressesPage';
import { NOTICE_DELAY_MS } from '@/navigation/use-route-notice';
import {
  ADDRESS_ID,
  OTHER_ADDRESS_ID,
  addressDtos,
  addressNotFoundError,
  defaultAddressDto,
  otherAddressDto,
  serviceUnavailableError,
} from '@/test/support/account';
import { LocationProbe } from '@/test/support/location-probe';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/account/data/datasource/addresses-datasource');

function renderPage(route: string | { pathname: string; state?: unknown } = '/conta/enderecos') {
  const client = createTestClient();
  renderWithProviders(
    <>
      <Routes>
        <Route path="/conta/enderecos" element={<AddressesPage />} />
      </Routes>
      <LocationProbe />
    </>,
    { route, client },
  );
  return client;
}

const title = () => screen.getByRole('heading', { level: 1, name: 'Endereços' });
const card = (name: string) => screen.getByRole('article', { name });
const liveStatus = () =>
  screen.getAllByRole('status').find((element) => element.tagName === 'P' && !element.closest('[aria-busy]'));

describe('AddressesPage', () => {
  it('lista com o padrao primeiro: selo "Padrao", linhas e acoes; "Tornar padrao" so nos outros', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);

    renderPage();

    const home = await screen.findByRole('article', { name: 'Casa' });
    expect(within(home).getByText('Padrão')).toBeInTheDocument();
    expect(within(home).getByText('Avenida Paulista, 1000 - Apto 12')).toBeInTheDocument();
    expect(within(home).getByText('CEP 01310-100')).toBeInTheDocument();
    expect(within(home).getByRole('link', { name: 'Editar Casa' })).toHaveAttribute(
      'href',
      `/conta/enderecos/${ADDRESS_ID}`,
    );
    expect(within(home).queryByRole('button', { name: /Tornar padrão/ })).not.toBeInTheDocument();
    const other = card('Endereço 2');
    expect(within(other).getByRole('button', { name: 'Tornar padrão: Endereço 2' })).toBeInTheDocument();
    expect(within(other).getByRole('button', { name: 'Excluir Endereço 2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Novo endereço' })).toHaveAttribute('href', '/conta/enderecos/novo');
  });

  it('vazio: EmptyState com "Cadastrar endereco"', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhum endereço cadastrado' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cadastrar endereço' })).toHaveAttribute('href', '/conta/enderecos/novo');
    expect(screen.queryByRole('link', { name: 'Novo endereço' })).not.toBeInTheDocument();
  });

  it('erro ao carregar: ErrorState e "Tentar novamente" busca de novo', async () => {
    vi.mocked(addressesDatasource.list).mockRejectedValueOnce(serviceUnavailableError()).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível no momento.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhum endereço cadastrado' })).toBeInTheDocument();
    expect(addressesDatasource.list).toHaveBeenCalledTimes(2);
  });

  it('com 10 enderecos: sem "Novo endereco" e com a nota do limite', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue(addressDtos(10));

    renderPage();

    expect(await screen.findByText('Você pode cadastrar até 10 endereços.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Novo endereço' })).not.toBeInTheDocument();
  });

  it('com 9 enderecos: "Novo endereco" e sem a nota', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue(addressDtos(9));

    renderPage();

    expect(await screen.findByRole('link', { name: 'Novo endereço' })).toBeInTheDocument();
    expect(screen.queryByText('Você pode cadastrar até 10 endereços.')).not.toBeInTheDocument();
  });

  it('aviso da navegacao aparece uma vez em role="status"', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto]);

    renderPage({ pathname: '/conta/enderecos', state: { notice: 'Endereço cadastrado.' } });
    await act(() => vi.advanceTimersByTimeAsync(NOTICE_DELAY_MS));

    await waitFor(() => expect(liveStatus()).toHaveTextContent('Endereço cadastrado.'));
    expect(screen.getByTestId('location-state')).toHaveTextContent('null');
    vi.useRealTimers();
  });

  it('tornar padrao: botoes do cartao desabilitados enquanto salva, anuncio e foco no h1; lista e /me recarregam', async () => {
    let resolve!: () => void;
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);
    vi.mocked(addressesDatasource.setDefault).mockImplementation(() => new Promise((done) => (resolve = done)));
    const client = renderPage();
    const other = await screen.findByRole('article', { name: 'Endereço 2' });

    await userEvent.click(within(other).getByRole('button', { name: 'Tornar padrão: Endereço 2' }));

    expect(within(other).getByRole('button', { name: 'Tornar padrão: Endereço 2' })).toBeDisabled();
    expect(within(other).getByRole('button', { name: 'Excluir Endereço 2' })).toBeDisabled();
    // Os outros cartões também esperam: uma ação por vez (o diálogo de exclusão não abre no meio)
    expect(within(card('Casa')).getByRole('button', { name: 'Excluir Casa' })).toBeDisabled();
    await act(async () => resolve());
    await waitFor(() => expect(within(card('Casa')).getByRole('button', { name: 'Excluir Casa' })).toBeEnabled());

    await waitFor(() => expect(title()).toHaveFocus());
    expect(liveStatus()).toHaveTextContent('Endereço padrão alterado.');
    expect(addressesDatasource.setDefault).toHaveBeenCalledWith(OTHER_ADDRESS_ID);
    expect(client.getQueryState(meKeys.detail())?.isInvalidated).toBe(true);
    await waitFor(() => expect(addressesDatasource.list).toHaveBeenCalledTimes(2));
  });

  it('excluir: confirmacao com o texto do padrao, anuncio e foco no h1 (o cartao some)', async () => {
    vi.mocked(addressesDatasource.list)
      .mockResolvedValueOnce([defaultAddressDto, otherAddressDto])
      .mockResolvedValue([{ ...otherAddressDto, is_default: true }]);
    vi.mocked(addressesDatasource.remove).mockResolvedValue(undefined);
    renderPage();
    await screen.findByRole('article', { name: 'Casa' });

    await userEvent.click(screen.getByRole('button', { name: 'Excluir Casa' }));
    const dialog = await screen.findByRole('dialog', { name: 'Excluir endereço?' });
    expect(dialog).toHaveAccessibleDescription(
      '"Casa" é o seu endereço padrão. O endereço mais antigo passa a ser o padrão.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));

    await waitFor(() => expect(title()).toHaveFocus());
    expect(liveStatus()).toHaveTextContent('Endereço excluído.');
    expect(addressesDatasource.remove).toHaveBeenCalledWith(ADDRESS_ID);
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Casa' })).not.toBeInTheDocument());
    expect(title()).toHaveFocus();
  });

  it('cancelar a exclusao devolve o foco ao botao e nao chama a API', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);
    renderPage();
    const remove = await screen.findByRole('button', { name: 'Excluir Endereço 2' });

    await userEvent.click(remove);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(remove).toHaveFocus());
    expect(addressesDatasource.remove).not.toHaveBeenCalled();
  });

  it('ADDRESS_NOT_FOUND ao excluir: "Endereco nao encontrado." e a lista recarrega', async () => {
    vi.mocked(addressesDatasource.list)
      .mockResolvedValueOnce([defaultAddressDto, otherAddressDto])
      .mockResolvedValue([defaultAddressDto]);
    vi.mocked(addressesDatasource.remove).mockRejectedValue(addressNotFoundError());
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Endereço 2' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Excluir' }));

    await waitFor(() => expect(liveStatus()).toHaveTextContent('Endereço não encontrado.'));
    expect(title()).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Endereço 2' })).not.toBeInTheDocument());
  });

  it('outro erro ao tornar padrao: alerta com a mensagem e o cartao reabilitado', async () => {
    vi.mocked(addressesDatasource.list).mockResolvedValue([defaultAddressDto, otherAddressDto]);
    vi.mocked(addressesDatasource.setDefault).mockRejectedValue(serviceUnavailableError());
    renderPage();
    const button = await screen.findByRole('button', { name: 'Tornar padrão: Endereço 2' });

    await userEvent.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível no momento. Tente novamente em 1 s.');
    expect(button).toBeEnabled();
  });
});
