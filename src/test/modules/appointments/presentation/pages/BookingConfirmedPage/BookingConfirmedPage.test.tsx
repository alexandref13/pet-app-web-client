import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { toAppointment } from '@/data/repository/appointments-repository';
import { BookingConfirmedPage } from '@/modules/appointments/presentation/pages/BookingConfirmedPage/BookingConfirmedPage';
import { APPOINTMENT_ID, appointmentDto, appointmentNotFoundError } from '@/test/support/appointments';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/datasource/appointments-datasource');

const getAppointment = vi.mocked(appointmentsDatasource.get);
const ROUTE = `/agenda/${APPOINTMENT_ID}/confirmado`;

function renderPage(route = ROUTE, cached: ReturnType<typeof appointmentDto> | null = null) {
  const client = createTestClient();
  if (cached) client.setQueryData(appointmentsKeys.detail(APPOINTMENT_ID), toAppointment(cached));
  renderWithProviders(
    <Routes>
      <Route path="/agenda/:appointmentId/confirmado" element={<BookingConfirmedPage />} />
    </Routes>,
    { route, client },
  );
  return client;
}

const title = () => screen.getByRole('heading', { level: 1, name: 'Agendamento confirmado' });

describe('BookingConfirmedPage', () => {
  it('logo depois de agendar (detalhe no cache): 0 requisicoes, cartao completo, foco no h1', () => {
    renderPage(ROUTE, appointmentDto({ professional: { id: null, name: 'Carla' } }));

    expect(title()).toHaveFocus();
    expect(screen.getByText('Você encontra este agendamento na sua Agenda.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Banho · Thor' })).toBeInTheDocument();
    expect(screen.getByText('Loja Demo Pet App · com Carla')).toBeInTheDocument();
    expect(screen.getByText('Agendado')).toBeInTheDocument();
    const facts = within(screen.getByRole('list')).getAllByRole('listitem').map((item) => item.textContent);
    expect(facts).toEqual(['Sáb, 5 dez', '10:30', 'R$\u00a054,90']);
    expect(screen.getByRole('link', { name: 'Ver na agenda' })).toHaveAttribute('href', '/agenda');
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    expect(document.title).toContain('Agendamento confirmado');
    expect(getAppointment).not.toHaveBeenCalled();
  });

  it('sem profissional: so a loja, sem "com"', () => {
    renderPage(ROUTE, appointmentDto());

    expect(screen.getByText('Loja Demo Pet App')).toBeInTheDocument();
    expect(screen.queryByText(/com /)).not.toBeInTheDocument();
  });

  it('recarga (sem cache): "Carregando agendamento" e um GET do detalhe', async () => {
    getAppointment.mockResolvedValueOnce(appointmentDto());
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Carregando agendamento');
    expect(await screen.findByRole('heading', { level: 1, name: 'Agendamento confirmado' })).toBeInTheDocument();
    expect(getAppointment).toHaveBeenCalledTimes(1);
    expect(getAppointment).toHaveBeenCalledWith(APPOINTMENT_ID);
  });

  it.each([
    ['404 APPOINTMENT_NOT_FOUND', appointmentNotFoundError()],
    ['400', new ApiError({ status: 400, code: 'MALFORMED_REQUEST', message: 'Requisição inválida.' })],
  ])('%s: "Agendamento nao encontrado." com "Ver agenda"', async (_label, error) => {
    getAppointment.mockRejectedValueOnce(error);
    renderPage();

    expect(await screen.findByText('Agendamento não encontrado.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/agenda');
    expect(screen.getByRole('heading', { level: 1, name: 'Agendamento' })).toBeInTheDocument();
  });

  it('id fora do formato: nao encontrado sem requisicao', () => {
    renderPage('/agenda/abc/confirmado');

    expect(screen.getByText('Agendamento não encontrado.')).toBeInTheDocument();
    expect(getAppointment).not.toHaveBeenCalled();
  });

  it('outra falha: ErrorState com a mensagem e "Tentar novamente" que busca de novo', async () => {
    getAppointment
      .mockRejectedValueOnce(new ApiError({ status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' }))
      .mockResolvedValueOnce(appointmentDto());
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Serviço indisponível.');
    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Agendamento confirmado' })).toBeInTheDocument();
    expect(getAppointment).toHaveBeenCalledTimes(2);
  });
});
