import { readFileSync } from 'node:fs';

import { render, screen, within } from '@testing-library/react';

import { Stepper } from '@/shared/components/Stepper/Stepper';

const STEPS = ['Pet e profissional', 'Data e horário', 'Confirmar'];

describe('Stepper', () => {
  it('uma lista ordenada com aria-current="step" no atual e "concluida" nos feitos', () => {
    render(<Stepper label="Etapas do agendamento" steps={STEPS} current={2} doneSuffix="concluída" />);

    const list = screen.getByRole('list', { name: 'Etapas do agendamento' });
    const items = within(list).getAllByRole('listitem');
    expect(list.tagName).toBe('OL');
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(items[0]).toHaveTextContent('Pet e profissional, concluída');
    expect(items[2]).toHaveTextContent(/^3Confirmar$/);
  });

  it('CSS: nomes visualmente ocultos no celular (tracos) e visiveis a partir de 768', () => {
    const css = readFileSync('src/shared/components/Stepper/Stepper.module.css', 'utf8');
    const [base, md] = css.split('@media (min-width: 768px)');

    expect(base).toMatch(/\.label \{[^}]*clip: rect\(0, 0, 0, 0\)/);
    expect(base).toMatch(/\.marker \{\s*display: none;/);
    expect(md).toMatch(/\.label \{[^}]*position: static/);
    expect(md).toMatch(/\.marker \{[^}]*display: inline-flex/);
  });
});
