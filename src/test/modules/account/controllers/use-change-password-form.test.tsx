import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { tokenStorage } from '@/data/datasource/token-storage';
import { useChangePasswordForm } from '@/modules/account/controllers/use-change-password-form';
import { passwordDatasource } from '@/modules/account/data/datasource/password-datasource';
import { ChangePasswordForm } from '@/modules/account/presentation/components/ChangePasswordForm/ChangePasswordForm';
import { useSessionStore } from '@/store/use-session-store';
import { serviceUnavailableError, tooManyRequestsError, validationError } from '@/test/support/account';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { createTestClient } from '@/test/support/query-client';
import { resetSession, tokenResponseDto } from '@/test/support/session';

vi.mock('@/modules/account/data/datasource/password-datasource');

const CURRENT = 'senha-atual';
const NEW = 'senha-nova-123';
const NEW_TOKENS = { ...tokenResponseDto, access_token: 'access-2', refresh_token: 'refresh-2' };

function Harness({ onChanged }: { onChanged: () => void }) {
  const form = useChangePasswordForm({ onChanged });
  return (
    <>
      <h1 id="page-title">Alterar senha</h1>
      <ChangePasswordForm {...form} email="cliente@petapp.local" cancelTo="/conta" />
    </>
  );
}

function renderForm(onChanged = vi.fn()): QueryClient {
  const client = createTestClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Harness onChanged={onChanged} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

async function fill(confirmation = NEW) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Senha atual'), CURRENT);
  await user.type(screen.getByLabelText('Nova senha'), NEW);
  await user.type(screen.getByLabelText('Confirmar nova senha'), confirmation);
  await user.click(screen.getByRole('button', { name: 'Alterar senha' }));
}

describe('useChangePasswordForm', () => {
  beforeEach(async () => {
    await resetSession();
    useSessionStore.getState().setSession('access-1');
    await tokenStorage.saveRefreshToken('refresh-1');
  });

  it('campos de senha com autocomplete certo e o e-mail num "username" escondido', () => {
    const { container } = render(
      <MemoryRouter>
        <QueryClientProvider client={createTestClient()}>
          <Harness onChanged={vi.fn()} />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Senha atual')).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByLabelText('Nova senha')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAttribute('autocomplete', 'new-password');
    const username = container.querySelector('input[autocomplete="username"]');
    expect(username).toHaveValue('cliente@petapp.local');
    expect(username).not.toBeVisible();
  });

  it('sucesso: sessao nova com os tokens devolvidos (sem sair), onChanged e nada de senha no cache', async () => {
    vi.mocked(passwordDatasource.change).mockResolvedValue(NEW_TOKENS);
    const statuses: string[] = [];
    const unsubscribe = useSessionStore.subscribe((state) => statuses.push(state.status));
    const onChanged = vi.fn();
    const client = renderForm(onChanged);

    await fill();

    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    unsubscribe();
    expect(passwordDatasource.change).toHaveBeenCalledWith({
      current_password: CURRENT,
      new_password: NEW,
      new_password_confirmation: NEW,
    });
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-2' });
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-2');
    expect(statuses).not.toContain('unauthenticated');
    await expectNoSecretsInMutationCache(client);
  });

  it('confirmacao diferente: nenhuma requisicao, mensagem no campo e foco nele', async () => {
    renderForm();

    await fill('outra-senha');

    await waitFor(() => expect(screen.getByLabelText('Confirmar nova senha')).toHaveFocus());
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAccessibleDescription('As senhas não conferem.');
    expect(passwordDatasource.change).not.toHaveBeenCalled();
  });

  it('senha atual incorreta (422): mensagem e foco no campo; sessao intacta e cache sem senha', async () => {
    vi.mocked(passwordDatasource.change).mockRejectedValue(
      validationError([{ field: 'current_password', message: 'Senha atual incorreta.' }]),
    );
    const onChanged = vi.fn();
    const client = renderForm(onChanged);

    await fill();

    await waitFor(() => expect(screen.getByLabelText('Senha atual')).toHaveFocus());
    expect(screen.getByLabelText('Senha atual')).toHaveAccessibleDescription('Senha atual incorreta.');
    expect(onChanged).not.toHaveBeenCalled();
    expect(useSessionStore.getState().accessToken).toBe('access-1');
    await expectNoSecretsInMutationCache(client);
  });

  it.each([
    ['429 (5 erros em 15 min)', tooManyRequestsError(), 'Muitas tentativas. Tente novamente em 15 min.'],
    ['503', serviceUnavailableError(), 'Serviço indisponível no momento. Tente novamente em 1 s.'],
  ])('%s: alerta com a espera e o formulario continua usavel', async (_label, failure, message) => {
    vi.mocked(passwordDatasource.change).mockRejectedValueOnce(failure).mockResolvedValueOnce(NEW_TOKENS);
    const onChanged = vi.fn();
    const client = renderForm(onChanged);

    await fill();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    await expectNoSecretsInMutationCache(client);
    await userEvent.click(screen.getByRole('button', { name: 'Alterar senha' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
