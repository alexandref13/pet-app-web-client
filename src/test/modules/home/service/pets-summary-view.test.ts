import { toPet } from '@/data/repository/pets-repository';
import { PETS_SUMMARY_LIMIT, petCountLabel, toPetsSummaryView } from '@/modules/home/service/pets-summary-view';
import { OTHER_PET_ID, otherPet, PET_ID, pet, petDto } from '@/test/support/pets';

const PET_IDS = [
  'a1000000-0000-4000-8000-000000000001',
  'a1000000-0000-4000-8000-000000000002',
  'a1000000-0000-4000-8000-000000000003',
];

describe('petCountLabel', () => {
  it.each([
    [0, 'Você ainda não cadastrou pets'],
    [1, 'Você tem 1 pet cadastrado'],
    [4, 'Você tem 4 pets cadastrados'],
  ])('%i → %s', (count, label) => {
    expect(petCountLabel(count)).toBe(label);
  });
});

describe('toPetsSummaryView', () => {
  it('sem pets: vazio, com a contagem zero e nenhuma linha', () => {
    expect(toPetsSummaryView([])).toEqual({ countLabel: 'Você ainda não cadastrou pets', isEmpty: true, rows: [] });
  });

  it('linha com iniciais, "<Raça> · <Porte>" e a foto', () => {
    const withPhoto = { ...pet, photoUrl: '/api/images/387f39a7-0f4e-42a4-ab49-f60c8a069ed7' };

    expect(toPetsSummaryView([withPhoto, otherPet])).toEqual({
      countLabel: 'Você tem 2 pets cadastrados',
      isEmpty: false,
      rows: [
        {
          id: PET_ID,
          name: 'Thor',
          subtitle: 'Golden Retriever · Grande',
          photoUrl: withPhoto.photoUrl,
          initials: 'T',
        },
        { id: OTHER_PET_ID, name: 'Mel', subtitle: 'Shih-tzu · Pequeno', photoUrl: null, initials: 'M' },
      ],
    });
  });

  it('5 pets: a contagem e de todos, as linhas sao as 3 primeiras na ordem da API', () => {
    const pets = [
      pet,
      otherPet,
      toPet({ ...petDto, id: PET_IDS[0], name: 'Zeca' }),
      toPet({ ...petDto, id: PET_IDS[1], name: 'Bento' }),
      toPet({ ...petDto, id: PET_IDS[2], name: 'Amora' }),
    ];

    const view = toPetsSummaryView(pets);

    expect(PETS_SUMMARY_LIMIT).toBe(3);
    expect(view.countLabel).toBe('Você tem 5 pets cadastrados');
    expect(view.rows.map((row) => row.name)).toEqual(['Thor', 'Mel', 'Zeca']);
  });
});
