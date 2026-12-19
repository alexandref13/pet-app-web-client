import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { emailChangeDatasource } from '@/modules/auth/data/datasource/email-change-datasource';
import {
  CHANGE_EMAIL_CODE_TITLE,
  ChangeEmailCodePage,
} from '@/modules/auth/presentation/pages/ChangeEmailCodePage/ChangeEmailCodePage';
import { ChangeEmailPage } from '@/modules/auth/presentation/pages/ChangeEmailPage/ChangeEmailPage';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/auth/data/datasource/email-change-datasource');

const NOTICE = 'Se o e-mail estiver disponível, enviaremos um código para ele.';

function renderPage(state?: unknown) {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/conta/email" element={<ChangeEmailPage />} />
        <Route path="/conta/email/codigo" element={<ChangeEmailCodePage />} />
      </Routes>
      <LocationProbe />
    </>,
    { route: { pathname: '/conta/email/codigo', state } },
  );
}

describe('ChangeEmailCodePage', () => {
  it('um h1, o novo e-mail, o aviso do 202, as 6 caixas e as acoes', () => {
    renderPage({ newEmail: 'nova@petapp.local', notice: NOTICE });

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: CHANGE_EMAIL_CODE_TITLE })).toBeInTheDocument();
    expect(screen.getByText('nova@petapp.local').closest('p')).toHaveTextContent(
      'Enviamos um código de 6 dígitos para nova@petapp.local.',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(NOTICE);
    expect(screen.getAllByRole('textbox', { name: /^Dígito \d de 6$/ })).toHaveLength(6);
    expect(screen.getByRole('textbox', { name: 'Dígito 1 de 6' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Usar outro e-mail' })).toHaveAttribute('href', '/conta/email');
  });

  it.each([undefined, null, { notice: NOTICE }, { newEmail: '' }])(
    'aberta sem o novo e-mail (%j): volta para o passo 1 sem requisicao',
    async (state) => {
      renderPage(state);

      expect(await screen.findByRole('heading', { level: 1, name: 'Alterar e-mail' })).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta\/email$/);
      expect(emailChangeDatasource.confirm).not.toHaveBeenCalled();
      expect(emailChangeDatasource.resend).not.toHaveBeenCalled();
    },
  );

  it('"Usar outro e-mail": passo 1 com o novo e-mail preenchido e a senha vazia (estado limpo depois)', async () => {
    renderPage({ newEmail: 'nova@petapp.local', notice: NOTICE });

    await userEvent.click(screen.getByRole('link', { name: 'Usar outro e-mail' }));

    expect(await screen.findByLabelText('Novo e-mail')).toHaveValue('nova@petapp.local');
    expect(screen.getByLabelText('Senha atual')).toHaveValue('');
    expect(screen.getByLabelText('Novo e-mail')).toHaveFocus();
    await waitFor(() => expect(screen.getByTestId('location-state')).toHaveTextContent('null'));
    expect(emailChangeDatasource.request).not.toHaveBeenCalled();
  });
});
