import { getApiErrorDetails } from '@/shared/helpers/get-api-error-details';
import { ACCOUNT_REQUIREMENTS_NOT_MET, hasApiErrorCode } from '@/shared/helpers/has-api-error-code';

// Pendências da conta antes de uma ação (porte do mobile MOB-014/025). v1 do site: só agendamento (e-mail + pet);
// compra e endereço entram com o carrinho.
export type RequirementAction = 'booking';
export type AccountRequirement = 'email' | 'pet';

// Ordem fixa em que o checklist mostra os itens
export const REQUIREMENT_ORDER: readonly AccountRequirement[] = ['email', 'pet'];

// Telefone nunca é requisito (obrigatório no cadastro desde a API-014)
export const REQUIREMENTS_BY_ACTION: Record<RequirementAction, readonly AccountRequirement[]> = {
  booking: ['email', 'pet'],
};

export type AccountRequirementsState = { isEmailVerified: boolean; petCount: number };

function isMissing(item: AccountRequirement, state: AccountRequirementsState): boolean {
  if (item === 'email') return !state.isEmailVerified;
  return state.petCount <= 0;
}

export function missingRequirements(action: RequirementAction, state: AccountRequirementsState): AccountRequirement[] {
  return REQUIREMENT_ORDER.filter((item) => REQUIREMENTS_BY_ACTION[action].includes(item) && isMissing(item, state));
}

// Requisito informado pelo servidor que esta ação não sabe resolver (campo desconhecido ou não exigido aqui)
export type ServerRequirement = { field: string; message: string };
export type ReportedRequirements = { items: AccountRequirement[]; others: ServerRequirement[] };

// Texto de uma pendência do servidor que veio sem mensagem (a linha nunca fica vazia)
export const SERVER_REQUIREMENT_FALLBACK_MESSAGE = 'Há uma pendência na sua conta.';

const ITEM_BY_FIELD = new Map<string, AccountRequirement>([
  ['email_verified', 'email'],
  ['pets', 'pet'],
]);

// 403 ACCOUNT_REQUIREMENTS_NOT_MET → itens conhecidos (na ordem fixa) + pendências só do servidor (sem repetir o
// campo, depois das conhecidas). null = não é esse erro.
export function requirementsFromApiError(error: unknown, action: RequirementAction): ReportedRequirements | null {
  if (!hasApiErrorCode(error, ACCOUNT_REQUIREMENTS_NOT_MET)) return null;

  const found = new Set<AccountRequirement>();
  const others: ServerRequirement[] = [];
  const seenOthers = new Set<string>();
  for (const detail of getApiErrorDetails(error)) {
    const item = ITEM_BY_FIELD.get(detail.field);
    if (item !== undefined && REQUIREMENTS_BY_ACTION[action].includes(item)) {
      found.add(item);
    } else if (!seenOthers.has(detail.field)) {
      seenOthers.add(detail.field);
      const message = detail.message.trim();
      others.push({ field: detail.field, message: message === '' ? SERVER_REQUIREMENT_FALLBACK_MESSAGE : message });
    }
  }
  return { items: REQUIREMENT_ORDER.filter((item) => found.has(item)), others };
}
