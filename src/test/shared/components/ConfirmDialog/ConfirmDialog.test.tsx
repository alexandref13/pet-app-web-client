import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';

type Overrides = Partial<Parameters<typeof ConfirmDialog>[0]>;

function renderDialog(overrides: Overrides = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      isOpen
      title="Sair do painel?"
      description="Você precisará entrar de novo."
      confirmLabel="Sair"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...overrides}
    />,
  );
  return { onConfirm, onCancel };
}

describe('ConfirmDialog', () => {
  it('nao deve expor o dialogo quando fechado', () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deve abrir com nome, descricao e foco em Cancelar', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Sair do painel?' });
    expect(dialog).toHaveAccessibleDescription('Você precisará entrar de novo.');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('deve acionar cancelar e confirmar', async () => {
    const { onCancel, onConfirm } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('deve tratar o evento cancel (Esc) como cancelar, sem fechar sozinho', () => {
    const { onCancel } = renderDialog();
    const event = new Event('cancel', { cancelable: true });

    fireEvent(screen.getByRole('dialog'), event);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('deve devolver o foco a quem abriu ao fechar', async () => {
    function Harness() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            Abrir
          </button>
          <ConfirmDialog isOpen={isOpen} title="Título" confirmLabel="Ok" onConfirm={vi.fn()} onCancel={() => setIsOpen(false)} />
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Abrir' });

    await userEvent.click(opener);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(opener).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deve marcar a confirmacao como ocupada', () => {
    renderDialog({ isConfirming: true });

    expect(screen.getByRole('button', { name: 'Sair' })).toHaveAttribute('aria-busy', 'true');
  });

  it('deve levar o foco ao focusAfterCloseRef quando definido, senao a quem abriu', async () => {
    const targetRef: { current: HTMLElement | null } = { current: null };
    function Harness() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            Abrir
          </button>
          <button
            type="button"
            ref={(element) => {
              targetRef.current = element;
            }}
          >
            Alvo
          </button>
          <ConfirmDialog
            isOpen={isOpen}
            title="Título"
            confirmLabel="Ok"
            focusAfterCloseRef={targetRef}
            onConfirm={() => setIsOpen(false)}
            onCancel={() => setIsOpen(false)}
          />
        </>
      );
    }
    render(<Harness />);

    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ok' }));

    expect(screen.getByRole('button', { name: 'Alvo' })).toHaveFocus();
  });

  it('deve voltar a quem abriu quando o focusAfterCloseRef esta vazio', async () => {
    const emptyRef = { current: null };
    function Harness() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            Abrir
          </button>
          <ConfirmDialog
            isOpen={isOpen}
            title="Título"
            confirmLabel="Ok"
            focusAfterCloseRef={emptyRef}
            onConfirm={vi.fn()}
            onCancel={() => setIsOpen(false)}
          />
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Abrir' });

    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(opener).toHaveFocus();
  });

  it('deve tratar o evento close nativo com o dialogo ainda aberto como cancelar', () => {
    const { onCancel } = renderDialog();

    fireEvent(screen.getByRole('dialog'), new Event('close'));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('nao deve cancelar de novo no evento close quando o pai ja fechou', () => {
    const onCancel = vi.fn();
    const { rerender } = render(
      <ConfirmDialog isOpen title="T" confirmLabel="Ok" onConfirm={vi.fn()} onCancel={onCancel} />,
    );
    rerender(<ConfirmDialog isOpen={false} title="T" confirmLabel="Ok" onConfirm={vi.fn()} onCancel={onCancel} />);

    fireEvent(document.querySelector('dialog') as HTMLDialogElement, new Event('close'));

    expect(onCancel).not.toHaveBeenCalled();
  });
});
