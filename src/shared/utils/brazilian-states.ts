export type BrazilianState = { value: string; label: string };

// As 27 unidades da federação, em ordem alfabética do nome do estado (rótulo "SP — São Paulo")
const STATE_NAMES: readonly (readonly [string, string])[] = [
  ['AC', 'Acre'],
  ['AL', 'Alagoas'],
  ['AP', 'Amapá'],
  ['AM', 'Amazonas'],
  ['BA', 'Bahia'],
  ['CE', 'Ceará'],
  ['DF', 'Distrito Federal'],
  ['ES', 'Espírito Santo'],
  ['GO', 'Goiás'],
  ['MA', 'Maranhão'],
  ['MT', 'Mato Grosso'],
  ['MS', 'Mato Grosso do Sul'],
  ['MG', 'Minas Gerais'],
  ['PA', 'Pará'],
  ['PB', 'Paraíba'],
  ['PR', 'Paraná'],
  ['PE', 'Pernambuco'],
  ['PI', 'Piauí'],
  ['RJ', 'Rio de Janeiro'],
  ['RN', 'Rio Grande do Norte'],
  ['RS', 'Rio Grande do Sul'],
  ['RO', 'Rondônia'],
  ['RR', 'Roraima'],
  ['SC', 'Santa Catarina'],
  ['SP', 'São Paulo'],
  ['SE', 'Sergipe'],
  ['TO', 'Tocantins'],
];

export const BRAZILIAN_STATES: readonly BrazilianState[] = STATE_NAMES.map(([value, name]) => ({
  value,
  label: `${value} — ${name}`,
}));

// Só a sigla exata conta (nunca "constructor" ou texto em minúsculas)
export function isBrazilianState(value: string): boolean {
  return BRAZILIAN_STATES.some((state) => state.value === value);
}
