import { AddressFields } from '@/shared/components/AddressFields/AddressFields';
import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { CheckboxField } from '@/shared/components/CheckboxField/CheckboxField';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { TextField } from '@/shared/components/TextField/TextField';

import type { AddressFormController } from '../../../controllers/use-address-form';
import { USE_AS_DEFAULT_LABEL } from '../../../service/account-texts';

import formStyles from '../form.module.css';

type AddressFormProps = AddressFormController & {
  // Para onde "Cancelar" leva (lista de endereços)
  cancelTo: string;
};

// Apelido + os campos comuns do endereço (AddressFields, compartilhado com o cadastro: WC-011). Sem busca pelo CEP (A2).
export function AddressForm({ fields, errors, submit, isSubmitting, formError, canChooseDefault, cancelTo }: AddressFormProps) {
  return (
    <form className={formStyles.form} onSubmit={submit} noValidate aria-labelledby="page-title">
      {formError ? <FormAlert message={formError} tone="error" /> : null}
      <AddressFields
        fields={fields}
        errors={errors}
        leadingField={
          <TextField
            {...fields.label}
            label="Apelido (opcional)"
            hint="Ex.: Casa, Trabalho."
            type="text"
            autoComplete="off"
            error={errors.label?.message}
          />
        }
      />
      {canChooseDefault ? <CheckboxField {...fields.isDefault} label={USE_AS_DEFAULT_LABEL} /> : null}
      <div className={formStyles.actions}>
        <Button type="submit" label="Salvar" isLoading={isSubmitting} />
        <ButtonLink to={cancelTo} label="Cancelar" variant="secondary" />
      </div>
    </form>
  );
}
