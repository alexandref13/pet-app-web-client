import { render, screen } from '@testing-library/react';

import { Loading } from '@/shared/components/Loading/Loading';

describe('Loading', () => {
  it('deve expor um status com o rotulo', () => {
    render(<Loading label="Carregando pets" />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando pets');
  });
});
