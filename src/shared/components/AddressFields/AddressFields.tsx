import type { ReactNode } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import { SelectField } from '@/shared/components/SelectField/SelectField';
import { TextField } from '@/shared/components/TextField/TextField';
import { ZipCodeField } from '@/shared/components/ZipCodeField/ZipCodeField';
import type { AddressFieldName } from '@/shared/utils/address-fields';
import { BRAZILIAN_STATES } from '@/shared/utils/brazilian-states';

import styles from './AddressFields.module.css';

type AddressFieldsProps = {
  fields: Record<AddressFieldName, UseFormRegisterReturn>;
  errors: Partial<Record<AddressFieldName, { message?: string }>> | undefined;
  // Campo extra antes do CEP, na largura toda (Apelido da Conta)
  leadingField?: ReactNode;
};

// Campos do endereço da Conta (WC-009) e do cadastro (WC-011), na ordem do mobile. Uma coluna no celular; a partir de
// 768 os curtos em duas colunas (Número | Complemento, Cidade | Estado), sem mudar a ordem do DOM (ordem de foco =
// ordem visual). Sem busca de endereço pelo CEP (WC-009, A2): só a máscara e o Estado (UF) escolhido na lista.
export function AddressFields({ fields, errors, leadingField }: AddressFieldsProps) {
  return (
    <div className={styles.grid}>
      {leadingField ? <div className={styles.wide}>{leadingField}</div> : null}
      <ZipCodeField {...fields.zipCode} label="CEP" aria-required="true" error={errors?.zipCode?.message} />
      <div className={styles.wide}>
        <TextField
          {...fields.street}
          label="Rua"
          type="text"
          autoComplete="address-line1"
          aria-required="true"
          error={errors?.street?.message}
        />
      </div>
      <TextField
        {...fields.number}
        label="Número"
        type="text"
        autoComplete="off"
        aria-required="true"
        error={errors?.number?.message}
      />
      <TextField
        {...fields.complement}
        label="Complemento (opcional)"
        type="text"
        autoComplete="address-line2"
        error={errors?.complement?.message}
      />
      <div className={styles.wide}>
        <TextField
          {...fields.neighborhood}
          label="Bairro"
          type="text"
          autoComplete="off"
          aria-required="true"
          error={errors?.neighborhood?.message}
        />
      </div>
      <TextField
        {...fields.city}
        label="Cidade"
        type="text"
        autoComplete="address-level2"
        aria-required="true"
        error={errors?.city?.message}
      />
      <SelectField {...fields.state} label="Estado" aria-required="true" error={errors?.state?.message}>
        <option value="">Selecione</option>
        {BRAZILIAN_STATES.map((state) => (
          <option key={state.value} value={state.value}>
            {state.label}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
