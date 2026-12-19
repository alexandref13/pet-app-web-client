import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { LoginPromptDialog } from '@/navigation/LoginPromptDialog';
import { useAccountGate } from '@/navigation/use-account-gate';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

const action = vi.fn();

// Página de exemplo: uma ação que pede conta (ex.: "Agendar")
function GatedPage() {
  const gate = useAccountGate();
  return (
    <>
      <p>{gate.isGuest ? 'visitante' : 'com conta'}</p>
      <button type="button" onClick={() => gate.requireAccount('booking', action)}>
        Agendar
      </button>
      <LoginPromptDialog {...gate.dialogProps} />
    </>
  );
}

function renderGate() {
  renderWithProviders(
    <Routes>
      <Route path="/explorar" element={<GatedPage />} />
      <Route path="/entrar" element={<LocationProbe />} />
      <Route path="/criar-conta" element={<LocationProbe />} />
    </Routes>,
    { route: '/explorar?q=banho' },
  );
}

const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;

describe('useAccountGate', () => {
  beforeEach(() => {
    action.mockReset();
  });

  it('com sessao roda a acao e nao abre o convite', async () => {
    useSessionStore.getState().setSession('access-1');
    renderGate();

    await userEvent.click(screen.getByRole('button', { name: 'Agendar' }));

    expect(action).toHaveBeenCalledTimes(1);
    expect(screen.getByText('com conta')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('visitante', () => {
    beforeEach(() => {
      useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
    });

    it('abre o convite com o motivo, sem rodar a acao', async () => {
      renderGate();

      await userEvent.click(screen.getByRole('button', { name: 'Agendar' }));

      expect(screen.getByRole('dialog', { name: LOGIN_PROMPT_TITLE })).toHaveAccessibleDescription(LOGIN_PROMPT_COPY.booking);
      expect(screen.getByRole('link', { name: 'Entrar' })).toHaveFocus();
      expect(action).not.toHaveBeenCalled();
      expect(screen.getByText('visitante')).toBeInTheDocument();
    });

    it.each([
      // O stub de <dialog> do jsdom não traduz Esc: o navegador entrega o evento cancel
      ['Esc', async () => void fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))],
      ['Agora não', async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Agora não' }))],
    ])('%s fecha e devolve o foco a quem abriu', async (_label, close) => {
      renderGate();
      const user = userEvent.setup();
      const opener = screen.getByRole('button', { name: 'Agendar' });
      await user.click(opener);

      await close(user);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
      expect(action).not.toHaveBeenCalled();
    });

    it.each([
      ['Entrar', '/entrar'],
      ['Criar conta', '/criar-conta'],
    ])('%s leva a pagina atual como origem', async (name, pathname) => {
      renderGate();
      await userEvent.click(screen.getByRole('button', { name: 'Agendar' }));

      await userEvent.click(screen.getByRole('link', { name }));

      expect(screen.getByTestId('pathname')).toHaveTextContent(pathname);
      expect(locationState()).toEqual({ from: '/explorar?q=banho' });
    });

    it('entrar em outra aba com o convite aberto fecha o convite; o proximo clique roda a acao', async () => {
      renderGate();
      await userEvent.click(screen.getByRole('button', { name: 'Agendar' }));

      act(() => useSessionStore.getState().setSession('access-1'));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Agendar' }));
      expect(action).toHaveBeenCalledTimes(1);
    });
  });
});
