import { render, screen } from '@testing-library/react';

import { CancelAppointmentDialog } from '@/modules/appointments/presentation/components/CancelAppointmentDialog/CancelAppointmentDialog';
import dialogStyles from '@/shared/components/Dialog/Dialog.module.css';

function renderDialog(isCancelling = false) {
  render(
    <CancelAppointmentDialog
      isOpen
      isCancelling={isCancelling}
      onConfirm={vi.fn()}
      onClose={vi.fn()}
      focusAfterCloseRef={{ current: null }}
    />,
  );
  return screen.getByRole('dialog', { name: 'Cancelar agendamento?' });
}

describe('CancelAppointmentDialog', () => {
  it('variante "sheet" (folha < 768, caixa centralizada ≥ 768), confirmar perigoso antes do "Voltar"', () => {
    const dialog = renderDialog();

    expect(dialog).toHaveClass(dialogStyles.sheet);
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Cancelar agendamento', 'Voltar']);
  });

  it('ocupado: confirmar com aria-busy sem desabilitar (o foco fica nele); "Voltar" aria-disabled', () => {
    renderDialog(true);

    const confirm = screen.getByRole('button', { name: 'Cancelar agendamento' });
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    expect(confirm).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Voltar' })).toHaveAttribute('aria-disabled', 'true');
  });
});
