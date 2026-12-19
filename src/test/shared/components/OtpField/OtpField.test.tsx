import { readFileSync } from 'node:fs';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';

import { OtpField, type OtpFieldHandle } from '@/shared/components/OtpField/OtpField';

const LABEL = 'Código de verificação';

type HarnessProps = {
  initial?: string;
  onComplete?: (code: string) => void;
  error?: string;
  hint?: string;
};

function Harness({ initial = '', onComplete, error, hint }: HarnessProps) {
  const [value, setValue] = useState(initial);
  const ref = useRef<OtpFieldHandle>(null);
  return (
    <>
      <OtpField
        label={LABEL}
        value={value}
        onChange={setValue}
        onComplete={onComplete}
        error={error}
        hint={hint}
        ref={ref}
      />
      <span data-testid="value">{JSON.stringify(value)}</span>
      <button type="button" onClick={() => ref.current?.focus()}>
        Focar
      </button>
    </>
  );
}

function setup(props: HarnessProps = {}) {
  const user = userEvent.setup();
  render(<Harness {...props} />);
  const box = (position: number) => screen.getByRole('textbox', { name: `Dígito ${position} de 6` });
  const value = () => JSON.parse(screen.getByTestId('value').textContent ?? '""') as string;
  return { user, box, value };
}

describe('OtpField', () => {
  it('grupo com legenda visivel e 6 caixas rotuladas; so a 1a pede o codigo do SMS/e-mail', () => {
    const { box } = setup();

    expect(screen.getByRole('group', { name: LABEL })).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(6);
    expect(box(1)).toHaveAttribute('autocomplete', 'one-time-code');
    for (const position of [2, 3, 4, 5, 6]) expect(box(position)).toHaveAttribute('autocomplete', 'off');
    for (const position of [1, 2, 3, 4, 5, 6]) expect(box(position)).toHaveAttribute('inputmode', 'numeric');
  });

  it('digitar um digito avanca para a proxima caixa; letra nao entra', async () => {
    const { user, box, value } = setup();

    await user.click(box(1));
    await user.keyboard('1a2');

    expect(value()).toBe('12');
    expect(box(1)).toHaveValue('1');
    expect(box(2)).toHaveValue('2');
    expect(box(3)).toHaveFocus();
  });

  it('digitar por cima troca o digito da caixa', async () => {
    const { user, box, value } = setup({ initial: '123' });

    await user.click(box(2));
    await user.keyboard('9');

    expect(value()).toBe('193');
    expect(box(3)).toHaveFocus();
  });

  it('Backspace em caixa vazia volta e apaga a anterior; em caixa cheia apaga e fica', async () => {
    const { user, box, value } = setup();

    await user.click(box(1));
    await user.keyboard('12');
    await user.keyboard('{Backspace}');
    expect(value()).toBe('1');
    expect(box(2)).toHaveFocus();

    await user.click(box(1));
    await user.keyboard('{Backspace}');
    expect(value()).toBe('');
    expect(box(1)).toHaveFocus();
  });

  it('apagar uma caixa do meio deixa um buraco (o valor nao fecha 6 digitos)', async () => {
    const { user, box, value } = setup({ initial: '123456' });

    await user.click(box(3));
    await user.keyboard('{Delete}');

    expect(value()).toBe('12 456');
    expect(box(3)).toHaveValue('');
  });

  it('setas, Home e End movem entre as caixas', async () => {
    const { user, box } = setup();

    await user.click(box(3));
    await user.keyboard('{ArrowRight}');
    expect(box(4)).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(box(2)).toHaveFocus();
    await user.keyboard('{End}');
    expect(box(6)).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(box(6)).toHaveFocus();
    await user.keyboard('{Home}');
    expect(box(1)).toHaveFocus();
  });

  it('colar o codigo inteiro (com espacos e tracos) preenche todas as caixas, de qualquer caixa', async () => {
    const onComplete = vi.fn();
    const { user, box, value } = setup({ onComplete });

    await user.click(box(3));
    await user.paste(' 12-34 56 ');

    expect(value()).toBe('123456');
    expect(box(6)).toHaveFocus();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('colar parte do codigo preenche a partir da caixa e segue o foco', async () => {
    const { user, box, value } = setup();

    await user.click(box(1));
    await user.paste('78');

    expect(value()).toBe('78');
    expect(box(3)).toHaveFocus();
  });

  it('colar texto sem digito nao muda nada', async () => {
    const { user, box, value } = setup({ initial: '12' });

    await user.click(box(3));
    await user.paste('abc');

    expect(value()).toBe('12');
  });

  it('autopreenchimento do codigo inteiro na 1a caixa espalha os digitos', () => {
    const onComplete = vi.fn();
    const { box, value } = setup({ onComplete });

    fireEvent.change(box(1), { target: { value: '654321' } });

    expect(value()).toBe('654321');
    for (const [index, digit] of ['6', '5', '4', '3', '2', '1'].entries()) expect(box(index + 1)).toHaveValue(digit);
    expect(onComplete).toHaveBeenCalledWith('654321');
  });

  it('onComplete so na passagem de incompleto para completo', async () => {
    const onComplete = vi.fn();
    const { user, box } = setup({ onComplete });

    await user.click(box(1));
    await user.keyboard('12345');
    expect(onComplete).not.toHaveBeenCalled();
    await user.keyboard('6');
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Trocar um digito de um codigo ja completo nao envia de novo
    await user.click(box(3));
    await user.keyboard('9');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('erro: todas as caixas invalidas e ligadas a mensagem; o grupo descreve dica e erro', () => {
    const { box } = setup({ hint: 'Dica do código.', error: 'Código inválido ou expirado.' });

    for (const position of [1, 2, 3, 4, 5, 6]) {
      expect(box(position)).toHaveAttribute('aria-invalid', 'true');
      expect(box(position)).toHaveClass('invalid');
      expect(box(position)).toHaveAccessibleDescription('Código inválido ou expirado.');
    }
    expect(screen.getByRole('group', { name: LABEL })).toHaveAccessibleDescription(
      'Dica do código. Código inválido ou expirado.',
    );
  });

  it('sem erro as caixas nao ficam invalidas', () => {
    const { box } = setup();

    expect(box(1)).not.toHaveAttribute('aria-invalid');
    expect(box(1)).not.toHaveAccessibleDescription();
  });

  it('focus() do ref vai para a primeira caixa vazia, ou a primeira se todas estiverem cheias', async () => {
    const partial = setup({ initial: '12' });
    await partial.user.click(screen.getByRole('button', { name: 'Focar' }));
    expect(partial.box(3)).toHaveFocus();
  });

  it('focus() com o codigo completo vai para a primeira caixa', async () => {
    const { user, box } = setup({ initial: '123456' });

    await user.click(screen.getByRole('button', { name: 'Focar' }));

    expect(box(1)).toHaveFocus();
  });
});

// jsdom não aplica CSS: o encaixe a 320 px (AC) é lido do arquivo
describe('OtpField — CSS mobile-first', () => {
  const css = readFileSync('src/shared/components/OtpField/OtpField.module.css', 'utf8');
  const base = css.slice(0, css.indexOf('@media'));

  it('a 320 px as caixas encolhem juntas e o fieldset nao impoe largura minima', () => {
    expect(base).toMatch(/\.field \{[^}]*min-inline-size: 0;/);
    expect(base).toMatch(/\.boxes \{[^}]*grid-auto-columns: minmax\(0, var\(--otp-box-size\)\);/);
    expect(base).toMatch(/\.box \{[^}]*width: 100%;[^}]*min-width: 0;/);
    // Nenhuma largura fixa em px
    expect(css).not.toMatch(/(?:^|[\s;{])(?:min-)?width:\s*\d+px/);
  });

  it('celular: caixa de ate 48 px com altura de toque; >= 768 cresce para 56 px', () => {
    expect(base).toMatch(/--otp-box-size: var\(--field-height\);/);
    expect(base).toMatch(/\.box \{[^}]*min-height: var\(--otp-box-size\);/);
    const md = css.slice(css.indexOf('@media (min-width: 768px)'));
    expect(md).toMatch(/--otp-box-size: calc\(var\(--field-height\) \+ var\(--space-2\)\);/);
  });

  it('o atalho font nao perde os digitos tabulares', () => {
    expect(base).toMatch(/\.box \{[^}]*font: var\(--font-title\);[^}]*font-variant-numeric: tabular-nums;/);
  });
});
