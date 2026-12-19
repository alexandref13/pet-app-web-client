import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { meDatasource } from '@/data/datasource/me-datasource';
import type { MeDto } from '@/data/dtos/me-dto';
import { meKeys } from '@/data/queries/me-keys';
import { toUser } from '@/data/repository/me-repository';
import {
  BOOKING_BLOCKED_TITLE,
  BOOKING_CHECKING_LABEL,
  BOOKING_SHOW_REQUIREMENTS_LABEL,
  BookingPlaceholderPage,
} from '@/navigation/BookingPlaceholderPage/BookingPlaceholderPage';
import { PET_ID } from '@/test/support/pets';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerMeDto } from '@/test/support/session';

vi.mock('@/data/datasource/me-datasource');

const BOOKING_PATH = '/lojas/5e110000-0000-4000-8000-000000000001/agendar';
const CHECKLIST_TITLE = 'Falta pouco para agendar';
const blockedDto: MeDto = { ...customerMeDto, email_verified: false, pet_ids: [] };
const readyDto: MeDto = { ...customerMeDto, email_verified: true, pet_ids: [PET_ID] };
const networkError = () => new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão com a internet.' });

const getMe = vi.mocked(meDatasource.get);

function renderPage(cached: MeDto | null) {
  const client = createTestClient();
  client.removeQueries({ queryKey: meKeys.detail() });
  if (cached) client.setQueryData(meKeys.detail(), toUser(cached));
  renderWithProviders(
    <Routes>
      <Route path="/lojas/:storeId/agendar" element={<BookingPlaceholderPage />} />
    </Routes>,
    { client, route: `${BOOKING_PATH}?servico=7c1d0000-0000-4000-8000-000000000002` },
  );
  return client;
}

const title = () => screen.getByRole('heading', { level: 1, name: 'Agendar' });

describe('BookingPlaceholderPage', () => {
  it('checking: mostra "Conferindo sua conta" enquanto o /me e conferido', () => {
    getMe.mockReturnValue(new Promise<MeDto>(() => undefined));
    renderPage(readyDto);

    expect(title()).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(BOOKING_CHECKING_LABEL);
    expect(screen.queryByText('Em breve')).not.toBeInTheDocument();
  });

  it('ready: "Em breve", sem checklist', async () => {
    getMe.mockResolvedValue(readyDto);
    renderPage(readyDto);

    expect(await screen.findByText('Em breve')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(BOOKING_CHECKING_LABEL)).not.toBeInTheDocument();
  });

  it('unavailable: ErrorState cujo "Tentar novamente" confere o /me de novo', async () => {
    getMe.mockRejectedValueOnce(networkError()).mockResolvedValue(readyDto);
    renderPage(null);

    const alert = await screen.findByRole('alert');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Em breve')).toBeInTheDocument();
    expect(getMe).toHaveBeenCalledTimes(2);
  });

  it('blocked: o checklist abre sozinho; "Agora nao" fecha com o foco no h1 e "Ver pendencias" reabre', async () => {
    getMe.mockResolvedValue(blockedDto);
    renderPage(blockedDto);
    const user = userEvent.setup();

    const dialog = await screen.findByRole('dialog', { name: CHECKLIST_TITLE });
    await user.click(within(dialog).getByRole('button', { name: 'Agora não' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(title()).toHaveFocus();
    expect(screen.getByRole('heading', { level: 2, name: BOOKING_BLOCKED_TITLE })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: BOOKING_SHOW_REQUIREMENTS_LABEL }));

    expect(screen.getByRole('dialog', { name: CHECKLIST_TITLE })).toHaveAccessibleDescription('2 itens pendentes');
  });

  it('Continuar com tudo pronto fecha o checklist, o foco vai ao h1 e a pagina libera', async () => {
    getMe.mockResolvedValue(blockedDto);
    const client = renderPage(blockedDto);
    const user = userEvent.setup();
    const dialog = await screen.findByRole('dialog', { name: CHECKLIST_TITLE });

    // A conta foi resolvida (ex.: em outra aba): o /me novo chega com o checklist aberto
    act(() => client.setQueryData(meKeys.detail(), toUser(readyDto)));
    const continueButton = within(dialog).getByRole('button', { name: 'Continuar' });
    await waitFor(() => expect(continueButton).not.toHaveAttribute('aria-disabled'));
    await user.click(continueButton);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(title()).toHaveFocus();
    expect(screen.getByText('Em breve')).toBeInTheDocument();
  });
});
