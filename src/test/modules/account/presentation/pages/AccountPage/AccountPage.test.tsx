import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { meKeys } from '@/data/queries/me-keys';
import { meRepository, toUser } from '@/data/repository/me-repository';
import { sessionRepository } from '@/data/repository/session-repository';
import { AccountLayout } from '@/modules/account/presentation/pages/AccountLayout/AccountLayout';
import { AccountPage } from '@/modules/account/presentation/pages/AccountPage/AccountPage';
import { MAIN_CONTENT_ID } from '@/navigation/main-content';
import { NOTICE_DELAY_MS } from '@/navigation/use-route-notice';
import { defaultAddress } from '@/test/support/account';
import { LocationProbe } from '@/test/support/location-probe';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerMeDto, customerUser, seedMe, unverifiedUser } from '@/test/support/session';

function renderAccount(route: string | { pathname: string; state?: unknown } = '/conta', client = createTestClient()) {
  renderWithProviders(
    <main id={MAIN_CONTENT_ID} tabIndex={-1}>
      <Routes>
        <Route path="/conta" element={<AccountLayout />}>
          <Route index element={<AccountPage />} />
          <Route path="/conta/perfil" element={<h1>Editar perfil</h1>} />
          <Route path="/conta/email" element={<h1>Alterar e-mail</h1>} />
          <Route path="/conta/email/codigo" element={<h1>Confirme o novo e-mail</h1>} />
          <Route path="/conta/enderecos/novo" element={<h1>Novo endereço</h1>} />
        </Route>
        <Route path="/confirmar-email" element={<h1>Confirmar e-mail</h1>} />
      </Routes>
      <LocationProbe />
    </main>,
    { route, client },
  );
  return client;
}

const accountMenu = () => screen.getByRole('navigation', { name: 'Conta' });
// Valor (<dd>) do dado com o rótulo (<dt>) informado
function detail(label: string): string | null {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent ?? null;
}

describe('AccountPage', () => {
  it('mostra o /me: nome, e-mail verificado, celular, nascimento, endereco padrao e pets', async () => {
    renderAccount();

    expect(await screen.findByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Ana Souza' })).toBeInTheDocument();
    expect(screen.getByText('cliente@petapp.local')).toBeInTheDocument();
    expect(screen.getByText('E-mail verificado')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Verificar agora' })).not.toBeInTheDocument();
    expect(detail('Celular')).toBe('(11) 98765-4321');
    expect(detail('Data de nascimento')).toBe('Não informada');
    expect(detail('Endereço padrão')).toBe('Nenhum endereço');
    expect(detail('Pets')).toBe('Nenhum pet');
  });

  it('dados preenchidos: data dd/mm/aaaa, endereco numa linha e contagem de pets', async () => {
    const client = createTestClient();
    seedMe(client, { ...customerUser, birthDate: '1990-05-20', address: defaultAddress, petIds: ['a'] });

    renderAccount('/conta', client);

    await screen.findByRole('heading', { level: 2, name: 'Ana Souza' });
    expect(detail('Data de nascimento')).toBe('20/05/1990');
    expect(detail('Endereço padrão')).toBe('Avenida Paulista, 1000 - Apto 12 · Bela Vista, São Paulo/SP · CEP 01310-100');
    expect(detail('Pets')).toBe('1 pet');
  });

  it('e-mail nao verificado: selo e "Verificar agora" para /confirmar-email sem estado (nao reenvia o codigo)', async () => {
    const client = createTestClient();
    seedMe(client, unverifiedUser);
    renderAccount('/conta', client);

    expect(await screen.findByText('E-mail não verificado')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Verificar agora' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
    expect(screen.getByTestId('location-state')).toHaveTextContent('null');
  });

  it('acoes do celular: Editar perfil, Enderecos, Alterar e-mail e Alterar senha (links, nessa ordem) e Sair', async () => {
    renderAccount();
    await screen.findByRole('heading', { level: 2, name: 'Ana Souza' });
    const main = screen.getByRole('region', { name: 'Conta' });

    expect(within(main).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Editar perfil',
      'Endereços',
      'Alterar e-mail',
      'Alterar senha',
    ]);
    expect(within(main).getByRole('link', { name: 'Editar perfil' })).toHaveAttribute('href', '/conta/perfil');
    expect(within(main).getByRole('link', { name: 'Endereços' })).toHaveAttribute('href', '/conta/enderecos');
    expect(within(main).getByRole('link', { name: 'Alterar e-mail' })).toHaveAttribute('href', '/conta/email');
    expect(within(main).getByRole('link', { name: 'Alterar senha' })).toHaveAttribute('href', '/conta/senha');
    expect(within(main).getByRole('button', { name: 'Sair' })).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('aviso da navegacao ("Perfil atualizado.") em role="status", uma vez', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderAccount({ pathname: '/conta', state: { notice: 'Perfil atualizado.' } });
    await act(() => vi.advanceTimersByTimeAsync(NOTICE_DELAY_MS));

    await waitFor(() =>
      expect(screen.getAllByRole('status').some((element) => element.textContent === 'Perfil atualizado.')).toBe(true),
    );
    expect(screen.getByTestId('location-state')).toHaveTextContent('null');
    vi.useRealTimers();
  });

  it('sem /me ainda: carregando; erro: ErrorState e "Tentar novamente"', async () => {
    const client = createTestClient();
    client.removeQueries({ queryKey: meKeys.all });
    const get = vi
      .spyOn(meRepository, 'get')
      .mockRejectedValueOnce(new Error('falha'))
      .mockResolvedValue(toUser(customerMeDto));

    renderAccount('/conta', client);

    expect(await screen.findByText('Carregando sua conta')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Ana Souza' })).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
    get.mockRestore();
  });
});

describe('AccountLayout', () => {
  it('menu "Conta" com os itens e aria-current na pagina aberta; cartao com nome e "Cliente desde"', async () => {
    renderAccount();
    await screen.findByRole('heading', { level: 1, name: 'Conta' });

    const menu = accountMenu();
    expect(within(menu).getByRole('link', { name: 'Resumo' })).toHaveAttribute('aria-current', 'page');
    expect(within(menu).getByRole('link', { name: 'Editar perfil' })).not.toHaveAttribute('aria-current');
    expect(within(menu).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Resumo',
      'Editar perfil',
      'Endereços',
      'Alterar e-mail',
      'Alterar senha',
    ]);
    expect(within(menu).getByRole('link', { name: 'Endereços' })).toHaveAttribute('href', '/conta/enderecos');
    expect(within(menu).getByRole('link', { name: 'Alterar e-mail' })).toHaveAttribute('href', '/conta/email');
    expect(within(menu).getByRole('link', { name: 'Alterar senha' })).toHaveAttribute('href', '/conta/senha');
    expect(within(menu).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    // created_at 2026-01-01T00:00Z = 31/12/2025 em São Paulo
    expect(screen.getByText('Cliente desde dezembro de 2025')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Voltar para Conta' })).not.toBeInTheDocument();
  });

  it('sub-pagina: "Voltar para Conta" e o item certo marcado (Enderecos tambem nas sub-rotas)', async () => {
    renderAccount('/conta/enderecos/novo');

    expect(await screen.findByRole('link', { name: 'Voltar para Conta' })).toHaveAttribute('href', '/conta');
    expect(within(accountMenu()).getByRole('link', { name: 'Resumo' })).not.toHaveAttribute('aria-current');
  });

  it.each(['/conta/email', '/conta/email/codigo'])('%s: "Alterar e-mail" marcado no menu e "Voltar para Conta"', async (route) => {
    renderAccount(route);

    expect(await screen.findByRole('link', { name: 'Voltar para Conta' })).toHaveAttribute('href', '/conta');
    expect(within(accountMenu()).getByRole('link', { name: 'Alterar e-mail' })).toHaveAttribute('aria-current', 'page');
    expect(within(accountMenu()).getByRole('link', { name: 'Resumo' })).not.toHaveAttribute('aria-current');
    expect(within(accountMenu()).getByRole('link', { name: 'Alterar senha' })).not.toHaveAttribute('aria-current');
  });

  it('Sair pelo menu: mesma confirmacao do cabecalho; cancelar devolve o foco ao botao', async () => {
    renderAccount('/conta/perfil');
    const signOut = within(accountMenu()).getByRole('button', { name: 'Sair' });

    await userEvent.click(signOut);
    const dialog = await screen.findByRole('dialog', { name: 'Sair da sua conta?' });
    expect(dialog).toHaveAccessibleDescription(
      'Você sairá em todas as abas abertas e precisará entrar de novo com seu e-mail e senha.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(signOut).toHaveFocus());
  });

  it('Sair pela lista do celular: confirmar encerra a sessao', async () => {
    const signOut = vi.spyOn(sessionRepository, 'signOut').mockResolvedValue(undefined);
    renderAccount();
    await screen.findByRole('heading', { level: 2, name: 'Ana Souza' });

    await userEvent.click(within(screen.getByRole('region', { name: 'Conta' })).getByRole('button', { name: 'Sair' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(signOut).toHaveBeenCalledWith(null));
    signOut.mockRestore();
  });
});
