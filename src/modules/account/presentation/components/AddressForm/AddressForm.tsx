import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { SelectField } from '@/shared/components/SelectField/SelectField';
import { TextField } from '@/shared/components/TextField/TextField';
import { ZipCodeField } from '@/shared/components/ZipCodeField/ZipCodeField';
import { BRAZILIAN_STATES } from '@/shared/utils/brazilian-states';

import type { AddressFormController } from '../../../controllers/use-address-form';
import { USE_AS_DEFAULT_LABEL } from '../../../service/account-texts';

import formStyles from '../form.module.css';

import styles from './AddressForm.module.css';

type AddressFormProps = AddressFormController & {
  // Para onde "Cancelar" leva (lista de endereços)
  cancelTo: string;
};

// Uma coluna no celular; a partir de 768 os campos curtos em duas colunas (Número | Complemento, Cidade | Estado),
// sem mudar a ordem do DOM (ordem de foco = ordem visual). Sem busca de endereço pelo CEP (WC-009, A2).
export function AddressForm({ fields, errors, submit, isSubmitting, formError, canChooseDefault, cancelTo }: AddressFormProps) {
  return (
    <form className={formStyles.form} onSubmit={submit} noValidate aria-labelledby="page-title">
      {formError ? <FormAlert message={formError} tone="error" /> : null}
      <div className={styles.grid}>
        <div className={styles.wide}>
          <TextField
            {...fields.label}
            label="Apelido (opcional)"
            hint="Ex.: Casa, Trabalho."
            type="text"
            autoComplete="off"
            error={errors.label?.message}
          />
        </div>
        <ZipCodeField {...fields.zipCode} label="CEP" aria-required="true" error={errors.zipCode?.message} />
        <div className={styles.wide}>
          <TextField
            {...fields.street}
            label="Rua"
            type="text"
            autoComplete="address-line1"
            aria-required="true"
            error={errors.street?.message}
          />
        </div>
        <TextField
          {...fields.number}
          label="Número"
          type="text"
          autoComplete="off"
          aria-required="true"
          error={errors.number?.message}
        />
        <TextField
          {...fields.complement}
          label="Complemento (opcional)"
          type="text"
          autoComplete="address-line2"
          error={errors.complement?.message}
        />
        <div className={styles.wide}>
          <TextField
            {...fields.neighborhood}
            label="Bairro"
            type="text"
            autoComplete="off"
            aria-required="true"
            error={errors.neighborhood?.message}
          />
        </div>
        <TextField
          {...fields.city}
          label="Cidade"
          type="text"
          autoComplete="address-level2"
          aria-required="true"
          error={errors.city?.message}
        />
        <SelectField {...fields.state} label="Estado" aria-required="true" error={errors.state?.message}>
          <option value="">Selecione</option>
          {BRAZILIAN_STATES.map((state) => (
            <option key={state.value} value={state.value}>
              {state.label}
            </option>
          ))}
        </SelectField>
      </div>
      {canChooseDefault ? (
        <label className={styles.checkbox}>
          <input {...fields.isDefault} type="checkbox" className={styles.checkboxInput} />
          {USE_AS_DEFAULT_LABEL}
        </label>
      ) : null}
      <div className={formStyles.actions}>
        <Button type="submit" label="Salvar" isLoading={isSubmitting} />
        <ButtonLink to={cancelTo} label="Cancelar" variant="secondary" />
      </div>
    </form>
  );
}
