import { render, screen, within } from '@testing-library/react';

import {
  AUTH_ART_HEADLINE,
  AuthCard,
} from '@/modules/auth/presentation/components/AuthCard/AuthCard';

function renderCard() {
  return render(
    <AuthCard
      title="Entrar"
      subtitle="Subtítulo."
      footerLabel="Ainda não tem conta?"
      footer={<a href="/criar-conta">Criar conta</a>}
    >
      <form aria-label="formulário">
        <button type="submit">Entrar</button>
      </form>
    </AuthCard>,
  );
}

describe('AuthCard (layout 01 Entrar)', () => {
  it('tem um único <main>, e o h1 é o primeiro título da página', () => {
    renderCard();

    expect(screen.getAllByRole('main')).toHaveLength(1);
    const headings = screen.getAllByRole('heading');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Entrar');
    expect(headings[0].tagName).toBe('H1');
    expect(headings[0]).toHaveAttribute('id', 'page-title');
    expect(document.title).toBe('Entrar · Pet App');
  });

  it('ordem: h1, subtítulo, formulário, divisor "ou", rótulo, alternativa e só depois o painel laranja', () => {
    renderCard();
    const sequence = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByText('Subtítulo.'),
      screen.getByRole('form', { name: 'formulário' }),
      screen.getByText('ou'),
      screen.getByText('Ainda não tem conta?'),
      screen.getByRole('link', { name: 'Criar conta' }),
      screen.getByText(AUTH_ART_HEADLINE),
    ];

    for (let index = 1; index < sequence.length; index += 1) {
      expect(sequence[index - 1].compareDocumentPosition(sequence[index]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('o painel laranja não tem título nem nada focável (a chamada é um <p>)', () => {
    renderCard();
    const art = screen.getByText(AUTH_ART_HEADLINE).closest('.art') as HTMLElement;

    expect(screen.getByText(AUTH_ART_HEADLINE).tagName).toBe('P');
    expect(within(art).queryAllByRole('heading')).toEqual([]);
    expect(art.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(0);
    expect(within(art).getByText(`© ${new Date().getFullYear()} Pet App`)).toBeInTheDocument();
  });

  it('sem footer não há divisor', () => {
    render(
      <AuthCard title="Entrar">
        <p>x</p>
      </AuthCard>,
    );

    expect(screen.queryByText('ou')).not.toBeInTheDocument();
  });
});
