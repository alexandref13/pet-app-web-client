import {
  EMPTY_PET_FORM_VALUES,
  fromTriState,
  PET_FORM_FIELDS,
  toPetFormValues,
  toPetInput,
  toTriState,
} from '@/modules/pets/service/pet-form-mapper';
import { pet } from '@/test/support/pets';

describe('pet-form-mapper', () => {
  it.each([
    ['yes', true],
    ['no', false],
    ['unknown', null],
  ] as const)('tri-estado %s ↔ %j', (tri, value) => {
    expect(fromTriState(tri)).toBe(value);
    expect(toTriState(value)).toBe(tri);
  });

  it('pet novo comeca vazio com Vacinado e Castrado em "Nao informado"', () => {
    expect(EMPTY_PET_FORM_VALUES).toEqual({
      name: '',
      breed: '',
      size: '',
      sex: '',
      isVaccinated: 'unknown',
      isNeutered: 'unknown',
      specialCare: '',
    });
  });

  it('toPetInput apara textos e manda null no opcional vazio', () => {
    expect(
      toPetInput({
        name: '  Thor ',
        breed: ' SRD ',
        size: 'MID',
        sex: 'FEMALE',
        isVaccinated: 'no',
        isNeutered: 'unknown',
        specialCare: '   ',
      }),
    ).toEqual({
      name: 'Thor',
      breed: 'SRD',
      size: 'MID',
      sex: 'FEMALE',
      isVaccinated: false,
      isNeutered: null,
      specialCare: null,
    });
  });

  it('toPetFormValues preenche a partir do pet salvo', () => {
    expect(toPetFormValues({ ...pet, specialCare: 'Alergia' })).toEqual({
      name: 'Thor',
      breed: 'Golden Retriever',
      size: 'BIG',
      sex: 'MALE',
      isVaccinated: 'yes',
      isNeutered: 'unknown',
      specialCare: 'Alergia',
    });
  });

  it('campos do formulario = camelCase dos fields do backend, na ordem da tela', () => {
    expect(PET_FORM_FIELDS).toEqual(['name', 'breed', 'size', 'sex', 'isVaccinated', 'isNeutered', 'specialCare']);
  });
});
