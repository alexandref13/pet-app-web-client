import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { meDatasource } from '@/data/datasource/me-datasource';
import type { MeDto } from '@/data/dtos/me-dto';
import { meKeys } from '@/data/queries/me-keys';
import { toUser } from '@/data/repository/me-repository';
import { authApiDatasource } from '@/modules/auth/data/datasource/auth-api-datasource';
import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage/VerifyEmailPage';
import { petsDatasource } from '@/data/datasource/pets-datasource';
import { PetCreatePage } from '@/modules/pets/presentation/pages/PetCreatePage/PetCreatePage';
import { AccountRequirementsDialog } from '@/navigation/AccountRequirementsDialog';
import type { RequirementsResume } from '@/navigation/requirements-return';
import { useAccountRequirementsChecklist } from '@/navigation/use-account-requirements-checklist';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { PET_ID, petDto } from '@/test/support/pets';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerMeDto } from '@/test/support/session';

// Só datasources falsos: hook, diálogo, query do /me, Confirmar e-mail e Cadastrar pet reais
vi.mock('@/data/datasource/me-datasource');
vi.mock('@/modules/auth/data/datasource/auth-api-datasource');
vi.mock('@/data/datasource/pets-datasource');

const SERVICE_ID = '7c1d0000-0000-4000-8000-000000000002';
const BOOKING_PATH = `/lojas/5e110000-0000-4000-8000-000000000001/agendar?servico=${SERVICE_ID}`;
const TITLE = 'Falta pouco para agendar';

const blockedDto: MeDto = { ...customerMeDto, email_verified: false, pet_ids: [] };
const readyDto: MeDto = { ...customerMeDto, email_verified: true, pet_ids: [PET_ID] };

let serverMe: MeDto = blockedDto;
const onContinue = vi.fn();
const onDismiss = vi.fn();
let confirmError: unknown = null;
let openFromApiErrorResult: boolean | null = null;

// Página de agendamento de exemplo: uma observação faz parte da seleção
function BookingHost() {
  const [note, setNote] = useState('Pelo curto');
  const focusRef = useRef<HTMLButtonElement>(null);
  const checklist = useAccountRequirementsChecklist({
    action: 'booking',
    getSelection: () => ({ serviceId: SERVICE_ID, note }),
    onContinue,
    onDismiss,
    focusAfterCloseRef: focusRef,
  });
  return (
    <>
      <h1>Agendar</h1>
      <p data-testid="gate">{checklist.gate}</p>
      <p data-testid="resumed">{JSON.stringify(checklist.resumedSelection)}</p>
      <label>
        Observação
        <input value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      <button type="button" ref={focusRef} onClick={() => (openFromApiErrorResult = checklist.openFromApiError(confirmError))}>
        Confirmar agendamento
      </button>
      <button type="button" onClick={checklist.open}>
        Ver pendências
      </button>
      <button type="button" onClick={checklist.retry}>
        Tentar de novo
      </button>
      <AccountRequirementsDialog {...checklist.dialogProps} />
    </>
  );
}

function renderBooking({ cached = blockedDto as MeDto | null, state = null as unknown } = {}) {
  const client = createTestClient();
  client.removeQueries({ queryKey: meKeys.detail() });
  if (cached) client.setQueryData(meKeys.detail(), toUser(cached));
  const view = renderWithProviders(
    <>
      <Routes>
        <Route path="/lojas/:storeId/agendar" element={<BookingHost />} />
        <Route path="/confirmar-email" element={<VerifyEmailPage />} />
        <Route path="/pets/novo" element={<PetCreatePage />} />
      </Routes>
      <LocationProbe />
    </>,
    { client, route: { pathname: '/lojas/5e110000-0000-4000-8000-000000000001/agendar', search: `?servico=${SERVICE_ID}`, state } as never },
  );
  return { client, ...view };
}

const getMe = vi.mocked(meDatasource.get);
const dialog = () => screen.getByRole('dialog', { name: TITLE });
const rows = () => within(dialog()).getAllByRole('listitem');
const gate = () => screen.getByTestId('gate').textContent;
const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as Record<string, unknown> | null;
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

describe('useAccountRequirementsChecklist', () => {
  beforeEach(() => {
    serverMe = blockedDto;
    confirmError = null;
    openFromApiErrorResult = null;
    getMe.mockImplementation(async () => serverMe);
    vi.mocked(petsDatasource.create).mockImplementation(async () => {
      serverMe = { ...serverMe, pet_ids: [PET_ID] };
      return petDto;
    });
  });

  it('ao abrir com e-mail e pet faltando: um checklist com as duas linhas juntas, um GET /me', async () => {
    renderBooking();
    expect(gate()).toBe('checking');

    expect(await screen.findByRole('dialog', { name: TITLE })).toHaveAccessibleDescription('2 itens pendentes');
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toHaveTextContent('Confirme seu e-mail');
    expect(rows()[1]).toHaveTextContent('Cadastre um pet');
    expect(within(rows()[0]).getByText('Pendente')).toBeInTheDocument();
    expect(within(rows()[1]).getByText('Pendente')).toBeInTheDocument();
    expect(gate()).toBe('blocked');
    expect(getMe).toHaveBeenCalledTimes(1);
  });

  it('cache dizendo que falta, mas o /me novo diz que nao: nada abre e a pagina pode comecar', async () => {
    serverMe = readyDto;
    renderBooking();

    await waitFor(() => expect(gate()).toBe('ready'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getMe).toHaveBeenCalledTimes(1);
  });

  it('/me falha sem dado ao abrir: fica fechado e unavailable; tentar de novo libera', async () => {
    getMe.mockRejectedValueOnce(new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão com a internet.' }));
    serverMe = readyDto;
    renderBooking({ cached: null });

    await waitFor(() => expect(gate()).toBe('unavailable'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    await waitFor(() => expect(gate()).toBe('ready'));
  });

  it('/me falha sem dado com o checklist aberto: alerta + Recarregar dados, linhas usaveis', async () => {
    getMe.mockRejectedValue(new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão com a internet.' }));
    const { client } = renderBooking({ cached: null });
    await waitFor(() => expect(gate()).toBe('unavailable'));

    await userEvent.click(screen.getByRole('button', { name: 'Ver pendências' }));

    expect(within(dialog()).getByRole('alert')).toHaveTextContent('Sem conexão com a internet.');
    getMe.mockImplementation(async () => readyDto);
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Recarregar dados' }));
    await waitFor(() => expect(client.getQueryData(meKeys.detail())).toBeDefined());
    expect(within(dialog()).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a contagem que cai com o checklist aberto e anunciada na regiao viva', async () => {
    const { client } = renderBooking();
    await screen.findByRole('dialog', { name: TITLE });
    const status = within(dialog()).getByRole('status');
    expect(status).toHaveTextContent('');

    act(() => client.setQueryData(meKeys.detail(), toUser({ ...blockedDto, email_verified: true })));

    // setQueryData notifica os observers de forma assíncrona
    await waitFor(() => expect(status).toHaveTextContent('1 item pendente'));
    expect(within(dialog()).getByRole('status')).toBe(status);
    expect(within(rows()[0]).getByText('Pronto')).toBeInTheDocument();
  });

  it('Agora nao fecha, chama onDismiss e o foco vai ao alvo da pagina', async () => {
    renderBooking();
    await screen.findByRole('dialog', { name: TITLE });

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Agora não' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Confirmar agendamento' })).toHaveFocus();
    expect(gate()).toBe('blocked');
  });

  describe('403 ACCOUNT_REQUIREMENTS_NOT_MET do confirmar', () => {
    const notMet = (details: { field: string; message: string }[]) =>
      new ApiError({ status: 403, code: 'ACCOUNT_REQUIREMENTS_NOT_MET', message: 'Complete seu cadastro para continuar.', details });

    it('abre com as linhas do servidor e refaz o /me a forca; Pronto so com /me mais novo que o 403', async () => {
      serverMe = readyDto;
      const pending: { resolve: (dto: MeDto) => void } = { resolve: () => undefined };
      renderBooking({ cached: readyDto });
      await waitFor(() => expect(gate()).toBe('ready'));
      getMe.mockClear();
      getMe.mockImplementationOnce(() => new Promise<MeDto>((resolve) => (pending.resolve = resolve)));
      confirmError = notMet([
        { field: 'email_verified', message: 'Confirme seu e-mail.' },
        { field: 'pets', message: 'Cadastre um pet.' },
        { field: 'addresses', message: 'Cadastre um endereço de entrega.' },
      ]);

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }));

      expect(openFromApiErrorResult).toBe(true);
      expect(getMe).toHaveBeenCalledTimes(1);
      // /me em cache diz que está tudo certo, mas é mais velho que o 403: tudo pendente
      expect(rows().map((row) => row.textContent)).toEqual([
        expect.stringContaining('Pendente'),
        expect.stringContaining('Pendente'),
        expect.stringContaining('Cadastre um endereço de entrega.'),
      ]);
      expect(within(dialog()).getByRole('button', { name: 'Continuar' })).toHaveAttribute('aria-disabled', 'true');

      await act(async () => pending.resolve({ ...readyDto, email_verified: false }));

      await waitFor(() => expect(within(rows()[1]).getByText('Pronto')).toBeInTheDocument());
      expect(within(rows()[0]).getByText('Pendente')).toBeInTheDocument();
      expect(within(rows()[2]).getByText('Pendente')).toBeInTheDocument();
    });

    it('com as conhecidas prontas e pendencia do servidor: Tentar novamente fecha e chama onContinue', async () => {
      serverMe = readyDto;
      renderBooking({ cached: readyDto });
      await waitFor(() => expect(gate()).toBe('ready'));
      confirmError = notMet([{ field: 'addresses', message: 'Cadastre um endereço de entrega.' }]);

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }));
      expect(within(dialog()).getByText('Se você já resolveu os itens acima, tente novamente.')).toBeInTheDocument();
      await userEvent.click(within(dialog()).getByRole('button', { name: 'Tentar novamente' }));

      expect(onContinue).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('403 sem itens (details vazio): devolve false, nao abre nada e ainda refaz o /me', async () => {
      serverMe = readyDto;
      renderBooking({ cached: readyDto });
      await waitFor(() => expect(gate()).toBe('ready'));
      getMe.mockClear();
      confirmError = notMet([]);

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }));

      expect(openFromApiErrorResult).toBe(false);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(getMe).toHaveBeenCalledTimes(1));
    });

    it('outro erro devolve false e nao abre nada', async () => {
      serverMe = readyDto;
      renderBooking({ cached: readyDto });
      await waitFor(() => expect(gate()).toBe('ready'));
      getMe.mockClear();
      confirmError = new ApiError({ status: 409, code: 'SLOT_UNAVAILABLE', message: 'Horário indisponível.' });

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar agendamento' }));

      expect(openFromApiErrorResult).toBe(false);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getMe).not.toHaveBeenCalled();
    });
  });

  describe('volta das paginas que resolvem os itens', () => {
    it('Verificar agora → Confirmar e-mail sem reenvio → Agora nao → checklist reaberto com a selecao', async () => {
      renderBooking();
      await screen.findByRole('dialog', { name: TITLE });
      const user = userEvent.setup();
      await user.click(within(dialog()).getByRole('link', { name: 'Verificar agora' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent('/confirmar-email');
      expect(locationState()).not.toHaveProperty('codeJustSent');
      expect(authApiDatasource.resendVerificationCode).not.toHaveBeenCalled();
      getMe.mockClear();

      await user.click(screen.getByRole('button', { name: 'Agora não' }));

      expect(await screen.findByRole('dialog', { name: TITLE })).toBeInTheDocument();
      expect(rows()).toHaveLength(2);
      expect(JSON.parse(screen.getByTestId('resumed').textContent ?? 'null')).toEqual({ serviceId: SERVICE_ID, note: 'Pelo curto' });
      expect(`${screen.getByTestId('pathname').textContent}${screen.getByTestId('search').textContent}`).toBe(BOOKING_PATH);
      await settle();
      expect(getMe.mock.calls.length).toBeLessThanOrEqual(1);
      expect(authApiDatasource.resendVerificationCode).not.toHaveBeenCalled();
    });

    it('Cadastrar pet → salvar → volta com a linha do pet Pronto, no maximo um GET /me', async () => {
      renderBooking();
      await screen.findByRole('dialog', { name: TITLE });
      const user = userEvent.setup();
      await user.clear(screen.getByLabelText('Observação'));
      await user.type(screen.getByLabelText('Observação'), 'Banho rápido');
      await user.click(within(dialog()).getByRole('link', { name: 'Cadastrar pet' }));
      expect(await screen.findByRole('heading', { level: 1, name: 'Cadastrar pet' })).toBeInTheDocument();
      getMe.mockClear();

      await user.type(screen.getByLabelText('Nome'), 'Thor');
      await user.type(screen.getByLabelText('Raça'), 'Golden Retriever');
      await user.click(screen.getByRole('radio', { name: 'Grande' }));
      await user.click(screen.getByRole('radio', { name: 'Macho' }));
      await user.click(screen.getByRole('button', { name: 'Salvar' }));

      expect(await screen.findByRole('dialog', { name: TITLE })).toBeInTheDocument();
      await waitFor(() => expect(within(rows()[1]).getByText('Pronto')).toBeInTheDocument());
      expect(within(rows()[0]).getByText('Pendente')).toBeInTheDocument();
      expect(dialog()).toHaveAccessibleDescription('1 item pendente');
      expect(JSON.parse(screen.getByTestId('resumed').textContent ?? 'null')).toEqual({ serviceId: SERVICE_ID, note: 'Banho rápido' });
      await settle();
      expect(getMe).toHaveBeenCalledTimes(1);
    });

    it('o Voltar do navegador tambem reabre o checklist com as mesmas linhas', async () => {
      renderBooking();
      await screen.findByRole('dialog', { name: TITLE });
      const user = userEvent.setup();
      await user.click(within(dialog()).getByRole('link', { name: 'Cadastrar pet' }));
      expect(await screen.findByRole('heading', { level: 1, name: 'Cadastrar pet' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: BACK_LABEL }));

      expect(await screen.findByRole('dialog', { name: TITLE })).toBeInTheDocument();
      expect(rows()).toHaveLength(2);
      expect(JSON.parse(screen.getByTestId('resumed').textContent ?? 'null')).toEqual({ serviceId: SERVICE_ID, note: 'Pelo curto' });
    });

    it('recarregar com o checklist aberto reabre (com pendencias do servidor e reportedAt); fechar tira o resume do historico', async () => {
      const resume: RequirementsResume = {
        action: 'booking',
        items: ['email'],
        others: [{ field: 'addresses', message: 'Cadastre um endereço de entrega.' }],
        reportedAt: Date.now() + 60_000,
        leftAt: Date.now(),
        selection: { serviceId: SERVICE_ID },
      };
      serverMe = readyDto;
      renderBooking({ cached: readyDto, state: { requirementsResume: resume, from: '/pets' } });

      expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument();
      await settle();
      // /me (pronto) é mais velho que o 403: a linha do e-mail continua pendente
      expect(within(rows()[0]).getByText('Pendente')).toBeInTheDocument();
      expect(rows()[1]).toHaveTextContent('Cadastre um endereço de entrega.');

      await userEvent.click(within(dialog()).getByRole('button', { name: 'Agora não' }));

      expect(locationState()).toEqual({ from: '/pets' });
    });

    it('estado adulterado e ignorado: nao reabre, confere o /me como numa abertura comum', async () => {
      serverMe = readyDto;
      renderBooking({ cached: readyDto, state: { requirementsResume: { action: 'booking', items: ['address'], others: [], leftAt: 1, selection: {} } } });

      await waitFor(() => expect(gate()).toBe('ready'));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByTestId('resumed')).toHaveTextContent('null');
    });

    it('clique com Ctrl segue o href sem tocar no historico', async () => {
      renderBooking();
      await screen.findByRole('dialog', { name: TITLE });
      const user = userEvent.setup();

      await user.keyboard('{Control>}');
      await user.click(within(dialog()).getByRole('link', { name: 'Cadastrar pet' }));
      await user.keyboard('{/Control}');

      expect(screen.getByTestId('pathname')).toHaveTextContent('/lojas/');
      expect(locationState()).toBeNull();
    });
  });
});
