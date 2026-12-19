import {
  formatTriState,
  NO_SPECIAL_CARE,
  petInitials,
  toPetCardView,
  toPetDetailView,
} from '@/modules/pets/service/pet-labels';
import { otherPet, pet } from '@/test/support/pets';

describe('pet-labels', () => {
  it.each([
    [true, 'Sim'],
    [false, 'Não'],
    [null, 'Não informado'],
  ])('tri-estado %j → %s', (value, label) => {
    expect(formatTriState(value)).toBe(label);
  });

  it.each([
    ['Thor', 'T'],
    ['mel maria', 'MM'],
    ['  Bob   Esponja Calça ', 'BE'],
    ['Ícaro', 'Í'],
    ['', '?'],
  ])('iniciais de %j → %s', (name, initials) => {
    expect(petInitials(name)).toBe(initials);
  });

  it('cartao: subtitulo, porte, selo de vacinado e nome acessivel', () => {
    expect(toPetCardView(pet)).toEqual({
      id: pet.id,
      name: 'Thor',
      subtitle: 'Golden Retriever · Macho',
      sizeLabel: 'Grande',
      isVaccinated: true,
      accessibleName: 'Thor, Golden Retriever, porte grande, macho',
      photoUrl: null,
      initials: 'T',
    });
    expect(toPetCardView(otherPet)).toMatchObject({
      subtitle: 'Shih-tzu · Fêmea',
      isVaccinated: false,
      accessibleName: 'Mel, Shih-tzu, porte pequeno, fêmea',
    });
    // "Não informado" também não ganha o selo
    expect(toPetCardView({ ...pet, isVaccinated: null }).isVaccinated).toBe(false);
  });

  it('ficha: dados curtos e linhas', () => {
    const view = toPetDetailView(pet);

    expect(view.stats).toEqual([
      { label: 'Porte', value: 'Grande' },
      { label: 'Sexo', value: 'Macho' },
      { label: 'Castrado', value: 'Não informado' },
    ]);
    expect(view.details).toEqual([
      { label: 'Raça', value: 'Golden Retriever' },
      { label: 'Vacinado', value: 'Sim' },
      { label: 'Alergias ou cuidados especiais', value: NO_SPECIAL_CARE },
    ]);
    expect(NO_SPECIAL_CARE).toBe('Nenhum informado');
    expect(toPetDetailView({ ...pet, specialCare: 'Alergia a frango' }).details[2].value).toBe('Alergia a frango');
  });
});
