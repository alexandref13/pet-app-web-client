import type { MonitoringConfig } from '@/app/config/monitoring-config';
import { noopErrorReporter, type ErrorReporter } from '@/shared/error-reporter/error-reporter';

const config: MonitoringConfig = { dsn: 'https://k@o0.ingest.sentry.io/1', environment: 'production', release: undefined };

// Módulos novos a cada teste: registerServices é idempotente por módulo e a fachada guarda estado
async function loadServices() {
  vi.resetModules();
  const facade = await import('@/shared/error-reporter/error-reporter');
  const { registerServices } = await import('@/app/services');
  return { registerServices, facade };
}

function makeReporter() {
  return { recordError: vi.fn(), setUser: vi.fn() } satisfies ErrorReporter;
}

describe('registerServices', () => {
  afterEach(async () => {
    const { registerErrorReporter } = await import('@/shared/error-reporter/error-reporter');
    registerErrorReporter(noopErrorReporter);
  });

  it('sem config de monitoramento nao lanca no jsdom', async () => {
    const { registerServices } = await loadServices();

    expect(() => registerServices(null)).not.toThrow();
  });

  it('AC1: sem config de monitoramento nao carrega o adaptador e o noop continua', async () => {
    const { registerServices, facade } = await loadServices();
    const load = vi.fn();

    registerServices(null, load);
    const reporter = makeReporter();
    facade.errorReporter.recordError(new Error('x'), { source: 'query' });

    expect(load).not.toHaveBeenCalled();
    facade.registerErrorReporter(reporter);
    expect(reporter.recordError).not.toHaveBeenCalled();
  });

  it('com config: carrega uma vez (idempotente), cria o adaptador e entrega a fila', async () => {
    const { registerServices, facade } = await loadServices();
    const reporter = makeReporter();
    const createSentryErrorReporter = vi.fn().mockReturnValue(reporter);
    const load = vi.fn().mockResolvedValue({ createSentryErrorReporter });

    registerServices(config, load);
    registerServices(config, load);
    const error = new Error('antes do SDK');
    facade.errorReporter.recordError(error, { source: 'query' });
    await vi.waitFor(() => expect(createSentryErrorReporter).toHaveBeenCalledWith(config));

    expect(load).toHaveBeenCalledTimes(1);
    expect(reporter.recordError).toHaveBeenCalledWith(error, { source: 'query' });
  });

  it('import que falha: volta ao noop, descarta a fila em silencio e o app segue', async () => {
    const { registerServices, facade } = await loadServices();
    registerServices(config, vi.fn().mockRejectedValue(new Error('chunk bloqueado')));
    facade.errorReporter.recordError(new Error('x'), { source: 'query' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const reporter = makeReporter();

    facade.registerErrorReporter(reporter);

    expect(reporter.recordError).not.toHaveBeenCalled();
    expect(() => facade.errorReporter.recordError(new Error('y'), { source: 'query' })).not.toThrow();
  });

  it('adaptador que lanca ao iniciar tambem deixa o noop', async () => {
    const { registerServices, facade } = await loadServices();
    const load = vi.fn().mockResolvedValue({
      createSentryErrorReporter: () => {
        throw new Error('init falhou');
      },
    });

    registerServices(config, load);
    await new Promise((resolve) => setTimeout(resolve, 0));
    facade.errorReporter.recordError(new Error('x'), { source: 'query' });
    const reporter = makeReporter();
    facade.registerErrorReporter(reporter);

    expect(reporter.recordError).not.toHaveBeenCalled();
  });
});
