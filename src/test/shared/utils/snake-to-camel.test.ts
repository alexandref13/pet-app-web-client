import { snakeToCamelPath } from '@/shared/utils/snake-to-camel';

describe('snakeToCamelPath', () => {
  it('deve converter cada segmento do caminho', () => {
    expect(snakeToCamelPath('address.zip_code')).toBe('address.zipCode');
    expect(snakeToCamelPath('new_password_confirmation')).toBe('newPasswordConfirmation');
    expect(snakeToCamelPath('email')).toBe('email');
  });
});
