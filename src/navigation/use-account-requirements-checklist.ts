import { useEffect, useEffectEvent, useState, type MouseEvent, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useAccountRequirements } from '@/data/queries/use-account-requirements';
import {
  requirementsFromApiError,
  type AccountRequirement,
  type RequirementAction,
  type ServerRequirement,
} from '@/shared/helpers/account-requirements';
import { toRequirementsChecklistView } from '@/shared/helpers/account-requirements-view';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

import type { AccountRequirementsDialogProps, RequirementRowLink } from './AccountRequirementsDialog';
import { paths } from './paths';
import {
  readRequirementsResume,
  toRequirementsSelection,
  withoutRequirementsResume,
  type RequirementsLinkState,
  type RequirementsResume,
  type RequirementsSelection,
} from './requirements-return';
import { toReturnPath } from './return-path';

// checking: conferindo o /me ao abrir · ready: pode seguir · blocked: falta algo · unavailable: /me falhou sem dado
export type RequirementsGate = 'checking' | 'ready' | 'blocked' | 'unavailable';

type ChecklistContent = {
  items: readonly AccountRequirement[];
  others: readonly ServerRequirement[];
  reportedAt?: number;
};

type UseAccountRequirementsChecklistParams = {
  action: RequirementAction;
  // Escolhas atuais da página (serviço, pet, data…), lidas no clique de uma linha e devolvidas em resumedSelection
  getSelection: () => RequirementsSelection;
  // "Continuar"/"Tentar novamente" com tudo pronto (o checklist já fechou)
  onContinue: () => void;
  // "Agora não", X ou Esc
  onDismiss?: () => void;
  // Foco ao fechar; sem ele, volta a quem abriu
  focusAfterCloseRef?: RefObject<HTMLElement | null>;
  // Confere o /me ao montar e abre sozinho se faltar algo
  checkOnStart?: boolean;
};

// Páginas que resolvem cada item
const ITEM_PATHS: Record<AccountRequirement, string> = {
  email: paths.verifyEmail,
  pet: paths.petNew,
};

const NO_ITEMS: readonly AccountRequirement[] = [];
const NO_OTHERS: readonly ServerRequirement[] = [];

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

// Checklist "Antes de continuar" (WC-006; MOB-014/025): mostra todas as pendências juntas (e-mail, pet e as que só o
// servidor conhece). A página renderiza <AccountRequirementsDialog {...dialogProps} /> e só começa os passos com
// gate === 'ready'. Cada linha leva à página que resolve o item; a volta (pelos botões dela ou pelo Voltar do
// navegador) reabre o checklist com as mesmas linhas e devolve a seleção em resumedSelection.
export function useAccountRequirementsChecklist({
  action,
  getSelection,
  onContinue,
  onDismiss,
  focusAfterCloseRef,
  checkOnStart = true,
}: UseAccountRequirementsChecklistParams) {
  const location = useLocation();
  const navigate = useNavigate();
  const requirements = useAccountRequirements(action);
  const { revalidate, refresh, readMissingNow } = requirements;

  // Volta de Confirmar e-mail/Cadastrar pet: lido uma vez (sai do histórico só quando o checklist fecha)
  const [resume] = useState(() => readRequirementsResume(location.state));
  const [content, setContent] = useState<ChecklistContent | null>(() =>
    resume ? { items: resume.items, others: resume.others, reportedAt: resume.reportedAt } : null,
  );
  const [isOpen, setIsOpen] = useState(resume !== null);
  const [isSettled, setIsSettled] = useState(resume === null && !checkOnStart);

  const openWith = (next: ChecklistContent) => {
    setContent(next);
    setIsOpen(true);
  };

  // Confere o /me (junta-se a um GET em voo) e abre só se ainda faltar algo depois disso
  const runStartCheck = (isActive: () => boolean) =>
    revalidate().then(() => {
      if (!isActive()) return;
      setIsSettled(true);
      const missingNow = readMissingNow();
      if (missingNow !== null && missingNow.length > 0) openWith({ items: missingNow, others: NO_OTHERS });
    });

  const start = useEffectEvent((isActive: () => boolean) => {
    if (resume) {
      // Não busca de novo se o /me recebeu dado depois que o usuário saiu (e-mail confirmado, pet salvo)
      void revalidate({ unlessUpdatedAfter: resume.leftAt }).then(() => {
        if (isActive()) setIsSettled(true);
      });
    } else if (checkOnStart) {
      void runStartCheck(isActive);
    }
  });

  useEffect(() => {
    let isActive = true;
    start(() => isActive);
    return () => {
      isActive = false;
    };
  }, []);

  const { view, canContinue, pendingCount } = toRequirementsChecklistView({
    action,
    items: content?.items ?? NO_ITEMS,
    others: content?.others ?? NO_OTHERS,
    status: {
      missingNow: requirements.missing,
      hasData: requirements.hasData,
      dataUpdatedAt: requirements.dataUpdatedAt,
      reportedAt: content?.reportedAt,
    },
  });

  // Anuncia o novo resumo só quando a contagem cai com o mesmo checklist aberto (reabrir zera a base)
  const [announced, setAnnounced] = useState({ content, count: pendingCount, message: '' });
  if (announced.content !== content || announced.count !== pendingCount) {
    const isSameChecklist = announced.content === content;
    let message = '';
    if (isSameChecklist) message = pendingCount < announced.count ? view.summary : announced.message;
    setAnnounced({ content, count: pendingCount, message });
  }

  let gate: RequirementsGate = 'ready';
  if (!isSettled) gate = 'checking';
  else if (requirements.isUnavailable) gate = 'unavailable';
  else if (requirements.missing.length > 0) gate = 'blocked';

  const close = () => {
    setIsOpen(false);
    // O resume sai do histórico (as outras chaves ficam): recarregar ou voltar depois não reabre
    const state = location.state as unknown;
    if (typeof state === 'object' && state !== null && 'requirementsResume' in state) {
      void navigate(
        { pathname: location.pathname, search: location.search, hash: location.hash },
        { replace: true, state: withoutRequirementsResume(state) },
      );
    }
  };

  const leaveTo = (target: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    // Ctrl/⌘/Shift/Alt/meio: o navegador segue o href (nova aba, sem estado)
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    const nextResume: RequirementsResume = {
      action,
      items: [...(content?.items ?? NO_ITEMS)],
      others: [...(content?.others ?? NO_OTHERS)],
      ...(content?.reportedAt === undefined ? {} : { reportedAt: content.reportedAt }),
      leftAt: Date.now(),
      // Seleção fora do formato (WC-005 define as chaves) não viaja
      selection: toRequirementsSelection(getSelection()) ?? {},
    };
    const currentState = location.state as unknown;
    const keptState = typeof currentState === 'object' && currentState !== null ? currentState : {};
    // 1) a entrada atual guarda o resume (o Voltar do navegador também reabre); 2) abre a página do item
    void navigate(
      { pathname: location.pathname, search: location.search, hash: location.hash },
      { replace: true, state: { ...keptState, requirementsResume: nextResume } },
    );
    const linkState: RequirementsLinkState = { returnTo: toReturnPath(location), resume: nextResume };
    void navigate(target, { state: linkState });
  };

  const rowLinks: Record<AccountRequirement, RequirementRowLink> = {
    email: { to: ITEM_PATHS.email, onClick: leaveTo(ITEM_PATHS.email) },
    pet: { to: ITEM_PATHS.pet, onClick: leaveTo(ITEM_PATHS.pet) },
  };

  const dialogProps: AccountRequirementsDialogProps = {
    isOpen,
    view,
    canContinue,
    announcement: announced.message,
    refreshErrorMessage: requirements.isUnavailable ? getErrorMessage(requirements.error) : null,
    onReload: refresh,
    onContinue: () => {
      close();
      onContinue();
    },
    onDismiss: () => {
      close();
      onDismiss?.();
    },
    rowLinks,
    focusAfterCloseRef,
  };

  return {
    gate,
    // Depois de gate 'unavailable': confere o /me de novo
    retry: () => {
      setIsSettled(false);
      void runStartCheck(() => true);
    },
    // "Ver pendências": abre com o que falta agora e revalida o /me
    open: () => {
      openWith({ items: requirements.missing, others: NO_OTHERS });
      void revalidate();
    },
    // 403 ACCOUNT_REQUIREMENTS_NOT_MET do confirmar: abre com os itens do servidor e força o /me. false para outro erro
    // e para o 403 sem itens (details vazio: nada para listar, a página mostra a mensagem do servidor)
    openFromApiError: (error: unknown): boolean => {
      const reported = requirementsFromApiError(error, action);
      if (reported === null) return false;
      refresh();
      if (reported.items.length + reported.others.length === 0) return false;
      openWith({ items: reported.items, others: reported.others, reportedAt: Date.now() });
      return true;
    },
    // Seleção devolvida pela volta de uma linha (null quando a página abriu sem resume)
    resumedSelection: resume?.selection ?? null,
    dialogProps,
  };
}
