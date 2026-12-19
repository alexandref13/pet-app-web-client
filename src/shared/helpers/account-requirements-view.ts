import type { AccountRequirement, RequirementAction, ServerRequirement } from '@/shared/helpers/account-requirements';

// Textos e regras de exibição do checklist "Antes de continuar" (porte de account-requirements-formatters do mobile,
// com o texto do site: nada de "Toque")
export const REQUIREMENTS_HEADINGS: Record<RequirementAction, string> = {
  booking: 'Falta pouco para agendar',
};

export const REQUIREMENTS_SUBTITLES: Record<RequirementAction, string> = {
  booking: 'Resolva tudo de uma vez e volte para continuar o agendamento.',
};

type RequirementCopy = { title: string; description: string; actionLabel: string };

export const REQUIREMENT_COPY: Record<AccountRequirement, RequirementCopy> = {
  email: {
    title: 'Confirme seu e-mail',
    description: 'Digite o código que enviamos para o seu e-mail.',
    actionLabel: 'Verificar agora',
  },
  pet: {
    title: 'Cadastre um pet',
    description: 'O agendamento é feito para um dos seus pets.',
    actionLabel: 'Cadastrar pet',
  },
};

export const ALL_DONE_SUMMARY = 'Tudo pronto. Você já pode continuar.';
export const DONE_LABEL = 'Pronto';
export const PENDING_LABEL = 'Pendente';
export const CONTINUE_LABEL = 'Continuar';
export const RETRY_LABEL = 'Tentar novamente';
export const DISMISS_LABEL = 'Agora não';
export const CLOSE_LABEL = 'Fechar';
export const RELOAD_LABEL = 'Recarregar dados';
export const CONTINUE_DISABLED_HINT = 'Disponível quando todos os itens estiverem prontos';
export const RETRY_NOTE = 'Se você já resolveu os itens acima, tente novamente.';

export type RequirementRowView = {
  id: string;
  kind: 'known' | 'server';
  item: AccountRequirement | null;
  title: string;
  description: string | null;
  // Rótulo do link que resolve o item; null em linha pronta ou do servidor
  actionLabel: string | null;
  isDone: boolean;
  statusLabel: string;
};

export type RequirementsChecklistView = {
  heading: string;
  subtitle: string;
  summary: string;
  rows: RequirementRowView[];
  primaryLabel: string;
  // Descrição do primário enquanto ele está indisponível (aria-disabled)
  primaryHint: string | null;
  retryNote: string | null;
};

export type RequirementsStatusInput = {
  missingNow: readonly AccountRequirement[];
  hasData: boolean;
  dataUpdatedAt: number;
  reportedAt?: number;
};

// Pronto só com dado do /me e, se o item veio de um 403, só com um /me mais novo que o 403 (o cache antigo estava defasado)
export function isRequirementDone(item: AccountRequirement, status: RequirementsStatusInput): boolean {
  return (
    status.hasData &&
    !status.missingNow.includes(item) &&
    (status.reportedAt === undefined || status.dataUpdatedAt > status.reportedAt)
  );
}

export function pendingSummary(count: number): string {
  if (count === 0) return ALL_DONE_SUMMARY;
  return count === 1 ? '1 item pendente' : `${count} itens pendentes`;
}

function toKnownRow(item: AccountRequirement, isDone: boolean): RequirementRowView {
  const copy = REQUIREMENT_COPY[item];
  return {
    id: item,
    kind: 'known',
    item,
    title: copy.title,
    description: copy.description,
    actionLabel: isDone ? null : copy.actionLabel,
    isDone,
    statusLabel: isDone ? DONE_LABEL : PENDING_LABEL,
  };
}

// Requisito que só o servidor sabe avaliar: nunca fica pronto pelo /me e não tem ação
function toServerRow(other: ServerRequirement): RequirementRowView {
  return {
    id: `server:${other.field}`,
    kind: 'server',
    item: null,
    title: other.message,
    description: null,
    actionLabel: null,
    isDone: false,
    statusLabel: PENDING_LABEL,
  };
}

type ChecklistInput = {
  action: RequirementAction;
  items: readonly AccountRequirement[];
  others?: readonly ServerRequirement[];
  status: RequirementsStatusInput;
};

export function toRequirementsChecklistView({ action, items, others = [], status }: ChecklistInput): {
  view: RequirementsChecklistView;
  canContinue: boolean;
  pendingCount: number;
} {
  const knownRows = items.map((item) => toKnownRow(item, isRequirementDone(item, status)));
  const rows = [...knownRows, ...others.map(toServerRow)];
  const pendingCount = rows.filter((row) => !row.isDone).length;
  const canContinue = knownRows.every((row) => row.isDone);
  const needsRetry = canContinue && others.length > 0;

  return {
    view: {
      heading: REQUIREMENTS_HEADINGS[action],
      subtitle: REQUIREMENTS_SUBTITLES[action],
      summary: pendingSummary(pendingCount),
      rows,
      primaryLabel: needsRetry ? RETRY_LABEL : CONTINUE_LABEL,
      primaryHint: canContinue ? null : CONTINUE_DISABLED_HINT,
      retryNote: needsRetry ? RETRY_NOTE : null,
    },
    canContinue,
    pendingCount,
  };
}
