import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import type { ThemePreference } from '@/data/models/ui-preferences';
import { ThemeControl } from '@/shared/components/ThemeControl/ThemeControl';

function Harness({ initial = 'system', onSave }: { initial?: ThemePreference; onSave?: (p: ThemePreference) => void }) {
  const [preference, setPreference] = useState<ThemePreference>(initial);
  return (
    <ThemeControl
      preference={preference}
      onChange={(next) => {
        onSave?.(next);
        setPreference(next);
      }}
    />
  );
}

describe('ThemeControl', () => {
  it.each([
    ['system', 'Tema: Sistema'],
    ['light', 'Tema: Claro'],
    ['dark', 'Tema: Escuro'],
  ] as const)('o botão carrega a preferência atual (%s)', (preference, name) => {
    render(<Harness initial={preference} />);

    const button = screen.getByRole('button', { name });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button.textContent).toBe(name);
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('abre o diálogo "Tema" com o grupo, as duas dicas e "Fechar"; o foco começa no rádio marcado', async () => {
    const user = userEvent.setup();
    render(<Harness initial="dark" />);

    await user.click(screen.getByRole('button', { name: 'Tema: Escuro' }));

    const dialog = await screen.findByRole('dialog', { name: 'Tema' });
    const group = within(dialog).getByRole('group', { name: 'Tema' });
    expect(within(group).getAllByRole('radio').map((radio) => radio.parentElement?.textContent)).toEqual([
      'Sistema',
      'Claro',
      'Escuro',
    ]);
    expect(within(group).getByRole('radio', { name: 'Escuro' })).toBeChecked();
    expect(within(group).getByRole('radio', { name: 'Escuro' })).toHaveFocus();
    expect(within(dialog).getByText('Vale só para este navegador.')).toBeInTheDocument();
    expect(within(dialog).getByText('Sistema segue a configuração do seu aparelho.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: /Salvar/ })).not.toBeInTheDocument();
  });

  it.each([
    ['system', 'Sistema'],
    ['light', 'Claro'],
    ['dark', 'Escuro'],
  ] as const)('o foco inicial vai ao rádio marcado quando a preferência é %s', async (preference, radioName) => {
    const user = userEvent.setup();
    render(<Harness initial={preference} />);

    await user.click(screen.getByRole('button', { name: /^Tema:/ }));

    expect(await screen.findByRole('radio', { name: radioName })).toHaveFocus();
  });

  it('escolher um rádio aplica e salva na hora, sem fechar, e o botão acompanha', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<Harness onSave={onSave} />);
    await user.click(screen.getByRole('button', { name: 'Tema: Sistema' }));

    await user.click(await screen.findByRole('radio', { name: 'Claro' }));

    expect(onSave).toHaveBeenCalledExactlyOnceWith('light');
    expect(screen.getByRole('dialog', { name: 'Tema' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Tema: Claro' })).toBeInTheDocument();
  });

  it('escolher o que já está marcado não grava de novo', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<Harness onSave={onSave} />);
    await user.click(screen.getByRole('button', { name: 'Tema: Sistema' }));

    await user.click(await screen.findByRole('radio', { name: 'Sistema' }));

    expect(onSave).not.toHaveBeenCalled();
  });

  it('"Fechar" fecha e devolve o foco ao botão', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const button = screen.getByRole('button', { name: 'Tema: Sistema' });
    await user.click(button);

    await user.click(await screen.findByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('Esc (evento cancel) fecha e devolve o foco ao botão', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const button = screen.getByRole('button', { name: 'Tema: Sistema' });
    await user.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Tema' });

    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });

  it('reabre mantendo a preferência escolhida', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Tema: Sistema' }));
    await user.click(await screen.findByRole('radio', { name: 'Escuro' }));
    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    await user.click(screen.getByRole('button', { name: 'Tema: Escuro' }));

    expect(await screen.findByRole('radio', { name: 'Escuro' })).toHaveFocus();
  });
});
