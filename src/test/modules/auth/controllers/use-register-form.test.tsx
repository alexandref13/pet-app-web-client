import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { sessionRepository } from '@/data/repository/session-repository';
import { EXISTING_ACCOUNT_NOTICE, REGISTERED_NOTICE } from '@/modules/auth/controllers/use-register-form';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { ADD_ADDRESS_HINT, ADD_ADDRESS_LABEL } from '@/modules/auth/service/register-texts';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage/RegisterPage';
import { useEmailVerificationPromptStore } from '@/store/use-email-verification-prompt-store';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/repository/session-repository');
vi.mock('@/modules/auth/data/repository/auth-api-repository');

const tokens = { accessToken: 'a', refreshToken: 'r', expiresInSeconds: 1, refreshExpiresInSeconds: 2 };

function LoginProbe() {
  const state = useLocation().state as { email?: string; notice?: string; from?: string } | null;
  return (
    <>
      <p>login: {state?.email} | {state?.notice}</p>
      <p data-testid="from">{state?.from ?? 'sem origem'}</p>
    </>
  );
}

function renderRegister(state: unknown = null) {
  return renderWithProviders(
    <Routes>
      <Route path="/criar-conta" element={<RegisterPage />} />
      <Route path="/entrar" element={<LoginProbe />} />
    </Routes>,
    { route: { pathname: '/criar-conta', state } },
  );
}

async function fillValid() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nome'), ' Ana Souza ');
  await user.type(screen.getByLabelText('E-mail'), 'ana@petapp.local');
  await user.type(screen.getByLabelText('Celular'), '11987654321');
  await user.type(screen.getByLabelText('Senha', { exact: true }), 'senha-123');
  await user.type(screen.getByLabelText('Confirmar senha'), 'senha-123');
  return user;
}

const ADDRESS = {
  zipCode: '01310100',
  street: 'Avenida Paulista',
  number: '1000',
  complement: null,
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
};

const addressToggle = () => screen.getByRole('checkbox', { name: ADD_ADDRESS_LABEL });

async function fillAddress(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('CEP'), '01310-100');
  await user.type(screen.getByLabelText('Rua'), ' Avenida Paulista ');
  await user.type(screen.getByLabelText('Número'), '1000');
  await user.type(screen.getByLabelText('Complemento (opcional)'), '   ');
  await user.type(screen.getByLabelText('Bairro'), 'Bela Vista');
  await user.type(screen.getByLabelText('Cidade'), 'São Paulo');
  await user.selectOptions(screen.getByLabelText('Estado'), 'SP');
}

function mockSignUpAndLogin() {
  vi.mocked(authApiRepository.register).mockResolvedValue();
  vi.mocked(authApiRepository.login).mockResolvedValue(tokens);
}

describe('useRegisterForm (via RegisterPage)', () => {
  beforeEach(() => {
    useEmailVerificationPromptStore.getState().clear();
  });

  it('deve validar no cliente, sem rede, e focar o primeiro campo invalido', async () => {
    renderRegister();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Informe o nome.')).toBeInTheDocument();
    expect(screen.getByText('Informe o telefone.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    expect(authApiRepository.register).not.toHaveBeenCalled();
  });

  it('deve cadastrar, pedir a confirmacao de e-mail e entrar com os mesmos dados', async () => {
    vi.mocked(authApiRepository.register).mockResolvedValue();
    vi.mocked(authApiRepository.login).mockImplementation(async () => {
      // O pedido de confirmação já existe quando a sessão começa
      expect(useEmailVerificationPromptStore.getState().isPending).toBe(true);
      return tokens;
    });
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() => expect(sessionRepository.startSession).toHaveBeenCalledWith(tokens));
    expect(authApiRepository.register).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@petapp.local',
      phone: '11987654321',
      password: 'senha-123',
      birthDate: null,
      address: null,
    });
    expect(authApiRepository.login).toHaveBeenCalledWith({ email: 'ana@petapp.local', password: 'senha-123' });
  });

  it.each([
    ['INVALID_CREDENTIALS', 401, EXISTING_ACCOUNT_NOTICE],
    ['INTERNAL_ERROR', 500, REGISTERED_NOTICE],
  ])('login automatico com %s vai para entrar com o e-mail e o aviso', async (code, status, notice) => {
    vi.mocked(authApiRepository.register).mockResolvedValue();
    vi.mocked(authApiRepository.login).mockRejectedValue(new ApiError({ status, code, message: 'x' }));
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(`login: ana@petapp.local | ${notice}`)).toBeInTheDocument();
    expect(useEmailVerificationPromptStore.getState().isPending).toBe(false);
  });

  // WC-016: a página de origem do visitante sobrevive à volta para Entrar
  it.each([
    [{ from: '/pets?aba=2' }, '/pets?aba=2'],
    [{ from: '//evil.com' }, 'sem origem'],
    [null, 'sem origem'],
  ])('login automatico que falha leva a origem valida para entrar (%j)', async (state, expected) => {
    vi.mocked(authApiRepository.register).mockResolvedValue();
    vi.mocked(authApiRepository.login).mockRejectedValue(new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', message: 'x' }));
    renderRegister(state);
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(`login: ana@petapp.local | ${EXISTING_ACCOUNT_NOTICE}`)).toBeInTheDocument();
    expect(screen.getByTestId('from')).toHaveTextContent(expected);
  });

  it('deve mostrar o 422 do backend no campo e focar nele', async () => {
    vi.mocked(authApiRepository.register).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [{ field: 'phone', message: 'Telefone inválido.' }],
      }),
    );
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Telefone inválido.')).toBeInTheDocument();
    expect(screen.getByLabelText('Celular')).toHaveFocus();
    expect(authApiRepository.login).not.toHaveBeenCalled();
  });

  it('deve mostrar erro geral (rede) como alerta', async () => {
    vi.mocked(authApiRepository.register).mockRejectedValue(
      new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão.' }),
    );
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão.');
  });

  // WC-011: endereço opcional (switch hasAddress do mobile)
  describe('Adicionar endereco', () => {
    it('desligado por padrao, depois da data de nascimento, sem os campos; a dica descreve a caixa', () => {
      renderRegister();

      expect(addressToggle()).not.toBeChecked();
      expect(addressToggle()).toHaveAccessibleDescription(ADD_ADDRESS_HINT);
      const birthDate = screen.getByLabelText('Data de nascimento (opcional)');
      expect(birthDate.compareDocumentPosition(addressToggle()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(screen.queryByLabelText('CEP')).not.toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Endereço' })).not.toBeInTheDocument();
    });

    it('ligar mantem o foco na caixa e mostra os campos logo depois dela, na ordem do mobile, antes do envio', async () => {
      renderRegister();
      const user = userEvent.setup();

      await user.click(addressToggle());

      expect(addressToggle()).toHaveFocus();
      const group = screen.getByRole('group', { name: 'Endereço' });
      const labels = within(group)
        .getAllByRole('textbox')
        .map((input) => (input as HTMLInputElement).labels?.[0]?.textContent);
      expect(labels).toEqual(['CEP', 'Rua', 'Número', 'Complemento (opcional)', 'Bairro', 'Cidade']);
      expect(within(group).getAllByRole('option')).toHaveLength(28);
      // Ordem do DOM = ordem de foco: caixa → CEP → … → Estado → Criar conta
      await user.tab();
      expect(screen.getByLabelText('CEP')).toHaveFocus();
      const submit = screen.getByRole('button', { name: 'Criar conta' });
      expect(screen.getByLabelText('Estado').compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('sem endereco envia address: null', async () => {
      mockSignUpAndLogin();
      renderRegister();
      const user = await fillValid();

      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(sessionRepository.startSession).toHaveBeenCalledWith(tokens));
      expect(vi.mocked(authApiRepository.register).mock.calls[0][0].address).toBeNull();
    });

    it('com endereco: CEP so digitos, textos aparados, complemento em branco = null; depois entra sozinho', async () => {
      mockSignUpAndLogin();
      renderRegister();
      const user = await fillValid();
      await user.click(addressToggle());
      await fillAddress(user);

      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(sessionRepository.startSession).toHaveBeenCalledWith(tokens));
      expect(authApiRepository.register).toHaveBeenCalledWith({
        name: 'Ana Souza',
        email: 'ana@petapp.local',
        phone: '11987654321',
        password: 'senha-123',
        birthDate: null,
        address: ADDRESS,
      });
      expect(useEmailVerificationPromptStore.getState().isPending).toBe(true);
    });

    it('ligado e vazio: erros ligados aos campos, foco no CEP e nenhuma requisicao', async () => {
      renderRegister();
      const user = await fillValid();
      await user.click(addressToggle());

      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(screen.getByLabelText('CEP')).toHaveFocus());
      expect(screen.getByLabelText('CEP')).toHaveAccessibleDescription('Informe o CEP.');
      expect(screen.getByLabelText('Rua')).toHaveAccessibleDescription('Informe a rua.');
      expect(screen.getByLabelText('Número')).toHaveAccessibleDescription('Informe o número.');
      expect(screen.getByLabelText('Bairro')).toHaveAccessibleDescription('Informe o bairro.');
      expect(screen.getByLabelText('Cidade')).toHaveAccessibleDescription('Informe a cidade.');
      expect(screen.getByLabelText('Estado')).toHaveAccessibleDescription('Informe o estado (UF).');
      expect(screen.getByLabelText('CEP')).toHaveAttribute('aria-invalid', 'true');
      expect(authApiRepository.register).not.toHaveBeenCalled();
    });

    it('desligar depois de preencher e errar: limpa os erros e envia address: null', async () => {
      mockSignUpAndLogin();
      renderRegister();
      const user = await fillValid();
      await user.click(addressToggle());
      await user.type(screen.getByLabelText('CEP'), '0131');
      await user.click(screen.getByRole('button', { name: 'Criar conta' }));
      expect(await screen.findByText('Informe o CEP com 8 dígitos.')).toBeInTheDocument();

      await user.click(addressToggle());

      expect(screen.queryByLabelText('CEP')).not.toBeInTheDocument();
      expect(screen.queryByText('Informe o CEP com 8 dígitos.')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Criar conta' }));
      await waitFor(() => expect(authApiRepository.register).toHaveBeenCalledTimes(1));
      expect(vi.mocked(authApiRepository.register).mock.calls[0][0].address).toBeNull();
    });

    it('religar mostra o que foi digitado, sem os erros antigos (como o mobile)', async () => {
      renderRegister();
      const user = userEvent.setup();
      await user.click(addressToggle());
      await user.type(screen.getByLabelText('Rua'), 'Rua A');
      await user.click(screen.getByRole('button', { name: 'Criar conta' }));
      expect(await screen.findByText('Informe o CEP.')).toBeInTheDocument();

      await user.click(addressToggle());
      await user.click(addressToggle());

      expect(screen.getByLabelText('Rua')).toHaveValue('Rua A');
      expect(screen.queryByText('Informe o CEP.')).not.toBeInTheDocument();
      expect(screen.getByLabelText('CEP')).not.toHaveAttribute('aria-invalid');
    });

    it.each([
      ['address.zip_code', 'CEP', 'Informe o CEP com 8 dígitos, sem máscara.'],
      ['address.state', 'Estado', 'Informe uma UF válida, com 2 letras maiúsculas.'],
    ])('422 em %s: mensagem no campo %s e foco nele, sem login', async (field, label, message) => {
      vi.mocked(authApiRepository.register).mockRejectedValue(
        new ApiError({ status: 422, code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details: [{ field, message }] }),
      );
      renderRegister();
      const user = await fillValid();
      await user.click(addressToggle());
      await fillAddress(user);

      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(screen.getByLabelText(label)).toHaveFocus());
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(authApiRepository.login).not.toHaveBeenCalled();
    });

    it('422 em "address" sozinho (sem campo na tela) vira alerta geral', async () => {
      vi.mocked(authApiRepository.register).mockRejectedValue(
        new ApiError({
          status: 422,
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos.',
          details: [{ field: 'address', message: 'Endereço inválido.' }],
        }),
      );
      renderRegister();
      const user = await fillValid();
      await user.click(addressToggle());
      await fillAddress(user);

      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(screen.queryByText('Endereço inválido.')).not.toBeInTheDocument();
    });
  });
});
