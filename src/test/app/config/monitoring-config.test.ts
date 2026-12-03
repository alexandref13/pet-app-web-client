import { toMonitoringConfig } from '@/app/config/monitoring-config';

const base = { environment: undefined, release: undefined, isProduction: true };

describe('toMonitoringConfig', () => {
  it.each([undefined, '', '   '])('AC1: DSN %j desliga o monitoramento', (dsn) => {
    expect(toMonitoringConfig({ ...base, dsn })).toBeNull();
  });

  it('AC2: fora de build de producao fica desligado mesmo com DSN', () => {
    expect(toMonitoringConfig({ ...base, dsn: 'https://k@o0.ingest.sentry.io/1', isProduction: false })).toBeNull();
  });

  it('com DSN em producao: tira espacos e usa o ambiente padrao', () => {
    expect(toMonitoringConfig({ ...base, dsn: '  https://k@o0.ingest.sentry.io/1  ' })).toEqual({
      dsn: 'https://k@o0.ingest.sentry.io/1',
      environment: 'production',
      release: undefined,
    });
  });

  it('usa o ambiente informado (sem espacos) e a release; release vazia vira undefined', () => {
    const dsn = 'https://k@o0.ingest.sentry.io/1';

    expect(toMonitoringConfig({ ...base, dsn, environment: ' staging ', release: 'pet-app-web@abc' })).toMatchObject({
      environment: 'staging',
      release: 'pet-app-web@abc',
    });
    expect(toMonitoringConfig({ ...base, dsn, release: '' })?.release).toBeUndefined();
  });
});
