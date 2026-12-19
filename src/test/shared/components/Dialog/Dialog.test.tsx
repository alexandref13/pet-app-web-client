import { readFileSync } from 'node:fs';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';

import { Dialog } from '@/shared/components/Dialog/Dialog';

// Como o navegador: o elemento já fechou (open removido) quando o evento 'close' chega
function nativeClose(dialog: HTMLElement): void {
  (dialog as HTMLDialogElement).close();
  fireEvent(dialog, new Event('close'));
}

type Overrides = Partial<Parameters<typeof Dialog>[0]>;

function Harness({ onClose, ...overrides }: Overrides) {
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const afterRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        abrir
      </button>
      <button type="button" ref={afterRef}>
        depois
      </button>
      <Dialog
        isOpen={isOpen}
        title="Meu diálogo"
        initialFocusRef={inputRef}
        onClose={() => {
          onClose?.();
          setIsOpen(false);
        }}
        {...overrides}
      >
        <input ref={inputRef} aria-label="campo" />
        <button type="button">ok</button>
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('nao deve renderizar o conteudo quando fechado', () => {
    render(<Harness />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'campo' })).not.toBeInTheDocument();
  });

  it('deve abrir com nome acessivel e foco no campo inicial', async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));

    expect(screen.getByRole('dialog', { name: 'Meu diálogo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meu diálogo' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'campo' })).toHaveFocus();
  });

  it('deve chamar onClose no evento cancel (Esc) sem fechar sozinho e devolver o foco a quem abriu', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'abrir' });
    await userEvent.click(opener);
    opener.focus();
    const event = new Event('cancel', { cancelable: true });

    fireEvent(screen.getByRole('dialog'), event);

    expect(event.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('nao deve fechar com Esc enquanto o fechamento esta bloqueado', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} isCloseBlocked />);
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('close nativo enquanto bloqueado reabre o dialogo em vez de divergir do estado', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} isCloseBlocked />);
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');

    nativeClose(screen.getByRole('dialog'));

    expect(showModal).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    showModal.mockRestore();
  });

  it('o showModal forcado devolve o foco ao ultimo elemento focado no dialogo', async () => {
    render(<Harness isCloseBlocked />);
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
    await userEvent.click(screen.getByRole('button', { name: 'ok' }));
    screen.getByRole('textbox', { name: 'campo' }).focus();
    screen.getByRole('button', { name: 'ok' }).focus();
    (document.activeElement as HTMLElement).blur();

    nativeClose(screen.getByRole('dialog'));

    expect(screen.getByRole('button', { name: 'ok' })).toHaveFocus();
  });

  it('close assíncrono de um fechamento anterior (elemento reaberto) não fecha o diálogo', () => {
    const onClose = vi.fn();
    render(<Dialog isOpen title="Aberto desde o início" onClose={onClose}>conteúdo</Dialog>);
    const dialog = screen.getByRole('dialog') as HTMLDialogElement;

    // StrictMode / troca de diálogo: close() + showModal() e só depois o evento 'close' do fechamento antigo
    dialog.close();
    dialog.showModal();
    fireEvent(dialog, new Event('close'));

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
  });

  it('close de verdade (elemento fechado) ainda avisa o pai', () => {
    const onClose = vi.fn();
    render(<Dialog isOpen title="Aberto desde o início" onClose={onClose}>conteúdo</Dialog>);

    nativeClose(screen.getByRole('dialog', { hidden: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('close nativo sem bloqueio avisa o pai', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));

    nativeClose(screen.getByRole('dialog'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('deve mandar o foco para focusAfterCloseRef ao fechar', async () => {
    function WithTarget() {
      const targetRef = useRef<HTMLButtonElement>(null);
      const [isOpen, setIsOpen] = useState(true);
      return (
        <>
          <button type="button" ref={targetRef}>
            alvo
          </button>
          <Dialog isOpen={isOpen} title="T" focusAfterCloseRef={targetRef} onClose={() => setIsOpen(false)}>
            <button type="button" onClick={() => setIsOpen(false)}>
              fechar
            </button>
          </Dialog>
        </>
      );
    }
    render(<WithTarget />);

    await userEvent.click(screen.getByRole('button', { name: 'fechar' }));

    expect(screen.getByRole('button', { name: 'alvo' })).toHaveFocus();
  });

  it('deve usar o titulo como alvo de foco quando recebe titleRef', () => {
    function WithTitle() {
      const titleRef = useRef<HTMLHeadingElement>(null);
      return (
        <Dialog isOpen title="Sucesso" titleRef={titleRef} onClose={vi.fn()}>
          <p>x</p>
        </Dialog>
      );
    }
    render(<WithTitle />);

    expect(screen.getByRole('heading', { level: 2, name: 'Sucesso' })).toHaveAttribute('tabindex', '-1');
  });

  it('AC25 variant padrao nao usa a classe drawer; variant="drawer" so a acrescenta', async () => {
    const { unmount } = render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
    expect(screen.getByRole('dialog')).toHaveClass('dialog');
    expect(screen.getByRole('dialog')).not.toHaveClass('drawer');
    unmount();

    render(<Harness variant="drawer" />);
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
    expect(screen.getByRole('dialog')).toHaveClass('dialog', 'drawer');
  });

  describe('WEB-018: clique no fundo (closeOnBackdropClick)', () => {
    // O jsdom não tem layout: a caixa é simulada para separar "fora" (fundo escurecido) de "dentro" (preenchimento)
    function boxAt(dialog: HTMLElement): void {
      dialog.getBoundingClientRect = () =>
        ({ left: 100, right: 300, top: 50, bottom: 250, width: 200, height: 200, x: 100, y: 50 }) as DOMRect;
    }

    it('fecha com o clique fora da caixa', async () => {
      const onClose = vi.fn();
      render(<Harness closeOnBackdropClick onClose={onClose} />);
      await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
      const dialog = screen.getByRole('dialog');
      boxAt(dialog);

      fireEvent.click(dialog, { clientX: 10, clientY: 10 });

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('não fecha com o clique no preenchimento da própria caixa nem em um filho', async () => {
      const onClose = vi.fn();
      render(<Harness closeOnBackdropClick onClose={onClose} />);
      await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
      const dialog = screen.getByRole('dialog');
      boxAt(dialog);

      fireEvent.click(dialog, { clientX: 150, clientY: 100 });
      fireEvent.click(screen.getByRole('button', { name: 'ok' }), { clientX: 10, clientY: 10 });

      expect(onClose).not.toHaveBeenCalled();
    });

    it('sem a opção (padrão), o clique fora não fecha; ocupado, também não', async () => {
      const onClose = vi.fn();
      const { unmount } = render(<Harness onClose={onClose} />);
      await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
      boxAt(screen.getByRole('dialog'));
      fireEvent.click(screen.getByRole('dialog'), { clientX: 10, clientY: 10 });
      unmount();

      render(<Harness closeOnBackdropClick isCloseBlocked onClose={onClose} />);
      await userEvent.click(screen.getByRole('button', { name: 'abrir' }));
      boxAt(screen.getByRole('dialog'));
      fireEvent.click(screen.getByRole('dialog'), { clientX: 10, clientY: 10 });

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('AC25 dialogo aninhado', () => {
    function Nested({ onClose }: { onClose: () => void }) {
      return (
        <Dialog isOpen title="Gaveta" onClose={onClose}>
          {/* Com onCancel/onClose o React escuta o filho e propaga o evento sintético pela árvore (como o ConfirmDialog) */}
          <dialog open aria-label="Filho" data-testid="child" onCancel={() => {}} onClose={() => {}}>
            <button type="button">dentro</button>
          </dialog>
        </Dialog>
      );
    }

    it('cancel e close do dialogo filho nao fecham o externo', () => {
      const onClose = vi.fn();
      render(<Nested onClose={onClose} />);
      const child = screen.getByTestId('child');

      const cancel = new Event('cancel', { cancelable: true });
      fireEvent(child, cancel);
      fireEvent(child, new Event('close'));

      expect(onClose).not.toHaveBeenCalled();
      expect(cancel.defaultPrevented).toBe(false);
    });

    it('o cancel e o close do proprio dialogo continuam fechando', () => {
      const onClose = vi.fn();
      render(<Nested onClose={onClose} />);
      const dialog = screen.getByRole('dialog', { name: 'Gaveta', hidden: true });

      fireEvent(dialog, new Event('cancel', { cancelable: true }));
      expect(onClose).toHaveBeenCalledTimes(1);
      nativeClose(dialog);
      expect(onClose).toHaveBeenCalledTimes(2);
    });
  });
});

// WC-016: folha inferior < 768 que vira a caixa centralizada ≥ 768
describe('Dialog variant="sheet"', () => {
  it('usa só a classe sheet, liga o titulo e a descricao', () => {
    render(
      <Dialog isOpen title="Meu diálogo" variant="sheet" descriptionId="desc" onClose={vi.fn()}>
        <p id="desc">Mensagem</p>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Meu diálogo' });
    expect(dialog).toHaveClass('sheet');
    expect(dialog).not.toHaveClass('dialog');
    expect(dialog).not.toHaveClass('drawer');
    expect(dialog).toHaveAccessibleDescription('Mensagem');
  });

  it('sem descriptionId nao ha aria-describedby', async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole('button', { name: 'abrir' }));

    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
  });

  // jsdom não aplica CSS: lido do arquivo
  describe('CSS por largura', () => {
    const css = readFileSync('src/shared/components/Dialog/Dialog.module.css', 'utf8');
    const sheetBase = css.slice(css.indexOf('.sheet {'), css.indexOf('@media (min-width: 768px)'));
    const tablet = css.slice(css.indexOf('@media (min-width: 768px)'));

    it('< 768 (320 px): largura toda, encostada embaixo, rola por dentro e respeita a área segura', () => {
      expect(sheetBase).toMatch(/\.sheet \{[^}]*width: 100%;[^}]*max-width: 100%;[^}]*max-height: 90dvh;[^}]*margin: auto 0 0;/);
      expect(sheetBase).toMatch(/padding: [^;]*env\(safe-area-inset-bottom\)/);
      expect(sheetBase).toMatch(/overflow-y: auto;/);
      expect(sheetBase).toMatch(/border-radius: var\(--radius-xl\) var\(--radius-xl\) 0 0;/);
    });

    it('≥ 768: caixa centralizada com largura máxima', () => {
      expect(tablet).toMatch(/\.sheet \{[^}]*width: min\(var\(--dialog-form-width\)[^}]*margin: auto;/);
    });
  });
});
