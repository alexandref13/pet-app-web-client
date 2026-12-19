import {
  REQUIREMENTS_BY_ACTION,
  type AccountRequirement,
  type RequirementAction,
  type ServerRequirement,
} from '@/shared/helpers/account-requirements';

import { toSafeReturnPath } from './return-path';

// Contrato de volta do checklist "Antes de continuar" (WC-006): só no estado de navegação, nunca na URL. O link de
// uma linha leva { returnTo, resume } à página que resolve o item; ela volta com { requirementsResume: resume }.
// Todo estado vindo do histórico é validado e falha fechado (null): estado adulterado não reabre nada.

// Escolhas da página de origem (WC-005/WC-017 definem as chaves): registro plano, serializável
export type RequirementsSelectionValue = string | number | boolean | null;
export type RequirementsSelection = Record<string, RequirementsSelectionValue>;

export type RequirementsResume = {
  action: RequirementAction;
  items: AccountRequirement[];
  others: ServerRequirement[];
  // Instante do 403 que abriu o checklist (linhas conhecidas só ficam prontas com /me mais novo)
  reportedAt?: number;
  // Instante em que o usuário saiu para resolver um item (a volta não busca o /me se ele já mudou depois disso)
  leftAt: number;
  selection: RequirementsSelection;
};

// Estado levado à página que resolve o item (Confirmar e-mail, Cadastrar pet). resume null = só voltar (ex.:
// "Cadastrar outro pet" do agendamento, WC-005): a página volta a returnTo sem reabrir checklist nenhum
export type RequirementsLinkState = { returnTo: string; resume: RequirementsResume | null };

// Estado com que a página de origem é reaberta
export type RequirementsResumeState = { requirementsResume: RequirementsResume };

export const SELECTION_MAX_KEYS = 20;
export const SELECTION_MAX_STRING_LENGTH = 1000;
const SERVER_REQUIREMENTS_MAX = 10;
const SERVER_FIELD_MAX_LENGTH = 100;
const SERVER_MESSAGE_MAX_LENGTH = 500;
const RESUME_ACTIONS: readonly RequirementAction[] = ['booking'];

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isSelectionValue(value: unknown): value is RequirementsSelectionValue {
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'string' && value.length <= SELECTION_MAX_STRING_LENGTH;
}

// Registro plano de valores simples (máx. 20 chaves, textos até 1000 caracteres); qualquer outra coisa → null
export function toRequirementsSelection(value: unknown): RequirementsSelection | null {
  const record = asRecord(value);
  if (record === null || Object.getPrototypeOf(record) !== Object.prototype) return null;
  const entries = Object.entries(record);
  if (entries.length > SELECTION_MAX_KEYS || !entries.every(([, entry]) => isSelectionValue(entry))) return null;
  return Object.fromEntries(entries) as RequirementsSelection;
}

function readItems(value: unknown, action: RequirementAction): AccountRequirement[] | null {
  if (!Array.isArray(value)) return null;
  const allowed: readonly string[] = REQUIREMENTS_BY_ACTION[action];
  const items: AccountRequirement[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !allowed.includes(item) || items.includes(item as AccountRequirement)) return null;
    items.push(item as AccountRequirement);
  }
  return items;
}

function readOthers(value: unknown): ServerRequirement[] | null {
  if (!Array.isArray(value) || value.length > SERVER_REQUIREMENTS_MAX) return null;
  const others: ServerRequirement[] = [];
  for (const entry of value) {
    const record = asRecord(entry);
    const field = record?.field;
    const message = record?.message;
    if (
      typeof field !== 'string' ||
      field === '' ||
      field.length > SERVER_FIELD_MAX_LENGTH ||
      typeof message !== 'string' ||
      message.trim() === '' ||
      message.length > SERVER_MESSAGE_MAX_LENGTH ||
      others.some((other) => other.field === field)
    ) {
      return null;
    }
    others.push({ field, message });
  }
  return others;
}

// Valida um resume (vindo do histórico); null quando qualquer parte está fora do formato
export function toRequirementsResume(value: unknown): RequirementsResume | null {
  const record = asRecord(value);
  if (record === null) return null;
  const { action, reportedAt, leftAt } = record;
  if (typeof action !== 'string' || !RESUME_ACTIONS.includes(action as RequirementAction)) return null;
  const items = readItems(record.items, action as RequirementAction);
  const others = readOthers(record.others);
  const selection = toRequirementsSelection(record.selection);
  if (items === null || others === null || selection === null) return null;
  if (items.length + others.length === 0) return null;
  if (!isTimestamp(leftAt) || (reportedAt !== undefined && !isTimestamp(reportedAt))) return null;
  return {
    action: action as RequirementAction,
    items,
    others,
    ...(reportedAt === undefined ? {} : { reportedAt }),
    leftAt,
    selection,
  };
}

// Página de origem: lê state.requirementsResume
export function readRequirementsResume(state: unknown): RequirementsResume | null {
  return toRequirementsResume(asRecord(state)?.requirementsResume);
}

// Página que resolve o item: lê { returnTo, resume }; returnTo precisa passar no toSafeReturnPath. resume
// exatamente null = só voltar; resume adulterado (ou ausente) = estado inteiro ignorado
export function readRequirementsLink(state: unknown): RequirementsLinkState | null {
  const record = asRecord(state);
  if (record === null) return null;
  const returnTo = toSafeReturnPath(record.returnTo);
  if (returnTo === null) return null;
  if (record.resume === null) return { returnTo, resume: null };
  const resume = toRequirementsResume(record.resume);
  return resume !== null ? { returnTo, resume } : null;
}

// Link "só voltar" (sem checklist) para uma página que sabe voltar (Cadastrar pet)
export function toReturnOnlyLinkState(returnTo: string): RequirementsLinkState {
  return { returnTo, resume: null };
}

export function toRequirementsResumeState(resume: RequirementsResume): RequirementsResumeState {
  return { requirementsResume: resume };
}

// Estado da página de origem sem o resume (as outras chaves ficam); null quando não sobra nada
export function withoutRequirementsResume(state: unknown): Record<string, unknown> | null {
  const record = asRecord(state);
  if (record === null) return null;
  const rest = Object.fromEntries(Object.entries(record).filter(([key]) => key !== 'requirementsResume'));
  return Object.keys(rest).length > 0 ? rest : null;
}
