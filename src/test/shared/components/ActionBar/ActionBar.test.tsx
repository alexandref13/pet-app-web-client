import { readFileSync } from 'node:fs';

import { render, screen } from '@testing-library/react';

import { ActionBar } from '@/shared/components/ActionBar/ActionBar';

describe('ActionBar', () => {
  it('mostra o resumo e a acao; hideFromDesktop liga a classe que some a partir de 1024', () => {
    const { container } = render(
      <ActionBar hideFromDesktop summary={<span>R$ 54,90</span>} action={<button type="button">Continuar</button>} />,
    );

    expect(screen.getByText('R$ 54,90')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    expect(container.firstChild).toHaveClass('hideFromDesktop');
  });

  it('CSS: sticky no pe com a area segura; some a partir de 1024', () => {
    const css = readFileSync('src/shared/components/ActionBar/ActionBar.module.css', 'utf8');
    const [base, lg] = css.split('@media (min-width: 1024px)');

    expect(base).toMatch(/\.bar \{[^}]*position: sticky;[^}]*bottom: 0;/);
    expect(base).toMatch(/padding-bottom: calc\(var\(--space-3\) \+ env\(safe-area-inset-bottom\)\)/);
    expect(lg).toMatch(/\.hideFromDesktop \{\s*display: none;/);
  });
});
