import { meDatasource } from '@/data/datasource/me-datasource';
import { meRepository, toUser } from '@/data/repository/me-repository';
import { customerMeDto } from '@/test/support/session';

vi.mock('@/data/datasource/me-datasource');

describe('toUser', () => {
  it('deve mapear snake_case para camelCase', () => {
    const user = toUser({
      ...customerMeDto,
      email_verified: false,
      birth_date: '2000-01-02',
      pet_ids: ['p1'],
      address: {
        zip_code: '01001000',
        street: 'Rua A',
        number: '1',
        complement: ' ',
        neighborhood: 'Centro',
        city: 'SP',
        state: 'SP',
      },
    });

    expect(user).toMatchObject({
      name: 'Ana Souza',
      phone: '11987654321',
      isEmailVerified: false,
      birthDate: '2000-01-02',
      petIds: ['p1'],
      address: { zipCode: '01001000', complement: null },
      photoImageId: null,
      photoUrl: null,
      createdAt: customerMeDto.created_at,
    });
  });

  it('deve manter endereco null', () => {
    expect(toUser(customerMeDto).address).toBeNull();
  });
});

describe('meRepository', () => {
  it('deve buscar pelo datasource e converter', async () => {
    vi.mocked(meDatasource.get).mockResolvedValue(customerMeDto);

    await expect(meRepository.get()).resolves.toMatchObject({ email: 'cliente@petapp.local', isEmailVerified: true });
  });
});
