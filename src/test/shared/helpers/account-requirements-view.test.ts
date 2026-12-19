import {
  ALL_DONE_SUMMARY,
  CONTINUE_DISABLED_HINT,
  CONTINUE_LABEL,
  DONE_LABEL,
  isRequirementDone,
  PENDING_LABEL,
  pendingSummary,
  RETRY_LABEL,
  RETRY_NOTE,
  toRequirementsChecklistView,
} from '@/shared/helpers/account-requirements-view';

const REPORTED_AT = 1_766_000_000_000;

describe('isRequirementDone', () => {
  it('sem dado do /me nunca fica pronto', () => {
    expect(isRequirementDone('pet', { missingNow: [], hasData: false, dataUpdatedAt: 0 })).toBe(false);
  });

  it('ainda faltando nao fica pronto', () => {
    expect(isRequirementDone('pet', { missingNow: ['pet'], hasData: true, dataUpdatedAt: REPORTED_AT + 1 })).toBe(false);
  });

  it('sem 403, basta o /me dizer que nao falta', () => {
    expect(isRequirementDone('email', { missingNow: ['pet'], hasData: true, dataUpdatedAt: 1 })).toBe(true);
  });

  it.each([
    [REPORTED_AT - 1, false],
    [REPORTED_AT, false],
    [REPORTED_AT + 1, true],
  ])('vindo de um 403: /me de %d fica pronto = %s (so mais novo que o 403)', (dataUpdatedAt, expected) => {
    expect(isRequirementDone('email', { missingNow: [], hasData: true, dataUpdatedAt, reportedAt: REPORTED_AT })).toBe(expected);
  });
});

describe('pendingSummary', () => {
  it.each([
    [0, ALL_DONE_SUMMARY],
    [1, '1 item pendente'],
    [3, '3 itens pendentes'],
  ])('%d → %s', (count, expected) => {
    expect(pendingSummary(count)).toBe(expected);
  });

  it('o texto do site nao fala em tocar', () => {
    expect(ALL_DONE_SUMMARY).not.toMatch(/toque/i);
    expect(RETRY_NOTE).toBe('Se você já resolveu os itens acima, tente novamente.');
  });
});

describe('toRequirementsChecklistView', () => {
  const pendingStatus = { missingNow: ['email', 'pet'] as const, hasData: true, dataUpdatedAt: 1 };

  it('tudo pendente: linhas com acao, Continuar indisponivel com a dica', () => {
    const { view, canContinue, pendingCount } = toRequirementsChecklistView({
      action: 'booking',
      items: ['email', 'pet'],
      status: pendingStatus,
    });

    expect(canContinue).toBe(false);
    expect(pendingCount).toBe(2);
    expect(view.heading).toBe('Falta pouco para agendar');
    expect(view.summary).toBe('2 itens pendentes');
    expect(view.rows.map((row) => [row.title, row.statusLabel, row.actionLabel])).toEqual([
      ['Confirme seu e-mail', PENDING_LABEL, 'Verificar agora'],
      ['Cadastre um pet', PENDING_LABEL, 'Cadastrar pet'],
    ]);
    expect(view.primaryLabel).toBe(CONTINUE_LABEL);
    expect(view.primaryHint).toBe(CONTINUE_DISABLED_HINT);
    expect(view.retryNote).toBeNull();
  });

  it('tudo pronto: Continuar liberado, linha pronta sem acao', () => {
    const { view, canContinue, pendingCount } = toRequirementsChecklistView({
      action: 'booking',
      items: ['email', 'pet'],
      status: { missingNow: [], hasData: true, dataUpdatedAt: 1 },
    });

    expect(canContinue).toBe(true);
    expect(pendingCount).toBe(0);
    expect(view.summary).toBe(ALL_DONE_SUMMARY);
    expect(view.rows.map((row) => [row.statusLabel, row.actionLabel])).toEqual([
      [DONE_LABEL, null],
      [DONE_LABEL, null],
    ]);
    expect(view.primaryHint).toBeNull();
  });

  it('pendencia do servidor nunca fica pronta, nao tem acao e, com as conhecidas prontas, pede Tentar novamente', () => {
    const { view, canContinue, pendingCount } = toRequirementsChecklistView({
      action: 'booking',
      items: ['email'],
      others: [{ field: 'addresses', message: 'Cadastre um endereço de entrega.' }],
      status: { missingNow: [], hasData: true, dataUpdatedAt: REPORTED_AT + 1, reportedAt: REPORTED_AT },
    });

    expect(canContinue).toBe(true);
    expect(pendingCount).toBe(1);
    expect(view.rows[1]).toMatchObject({
      kind: 'server',
      title: 'Cadastre um endereço de entrega.',
      isDone: false,
      statusLabel: PENDING_LABEL,
      actionLabel: null,
    });
    expect(view.summary).toBe('1 item pendente');
    expect(view.primaryLabel).toBe(RETRY_LABEL);
    expect(view.retryNote).toBe(RETRY_NOTE);
  });

  it('pendencia do servidor com a conhecida ainda pendente: Continuar, sem nota', () => {
    const { view } = toRequirementsChecklistView({
      action: 'booking',
      items: ['pet'],
      others: [{ field: 'addresses', message: 'Cadastre um endereço de entrega.' }],
      status: pendingStatus,
    });

    expect(view.primaryLabel).toBe(CONTINUE_LABEL);
    expect(view.retryNote).toBeNull();
  });
});
