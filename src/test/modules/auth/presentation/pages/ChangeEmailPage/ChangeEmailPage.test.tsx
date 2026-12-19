import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { meKeys } from '@/data/queries/me-keys';
import { meRepository } from '@/data/repository/me-repository';
import { emailChangeDatasource } from '@/modules/auth/data/datasource/email-change-datasource';
import { CHANGE_EMAIL_TITLE, ChangeEmailPage } from '@/modules/auth/presentation/pages/ChangeEmailPage/ChangeEmailPage';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser } from '@/test/support/session';

vi.mock('@/modules/auth/data/datasource/email-change-datasource');

function renderPage(client = createTestClient()) {
  renderWithProviders(
    <Routes>
      <Route path="/conta/email" element={<ChangeEmailPage />} />
    </Routes>,
    { route: '/conta/email', client },
  );
}

describe('ChangeEmailPage', () => {
  it('um h1 "Alterar e-mail", o e-mail atual, a dica e os campos; nenhuma requisicao ao abrir', () => {
    renderPage();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: CHANGE_EMAIL_TITLE })).toBeInTheDocument();
    expect(document.title).toContain(CHANGE_EMAIL_TITLE);
    expect(screen.getByText('E-mail atual:')).toHaveTextContent('E-mail atual: cliente@petapp.local');
    expect(screen.getByLabelText('Novo e-mail')).toHaveAccessibleDescription(
      'Enviaremos um código para o novo e-mail. O atual continua valendo até você confirmar.',
    );
    expect(screen.getByLabelText('Senha atual')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: CHANGE_EMAIL_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar código' })).toHaveAttribute('type', 'submit');
    expect(emailChangeDatasource.request).not.toHaveBeenCalled();
  });

  it('sem /me ainda: carregando; erro: ErrorState com "Tentar novamente" que busca de novo', async () => {
    const client = createTestClient();
    client.removeQueries({ queryKey: meKeys.all });
    const get = vi.spyOn(meRepository, 'get').mockRejectedValueOnce(new Error('falha')).mockResolvedValue(customerUser);

    renderPage(client);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando sua conta');
    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByLabelText('Novo e-mail')).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
    get.mockRestore();
  });
});
