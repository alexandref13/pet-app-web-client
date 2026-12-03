import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';

import { PhoneField } from '@/shared/components/PhoneField/PhoneField';

type Values = { phone: string };

function Harness({ onSubmit }: { onSubmit: (value: string) => void }) {
  const { register, handleSubmit } = useForm<Values>({ defaultValues: { phone: '' } });
  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values.phone))}>
      <PhoneField {...register('phone')} label="Telefone" hint="Fixo ou celular com DDD" />
      <button type="submit">Salvar</button>
    </form>
  );
}

function setup() {
  const submitted: string[] = [];
  const user = userEvent.setup();
  render(<Harness onSubmit={(value) => submitted.push(value)} />);
  return { user, input: screen.getByRole('textbox', { name: 'Telefone' }), submitted };
}

describe('PhoneField', () => {
  it('deve aplicar a mascara enquanto digita e entregar o texto mascarado ao RHF', async () => {
    const { user, input, submitted } = setup();

    await user.type(input, '11987654321');
    expect(input).toHaveValue('(11) 98765-4321');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(submitted.at(-1)).toBe('(11) 98765-4321');
  });

  it('deve normalizar um "+55" colado', async () => {
    const { user, input } = setup();

    await user.click(input);
    await user.paste('+55 11 98765-4321');

    expect(input).toHaveValue('(11) 98765-4321');
  });

  it('deve ligar a dica ao campo e apagar sem separador sobrando', async () => {
    const { user, input } = setup();

    expect(input).toHaveAccessibleDescription('Fixo ou celular com DDD');
    await user.type(input, '1133');
    expect(input).toHaveValue('(11) 33');
    await user.type(input, '{Backspace}{Backspace}{Backspace}');
    expect(input).toHaveValue('(1');
  });
});
