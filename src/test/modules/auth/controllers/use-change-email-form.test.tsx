import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { readChangeEmailState, useChangeEmailForm } from '@/modules/auth/controllers/use-change-email-form';
import { emailChangeRepository } from '@/modules/auth/data/repository/email-change-repository';
import { ChangeEmailForm } from '@/modules/auth/presentation/components/ChangeEmailForm/ChangeEmailForm';
import { serviceUnavailableError, tooManyRequestsError, validationError } from '@/test/support/account';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { createTestClient } from '@/test/support/query-client';

vi.mock('@/modules/auth/data/repository/email-change-repository');

const PASSWORD = ' senha atual ';
const NOTICE = 'Se o e-mail estiver disponível, enviaremos um código para ele.';

function Harness() {
  const form = useChangeEmailForm();
  return (
    <>
      <h1 id="page-title">Alterar e-mail</h1>
      {form.isLoading ? null : <ChangeEmailForm {...form} />}
    </>
  );
}

function renderForm(state?: unknown): QueryClient {
  const client = createTestClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/conta', { pathname: '/conta/email', state }]} initialIndex={1}>
        <Routes>
          <Route path="/conta" element={<h1>Conta</h1>} />
          <Route path="/conta/email" element={<Harness />} />
          <Route path="/conta/email/codigo" element={<h1>Confirme o novo e-mail</h1>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

const newEmailInput = () => screen.getByLabelText('Novo e-mail');
const passwordInput = () => screen.getByLabelText('Senha atual');
const sendButton = () => screen.getByRole('button', { name: 'Enviar código' });

async function fillAndSend(email = '  nova@petapp.local  ', password = PASSWORD) {
  const user = userEvent.setup();
  if (email) await user.type(newEmailInput(), email);
  if (password) await user.type(passwordInput(), password);
  await user.click(sendButton());
  return user;
}

describe('readChangeEmailState', () => {
  it('le so textos nao vazios e ignora o resto', () => {
    expect(readChangeEmailState(null)).toEqual({});
    expect(readChangeEmailState('x')).toEqual({});
    expect(readChangeEmailState({ newEmail: 'a@b.co', notice: '', errorMessage: 1, password: 'x' })).toEqual({
      newEmail: 'a@b.co',
      notice: undefined,
      errorMessage: undefined,
    });
  });
});

describe('useChangeEmailForm', () => {
  it('mostra o e-mail atual do /me; campos com tipo, autocomplete, limite e a dica ligada ao novo e-mail', () => {
    renderForm();

    expect(screen.getByText('cliente@petapp.local')).toBeInTheDocument();
    expect(newEmailInput()).toHaveAttribute('type', 'email');
    expect(newEmailInput()).toHaveAttribute('autocomplete', 'email');
    expect(newEmailInput()).toHaveAttribute('maxlength', '255');
    expect(newEmailInput()).toHaveAccessibleDescription(
      'Enviaremos um código para o novo e-mail. O atual continua valendo até você confirmar.',
    );
    expect(passwordInput()).toHaveAttribute('type', 'password');
    expect(passwordInput()).toHaveAttribute('autocomplete', 'current-password');
    // Sem estado: o foco não é tomado ao abrir pelo menu
    expect(newEmailInput()).not.toHaveFocus();
  });

  it('em branco: nenhuma requisicao, erros ligados aos campos e foco no primeiro', async () => {
    renderForm();
    await userEvent.click(sendButton());

    expect(await screen.findByText('Informe o e-mail.')).toBeInTheDocument();
    expect(newEmailInput()).toHaveFocus();
    expect(newEmailInput()).toHaveAttribute('aria-invalid', 'true');
    expect(newEmailInput()).toHaveAccessibleDescription(expect.stringContaining('Informe o e-mail.'));
    expect(passwordInput()).toHaveAccessibleDescription('Informe a senha atual.');
    expect(emailChangeRepository.request).not.toHaveBeenCalled();
  });

  it.each([
    ['  CLIENTE@petapp.local ', 'Informe um e-mail diferente do atual.'],
    ['abc', 'Informe um e-mail válido.'],
  ])('novo e-mail %j: "%s" sem requisicao', async (email, message) => {
    renderForm();
    await fillAndSend(email);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(newEmailInput()).toHaveFocus();
    expect(emailChangeRepository.request).not.toHaveBeenCalled();
  });

  it('senha so com espacos e valida (nunca aparada); so a senha vazia e recusada', async () => {
    vi.mocked(emailChangeRepository.request).mockResolvedValue(NOTICE);
    renderForm();
    await fillAndSend('nova@petapp.local', '   ');

    await screen.findByRole('heading', { name: 'Confirme o novo e-mail' });
    expect(emailChangeRepository.request).toHaveBeenCalledWith({ newEmail: 'nova@petapp.local', currentPassword: '   ' });
  });

  it('202: vai para o codigo levando so { newEmail, notice } (e-mail aparado; nada de senha no historico nem no cache)', async () => {
    vi.mocked(emailChangeRepository.request).mockResolvedValue(NOTICE);
    const client = renderForm();
    await fillAndSend();

    expect(await screen.findByRole('heading', { name: 'Confirme o novo e-mail' })).toBeInTheDocument();
    expect(emailChangeRepository.request).toHaveBeenCalledWith({ newEmail: 'nova@petapp.local', currentPassword: PASSWORD });
    expect(JSON.parse(screen.getByTestId('location-state').textContent ?? '')).toEqual({
      newEmail: 'nova@petapp.local',
      notice: NOTICE,
    });
    expect(screen.getByTestId('location-state')).not.toHaveTextContent(PASSWORD.trim());
    expect(window.location.href).not.toContain('senha');
    await expectNoSecretsInMutationCache(client);
  });

  it('clique duplo envia um pedido so', async () => {
    let resolve: (value: string) => void = () => undefined;
    vi.mocked(emailChangeRepository.request).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    renderForm();
    const user = userEvent.setup();
    await user.type(newEmailInput(), 'nova@petapp.local');
    await user.type(passwordInput(), PASSWORD);

    // Dois envios no mesmo lote (antes de o RHF marcar isSubmitting e o botão ficar ocupado)
    const form = screen.getByRole('form', { name: 'Alterar e-mail' });
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    await user.click(sendButton());
    resolve(NOTICE);

    await screen.findByRole('heading', { name: 'Confirme o novo e-mail' });
    expect(emailChangeRepository.request).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'senha incorreta',
      [{ field: 'current_password', message: 'Senha atual incorreta.' }],
      () => passwordInput(),
      'Senha atual incorreta.',
    ],
    [
      'os dois campos (foco no primeiro)',
      [
        { field: 'current_password', message: 'Senha atual incorreta.' },
        { field: 'new_email', message: 'Informe um e-mail diferente do atual.' },
      ],
      () => newEmailInput(),
      'Informe um e-mail diferente do atual.',
    ],
  ])('422 (%s): mensagem no campo e foco', async (_, details, focused, message) => {
    vi.mocked(emailChangeRepository.request).mockRejectedValue(validationError(details));
    const client = renderForm();
    await fillAndSend();

    expect(await screen.findByText(message)).toBeInTheDocument();
    await waitFor(() => expect(focused()).toHaveFocus());
    expect(focused()).toHaveAccessibleDescription(expect.stringContaining(message));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta\/email$/);
    await expectNoSecretsInMutationCache(client);
  });

  it('422 de campo desconhecido vai para o alerta do formulario', async () => {
    vi.mocked(emailChangeRepository.request).mockRejectedValue(validationError([{ field: 'foo', message: 'Campo estranho.' }]));
    renderForm();
    await fillAndSend();

    expect(await screen.findByRole('alert')).toHaveTextContent('Dados inválidos.');
  });

  it.each([
    ['429', tooManyRequestsError(), 'Muitas tentativas. Tente novamente em 15 min.'],
    ['503', serviceUnavailableError(), 'Serviço indisponível no momento. Tente novamente em 1 s.'],
  ])('%s: alerta com a espera; o formulario continua com os valores', async (_, error, message) => {
    vi.mocked(emailChangeRepository.request).mockRejectedValueOnce(error).mockResolvedValueOnce(NOTICE);
    const client = renderForm();
    const user = await fillAndSend('nova@petapp.local');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(newEmailInput()).toHaveValue('nova@petapp.local');
    expect(passwordInput()).toHaveValue(PASSWORD);
    await expectNoSecretsInMutationCache(client);

    // Segue usável: o novo envio limpa o alerta e passa
    await user.click(sendButton());
    expect(await screen.findByRole('heading', { name: 'Confirme o novo e-mail' })).toBeInTheDocument();
    expect(emailChangeRepository.request).toHaveBeenCalledTimes(2);
  });

  it('volta do passo 2 com mensagem: campos vazios, alerta, foco no novo e-mail e o estado sai do historico', async () => {
    renderForm({ errorMessage: 'Este e-mail já está em uso.' });

    expect(screen.getByRole('alert')).toHaveTextContent('Este e-mail já está em uso.');
    expect(newEmailInput()).toHaveValue('');
    expect(passwordInput()).toHaveValue('');
    expect(newEmailInput()).toHaveFocus();
    await waitFor(() => expect(screen.getByTestId('location-state')).toHaveTextContent('null'));
    // O alerta continua na tela até o próximo envio
    expect(screen.getByRole('alert')).toHaveTextContent('Este e-mail já está em uso.');
  });

  it('"Usar outro e-mail": pre-preenche o novo e-mail (senha vazia) e limpa o estado', async () => {
    renderForm({ newEmail: 'nova@petapp.local' });

    expect(newEmailInput()).toHaveValue('nova@petapp.local');
    expect(passwordInput()).toHaveValue('');
    expect(newEmailInput()).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location-state')).toHaveTextContent('null'));
  });

  it('a mensagem da volta nao reaparece ao sair e voltar pelo historico', async () => {
    vi.mocked(emailChangeRepository.request).mockResolvedValue(NOTICE);
    renderForm({ errorMessage: 'Este e-mail já está em uso.' });
    await waitFor(() => expect(screen.getByTestId('location-state')).toHaveTextContent('null'));
    await fillAndSend();
    await screen.findByRole('heading', { name: 'Confirme o novo e-mail' });

    await userEvent.click(screen.getByRole('button', { name: BACK_LABEL }));

    expect(await screen.findByLabelText('Novo e-mail')).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
