import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ThemeControl } from '@/shared/components/ThemeControl/ThemeControl';

// O diálogo é um chunk lazy: o import falha como um 404 depois de um deploy
vi.mock('@/shared/components/ThemeControl/ThemeDialog', () => {
  throw new Error('chunk indisponivel');
});

describe('ThemeControl com o chunk do diálogo indisponível', () => {
  it('nada quebra: o botão continua, o diálogo só não abre e o foco fica no botão', async () => {
    const user = userEvent.setup();
    render(
      <>
        <ThemeControl preference="system" onChange={vi.fn()} />
        <p>conteúdo</p>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Tema: Sistema' });

    // O React 19 só expõe a falha do chunk lazy depois de ~300 ms: espera passar e confere que nada subiu
    const uncaught = vi.fn();
    window.addEventListener('error', uncaught);
    try {
      await user.click(button);
      await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
      expect(uncaught).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('error', uncaught);
    }

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(screen.getByText('conteúdo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tema: Sistema' })).toBeInTheDocument();
  });
});
