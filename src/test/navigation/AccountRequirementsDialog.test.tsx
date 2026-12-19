import { readFileSync } from 'node:fs';

import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { AccountRequirementsDialog, type AccountRequirementsDialogProps } from '@/navigation/AccountRequirementsDialog';
import type { AccountRequirement, ServerRequirement } from '@/shared/helpers/account-requirements';
import {
  CONTINUE_DISABLED_HINT,
  toRequirementsChecklistView,
} from '@/shared/helpers/account-requirements-view';
import { renderWithProviders } from '@/test/support/render-with-providers';

type ViewInput = { items?: AccountRequirement[]; others?: ServerRequirement[]; missingNow?: AccountRequirement[] };

function makeProps({ items = ['email', 'pet'], others = [], missingNow = ['email', 'pet'] }: ViewInput = {}) {
  const { view, canContinue } = toRequirementsChecklistView({
    action: 'booking',
    items,
    others,
    status: { missingNow, hasData: true, dataUpdatedAt: 1 },
  });
  const props: AccountRequirementsDialogProps = {
    isOpen: true,
    view,
    canContinue,
    announcement: '',
    refreshErrorMessage: null,
    onReload: vi.fn(),
    onContinue: vi.fn(),
    onDismiss: vi.fn(),
    rowLinks: {
      email: { to: '/confirmar-email', onClick: vi.fn() },
      pet: { to: '/pets/novo', onClick: vi.fn() },
    },
  };
  return props;
}

function renderDialog(props = makeProps()) {
  renderWithProviders(<AccountRequirementsDialog {...props} />);
  return props;
}

const dialog = () => screen.getByRole('dialog', { name: 'Falta pouco para agendar' });

describe('AccountRequirementsDialog', () => {
  it('dialogo nomeado pelo h2 (com o foco) e descrito pelo resumo; folha < 768', () => {
    renderDialog();

    expect(dialog()).toHaveAccessibleDescription('2 itens pendentes');
    expect(dialog()).toHaveClass('sheet');
    const heading = within(dialog()).getByRole('heading', { level: 2, name: 'Falta pouco para agendar' });
    expect(heading).toHaveFocus();
    // Classe do Dialog + a do checklist (reserva o espaço do X ≥ 768)
    expect(heading).toHaveClass('title');
    expect(heading.className.split(' ')).toHaveLength(2);
    expect(within(dialog()).getByText('Resolva tudo de uma vez e volte para continuar o agendamento.')).toBeInTheDocument();
  });

  it('linhas numa lista, status em texto, icones escondidos e o link descrito pelo titulo da linha', () => {
    renderDialog();
    const items = within(within(dialog()).getByRole('list')).getAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Confirme seu e-mail');
    expect(within(items[0]).getByText('Pendente')).toBeInTheDocument();
    for (const svg of dialog().querySelectorAll('svg')) {
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    const verify = within(items[0]).getByRole('link', { name: 'Verificar agora' });
    expect(verify).toHaveAttribute('href', '/confirmar-email');
    expect(verify).toHaveAccessibleDescription('Confirme seu e-mail');
    expect(within(items[1]).getByRole('link', { name: 'Cadastrar pet' })).toHaveAttribute('href', '/pets/novo');
  });

  it('linha pronta mostra Pronto sem link; linha do servidor mostra a mensagem, Pendente e nenhum link', () => {
    renderDialog(
      makeProps({ items: ['email'], others: [{ field: 'addresses', message: 'Cadastre um endereço de entrega.' }], missingNow: [] }),
    );
    const [emailRow, serverRow] = within(dialog()).getAllByRole('listitem');

    expect(within(emailRow).getByText('Pronto')).toBeInTheDocument();
    expect(within(emailRow).queryByRole('link')).not.toBeInTheDocument();
    expect(serverRow).toHaveTextContent('Cadastre um endereço de entrega.');
    expect(within(serverRow).getByText('Pendente')).toBeInTheDocument();
    expect(within(serverRow).queryByRole('link')).not.toBeInTheDocument();
    expect(within(dialog()).getByRole('button', { name: 'Tentar novamente' })).not.toHaveAttribute('aria-disabled');
    expect(within(dialog()).getByText('Se você já resolveu os itens acima, tente novamente.')).toBeInTheDocument();
  });

  it('com item pendente, Continuar fica aria-disabled, descrito pela dica e nao faz nada', async () => {
    const props = renderDialog();
    const continueButton = within(dialog()).getByRole('button', { name: 'Continuar' });

    expect(continueButton).toHaveAttribute('aria-disabled', 'true');
    expect(continueButton).not.toBeDisabled();
    expect(continueButton).toHaveAccessibleDescription(CONTINUE_DISABLED_HINT);
    await userEvent.click(continueButton);
    expect(props.onContinue).not.toHaveBeenCalled();
  });

  it('com tudo pronto, Continuar chama onContinue', async () => {
    const props = renderDialog(makeProps({ missingNow: [] }));
    const continueButton = within(dialog()).getByRole('button', { name: 'Continuar' });

    expect(continueButton).not.toHaveAttribute('aria-disabled');
    expect(continueButton).not.toHaveAccessibleDescription();
    await userEvent.click(continueButton);
    expect(props.onContinue).toHaveBeenCalledTimes(1);
  });

  it('regiao viva sempre montada (vazia) recebe o anuncio no mesmo no', async () => {
    const props = makeProps();
    function AnnouncingHost() {
      const [announcement, setAnnouncement] = useState('');
      return (
        <>
          <AccountRequirementsDialog {...props} announcement={announcement} />
          <button type="button" onClick={() => setAnnouncement('1 item pendente')}>
            Anunciar
          </button>
        </>
      );
    }
    renderWithProviders(<AnnouncingHost />);
    const status = within(dialog()).getByRole('status');
    expect(status).toHaveTextContent('');

    fireEvent.click(screen.getByRole('button', { name: 'Anunciar', hidden: true }));

    expect(within(dialog()).getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('1 item pendente');
  });

  it('falha do /me sem dado: alerta com a mensagem e Recarregar dados; as linhas continuam usaveis', async () => {
    const props = renderDialog({ ...makeProps(), refreshErrorMessage: 'Sem conexão com a internet.' });

    expect(within(dialog()).getByRole('alert')).toHaveTextContent('Sem conexão com a internet.');
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Recarregar dados' }));
    expect(props.onReload).toHaveBeenCalledTimes(1);
    expect(within(dialog()).getByRole('link', { name: 'Verificar agora' })).toBeInTheDocument();
  });

  it('ordem de Tab: linhas → primario → Agora nao (→ X, que so aparece ≥ 768)', async () => {
    renderDialog();
    const user = userEvent.setup();
    const order: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      await user.tab();
      order.push(document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '');
    }
    expect(order).toEqual(['Verificar agora', 'Cadastrar pet', 'Continuar', 'Agora não', 'Fechar']);
  });

  function Host({ props }: { props: AccountRequirementsDialogProps }) {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setIsOpen(true)}>
          Abrir
        </button>
        <AccountRequirementsDialog
          {...props}
          isOpen={isOpen}
          onDismiss={() => {
            setIsOpen(false);
            props.onDismiss();
          }}
        />
      </>
    );
  }

  it.each([
    // O stub de <dialog> do jsdom não traduz Esc: o navegador entrega o evento cancel
    ['Esc', async () => void fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))],
    ['Agora não', async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Agora não' }))],
    ['X', async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Fechar' }))],
  ])('%s chama onDismiss e o foco volta a quem abriu', async (_label, close) => {
    const props = makeProps();
    renderWithProviders(<Host props={props} />);
    const user = userEvent.setup();
    const opener = screen.getByRole('button', { name: 'Abrir' });
    await user.click(opener);
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();

    await close(user);

    expect(props.onDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  describe('CSS (mobile-first)', () => {
    const css = readFileSync('src/navigation/AccountRequirementsDialog.module.css', 'utf8');
    const [phone, tablet] = css.split('@media (min-width: 768px)');

    it('X escondido < 768 e visivel ≥ 768 com alvo de 44 px', () => {
      expect(phone).toMatch(/\.close \{\s*display: none;\s*\}/);
      expect(tablet).toMatch(/\.close \{[^}]*display: inline-flex;[^}]*min-width: var\(--touch-target\);[^}]*min-height: var\(--touch-target\);/);
      expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
    });

    it('≥ 768 o titulo reserva o espaco do X (44 px + 12 da borda, menos os 24 do respiro, mais 8 de vao)', () => {
      expect(phone).not.toMatch(/\.title \{/);
      expect(tablet).toMatch(
        /\.title \{\s*padding-inline-end: calc\(var\(--touch-target\) \+ var\(--space-3\) - var\(--space-lg\) \+ var\(--space-2\)\);\s*\}/,
      );
      expect(tablet).toMatch(/\.close \{[^}]*inset-inline-end: var\(--space-3\);/);
    });

    it('botoes empilhados na largura toda < 768; em linha ≥ 768', () => {
      expect(phone).toMatch(/\.actions \{[^}]*flex-direction: column;[^}]*align-items: stretch;/);
      expect(tablet).toMatch(/\.actions \{[^}]*flex-direction: row;/);
    });
  });
});
