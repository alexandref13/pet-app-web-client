import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ErrorState } from '@/shared/components/ErrorState/ErrorState';

describe('ErrorState', () => {
  it('deve anunciar a mensagem e chamar onRetry', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Sem conexão." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Sem conexão.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('deve omitir o botao sem onRetry', () => {
    render(<ErrorState />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
