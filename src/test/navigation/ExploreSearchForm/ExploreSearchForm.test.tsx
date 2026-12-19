import { readFileSync } from 'node:fs';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ExploreSearchForm, type ExploreSearchVariant } from '@/navigation/ExploreSearchForm/ExploreSearchForm';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

function renderForm(variant: ExploreSearchVariant) {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/" element={<ExploreSearchForm variant={variant} />} />
        <Route path="/explorar" element={<h1>Explorar</h1>} />
      </Routes>
      <LocationProbe />
    </>,
  );
}

const form = () => screen.getByRole('search', { name: 'Buscar pet shop' });
const css = readFileSync('src/navigation/ExploreSearchForm/ExploreSearchForm.module.css', 'utf8');
const split = (width: number) => {
  const index = css.indexOf(`@media (min-width: ${width}px)`);
  return [css.slice(0, index), css.slice(index)] as const;
};

describe('ExploreSearchForm', () => {
  it.each(['header', 'hero'] as const)('%s: Enter abre Explorar com o termo aparado e cortado no limite', async (variant) => {
    renderForm(variant);
    const user = userEvent.setup();
    const field = within(form()).getByRole('searchbox', { name: 'Buscar pet shop' });

    expect(field).toHaveAttribute('maxlength', '120');
    await user.type(field, '  pet shop amigo {Enter}');

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/explorar$/);
    expect(screen.getByTestId('search')).toHaveTextContent(/^\?busca=pet\+shop\+amigo$/);
  });

  it('hero: "Buscar" em branco abre Explorar sem busca', async () => {
    renderForm('hero');
    const user = userEvent.setup();

    await user.type(within(form()).getByRole('searchbox'), '   ');
    await user.click(within(form()).getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    expect(screen.getByTestId('search')).toBeEmptyDOMElement();
  });

  it('o botão se chama "Buscar" (texto, não aria-label); o ícone é decorativo', () => {
    renderForm('hero');

    const button = within(form()).getByRole('button', { name: 'Buscar' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).not.toHaveAttribute('aria-label');
    expect(within(button).getByText('Buscar')).toHaveClass('submitLabel');
    expect(form().querySelectorAll('svg').length).toBeGreaterThan(0);
    form()
      .querySelectorAll('svg')
      .forEach((icon) => expect(icon.closest('[aria-hidden="true"]')).not.toBeNull());
  });

  it.each([
    ['header', 'inHeader'],
    ['hero', 'inHero'],
  ] as const)('%s: classe da variante %s', (variant, className) => {
    renderForm(variant);

    expect(form()).toHaveClass('search', className);
  });

  it('CSS: cabeçalho só ≥ 1024; Início em toda largura, texto "Buscar" visível e botão primário só ≥ 768', () => {
    const [base, md] = split(768);
    const lg = split(1024)[1];

    expect(base).toMatch(/\.inHeader \{\s*display: none;/);
    expect(base).not.toMatch(/\.inHero \{[^}]*display: none/);
    expect(base).toMatch(/\.inHero \{[^}]*width: 100%;/);
    expect(base).toMatch(/\.submitLabel \{\s*position: absolute;/);
    expect(base).toMatch(/\.inHero \.submit \{[^}]*width: var\(--touch-target\);[^}]*height: var\(--touch-target\);/);
    expect(md).toMatch(/\.inHero \.submitLabel \{\s*position: static;/);
    expect(md).toMatch(/\.inHero \.submit \{[^}]*background: var\(--color-primary\);/);
    expect(lg).toMatch(/\.inHeader \{\s*display: flex;/);
  });
});
