import { ApiError } from '@/data/datasource/api-error';
import {
  errorReporter,
  noopErrorReporter,
  queueErrorReports,
  recordUnexpectedError,
  registerErrorReporter,
  type ErrorContext,
  type ErrorReporter,
} from '@/shared/error-reporter/error-reporter';

const context: ErrorContext = { source: 'query', queryRoot: 'products' };

function makeReporter() {
  return { recordError: vi.fn(), setUser: vi.fn() } satisfies ErrorReporter;
}

describe('errorReporter (fachada)', () => {
  afterEach(() => registerErrorReporter(noopErrorReporter));

  it('noop por padrao: nao faz nada, nao guarda e nao lanca', () => {
    expect(() => errorReporter.recordError(new Error('x'), context)).not.toThrow();
    expect(() => errorReporter.setUser('u1')).not.toThrow();
    const reporter = makeReporter();

    registerErrorReporter(reporter);

    expect(reporter.recordError).not.toHaveBeenCalled();
    expect(reporter.setUser).not.toHaveBeenCalled();
  });

  it('registrado: repassa o erro e o contexto exatos e o usuario', () => {
    const reporter = makeReporter();
    registerErrorReporter(reporter);
    const error = new Error('x');

    errorReporter.recordError(error, context);
    errorReporter.setUser('u1');
    errorReporter.setUser(null);

    expect(reporter.recordError).toHaveBeenCalledWith(error, context);
    expect(reporter.setUser.mock.calls).toEqual([['u1'], [null]]);
  });

  it('recordUnexpectedError ignora 4xx e repassa 5xx', () => {
    const reporter = makeReporter();
    registerErrorReporter(reporter);

    recordUnexpectedError(new ApiError({ status: 404, code: 'X', message: 'x' }), context);
    recordUnexpectedError(new ApiError({ status: 500, code: 'X', message: 'x' }), context);

    expect(reporter.recordError).toHaveBeenCalledTimes(1);
  });

  describe('fila (adaptador ainda carregando)', () => {
    it('guarda ate 10 erros em ordem, descarta o 11o e entrega ao registrar', () => {
      queueErrorReports();
      const errors = Array.from({ length: 11 }, (_, index) => new Error(`e${index}`));
      errors.forEach((error) => errorReporter.recordError(error, context));
      const reporter = makeReporter();

      registerErrorReporter(reporter);

      expect(reporter.recordError.mock.calls.map(([error]) => (error as Error).message)).toEqual(
        errors.slice(0, 10).map((error) => error.message),
      );
    });

    it('guarda so o ultimo id de usuario', () => {
      queueErrorReports();
      errorReporter.setUser('u1');
      errorReporter.setUser('u2');
      const reporter = makeReporter();

      registerErrorReporter(reporter);

      expect(reporter.setUser.mock.calls).toEqual([['u2']]);
    });

    it('entrega o usuario antes dos erros da fila', () => {
      queueErrorReports();
      errorReporter.recordError(new Error('x'), context);
      errorReporter.setUser('u1');
      const calls: string[] = [];
      registerErrorReporter({
        recordError: () => calls.push('erro'),
        setUser: () => calls.push('usuario'),
      });

      expect(calls).toEqual(['usuario', 'erro']);
    });

    it('registrar o noop descarta o que estava na fila', () => {
      queueErrorReports();
      errorReporter.recordError(new Error('x'), context);
      errorReporter.setUser('u1');
      registerErrorReporter(noopErrorReporter);
      const reporter = makeReporter();

      registerErrorReporter(reporter);

      expect(reporter.recordError).not.toHaveBeenCalled();
      expect(reporter.setUser).not.toHaveBeenCalled();
    });
  });

  it('um adaptador que lanca nao quebra quem chamou', () => {
    registerErrorReporter({
      recordError: () => {
        throw new Error('sdk quebrou');
      },
      setUser: () => {
        throw new Error('sdk quebrou');
      },
    });

    expect(() => errorReporter.recordError(new Error('x'), context)).not.toThrow();
    expect(() => errorReporter.setUser('u1')).not.toThrow();
  });
});
