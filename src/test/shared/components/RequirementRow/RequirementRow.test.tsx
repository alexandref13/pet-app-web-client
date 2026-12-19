import { readFileSync } from 'node:fs';

import { screen, within } from '@testing-library/react';

import { MailIcon } from '@/shared/components/Icon/icons';
import { RequirementRow } from '@/shared/components/RequirementRow/RequirementRow';
import { renderWithProviders } from '@/test/support/render-with-providers';

function renderRow(props: Partial<Parameters<typeof RequirementRow>[0]> = {}) {
  renderWithProviders(
    <ul>
      <RequirementRow
        title="Confirme seu e-mail"
        description="Digite o código que enviamos para o seu e-mail."
        statusLabel="Pendente"
        tone="pending"
        icon={<MailIcon />}
        action={{ to: '/confirmar-email', label: 'Verificar agora' }}
        {...props}
      />
    </ul>,
  );
  return screen.getByRole('listitem');
}

describe('RequirementRow', () => {
  it('item de lista com titulo, descricao, status em texto e o link descrito pelo titulo', () => {
    const row = renderRow();

    expect(row).toHaveTextContent('Confirme seu e-mail');
    expect(row).toHaveTextContent('Digite o código que enviamos para o seu e-mail.');
    expect(within(row).getByText('Pendente')).toBeInTheDocument();
    const link = within(row).getByRole('link', { name: 'Verificar agora' });
    expect(link).toHaveAttribute('href', '/confirmar-email');
    expect(link).toHaveAccessibleDescription('Confirme seu e-mail');
    expect(row.querySelector('.tile')).toHaveAttribute('aria-hidden', 'true');
    expect(row.querySelector('.tile')).toHaveClass('pending');
  });

  it('pronto: quadrado de sucesso e sem link', () => {
    const row = renderRow({ tone: 'done', statusLabel: 'Pronto', action: undefined });

    expect(row.querySelector('.tile')).toHaveClass('done');
    expect(within(row).getByText('Pronto')).toBeInTheDocument();
    expect(within(row).queryByRole('link')).not.toBeInTheDocument();
  });

  describe('CSS (mobile-first)', () => {
    const css = readFileSync('src/shared/components/RequirementRow/RequirementRow.module.css', 'utf8');
    const [phone, tablet] = css.split('@media (min-width: 768px)');

    it('< 768 o link quebra para a linha de baixo, na coluna do texto; ≥ 768 vai para a terceira coluna', () => {
      expect(phone).toMatch(/\.row \{[^}]*grid-template-columns: auto minmax\(0, 1fr\);/);
      expect(phone).toMatch(/\.action \{[^}]*grid-column: 2;/);
      expect(tablet).toMatch(/\.row \{[^}]*grid-template-columns: auto minmax\(0, 1fr\) auto;/);
      expect(tablet).toMatch(/\.action \{[^}]*grid-column: 3;[^}]*grid-row: 1;/);
    });

    it('texto longo quebra sem rolagem lateral', () => {
      expect(phone).toMatch(/\.text \{[^}]*min-width: 0;[^}]*overflow-wrap: break-word;/);
    });
  });
});
