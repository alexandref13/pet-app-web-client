import { noopErrorReporter, registerErrorReporter, type ErrorContext } from '@/shared/error-reporter/error-reporter';

export type FakeReporter = {
  captures: { error: unknown; context: ErrorContext }[];
  userIds: (string | null)[];
  restore: () => void;
};

// Registra um reporter falso; chame restore() no afterEach para voltar ao noop
export function installFakeReporter(): FakeReporter {
  const fake: FakeReporter = { captures: [], userIds: [], restore: () => registerErrorReporter(noopErrorReporter) };
  registerErrorReporter({
    recordError: (error, context) => fake.captures.push({ error, context }),
    setUser: (id) => fake.userIds.push(id),
  });
  return fake;
}
