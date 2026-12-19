import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ZipCodeField } from '@/shared/components/ZipCodeField/ZipCodeField';

describe('ZipCodeField', () => {
  it('mascara 00000-000 ao digitar ou colar e repassa o onChange', async () => {
    const onChange = vi.fn();
    render(<ZipCodeField label="CEP" onChange={onChange} error="Informe o CEP." />);
    const input = screen.getByLabelText('CEP');

    await userEvent.type(input, '01310a100');
    expect(input).toHaveValue('01310-100');
    expect(onChange).toHaveBeenCalled();

    await userEvent.clear(input);
    await userEvent.click(input);
    await userEvent.paste('01.310-100 999');
    expect(input).toHaveValue('01310-100');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('autocomplete', 'postal-code');
    expect(input).toHaveAccessibleDescription('Informe o CEP.');
  });
});
