import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/data/datasource/api-error';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import { NEW_PHOTO_STATUS, REMOVE_PHOTO_STATUS, usePetForm } from '@/modules/pets/controllers/use-pet-form';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import type { Pet } from '@/modules/pets/data/models/pet';
import { toPet } from '@/modules/pets/data/repository/pets-repository';
import { PetForm } from '@/modules/pets/presentation/components/PetForm/PetForm';
import {
  IMAGE_MODERATION_UNAVAILABLE_MESSAGE,
  IMAGE_REJECTED_MESSAGE,
} from '@/shared/helpers/is-rejected-image-error';
import { IMAGE_TOO_LARGE_MESSAGE } from '@/shared/validation/image-file';
import { imageDto, makeImageFile } from '@/test/support/images';
import { PET_ID, PHOTO_ID, petDto, petNotFoundError } from '@/test/support/pets';
import { createTestClient } from '@/test/support/query-client';

vi.mock('@/modules/pets/data/datasource/pets-datasource');
vi.mock('@/data/datasource/images-datasource');

const UPLOADED_ID = 'b7e6d5c4-3a2b-4c1d-8e9f-0a1b2c3d4e5f';

type HarnessProps = { pet?: Pet; onSaved?: (pet: Pet) => void; onNotFound?: () => void };

function Harness({ pet, onSaved = vi.fn(), onNotFound = vi.fn() }: HarnessProps) {
  const form = usePetForm({ pet, onSaved, onNotFound });
  return (
    <>
      <h1 id="page-title">Pet</h1>
      <PetForm {...form} cancelTo="/pets" />
    </>
  );
}

function renderForm(props: HarnessProps = {}, client: QueryClient = createTestClient()) {
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Harness {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const rerender = (next: HarnessProps) =>
    view.rerender(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Harness {...next} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  return { ...view, rerender };
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

async function fillValid() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nome'), ' Thor ');
  await user.type(screen.getByLabelText('Raça'), 'Golden Retriever');
  await user.click(screen.getByRole('radio', { name: 'Grande' }));
  await user.click(screen.getByRole('radio', { name: 'Macho' }));
}

const photoInput = () => screen.getByLabelText<HTMLInputElement>('Arquivo da foto');
const photoButton = () => screen.getByRole('button', { name: /^(Escolher|Trocar) foto$/ });

describe('usePetForm', () => {
  beforeEach(() => {
    vi.mocked(petsDatasource.create).mockResolvedValue(petDto);
    vi.mocked(petsDatasource.update).mockResolvedValue(petDto);
    vi.mocked(imagesDatasource.upload).mockResolvedValue({ ...imageDto, id: UPLOADED_ID });
    vi.mocked(imagesDatasource.remove).mockResolvedValue(undefined);
  });

  describe('cadastro', () => {
    it('mostra os campos; Vacinado e Castrado comecam em "Nao informado"', () => {
      renderForm();

      expect(screen.getByRole('group', { name: 'Foto do pet' })).toBeInTheDocument();
      expect(screen.getByLabelText('Nome')).toHaveValue('');
      expect(screen.getByLabelText('Raça')).toHaveValue('');
      expect(screen.getByRole('group', { name: 'Porte' })).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Sexo' })).toBeInTheDocument();
      screen.getAllByRole('radio', { name: 'Não informado' }).forEach((radio) => expect(radio).toBeChecked());
      expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2);
      expect(screen.getByLabelText('Alergias ou cuidados especiais (opcional)')).toHaveAccessibleDescription('0/500');
      expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/pets');
    });

    it('contador N/500 acompanha o texto e fica em erro acima do limite', async () => {
      renderForm();
      const notes = screen.getByLabelText('Alergias ou cuidados especiais (opcional)');

      await userEvent.type(notes, 'Alergia');
      expect(notes).toHaveAccessibleDescription('7/500');

      await userEvent.clear(notes);
      await userEvent.click(notes);
      await userEvent.paste('x'.repeat(501));
      expect(screen.getByText('501/500')).toHaveClass('hintError');
    });

    it('invalido: nenhuma requisicao, mensagens ligadas aos campos e foco no primeiro', async () => {
      renderForm();
      await userEvent.type(screen.getByLabelText('Nome'), '   ');

      await save();

      expect(petsDatasource.create).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('Informe o nome do pet.');
      expect(screen.getByLabelText('Raça')).toHaveAccessibleDescription('Informe a raça do pet.');
      expect(screen.getByRole('group', { name: 'Porte' })).toHaveAccessibleDescription('Informe o porte do pet.');
      expect(screen.getByRole('group', { name: 'Sexo' })).toHaveAccessibleDescription('Informe o sexo do pet.');
      expect(screen.getByLabelText('Nome')).toHaveFocus();
    });

    it('so porte e sexo faltando: foco vai para o primeiro radio do Porte', async () => {
      renderForm();
      await userEvent.type(screen.getByLabelText('Nome'), 'Thor');
      await userEvent.type(screen.getByLabelText('Raça'), 'SRD');

      await save();

      expect(screen.getByRole('radio', { name: 'Pequeno' })).toHaveFocus();
    });

    it('valido: POST com as 7 chaves (opcional vazio = null), sem foto, e onSaved com o pet', async () => {
      const onSaved = vi.fn();
      renderForm({ onSaved });
      await fillValid();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledWith(toPet(petDto)));
      expect(petsDatasource.create).toHaveBeenCalledWith({
        name: 'Thor',
        size: 'BIG',
        breed: 'Golden Retriever',
        sex: 'MALE',
        is_vaccinated: null,
        is_neutered: null,
        special_care: null,
      });
      expect(imagesDatasource.upload).not.toHaveBeenCalled();
    });

    it('clique duplo no Salvar: uma requisicao', async () => {
      let release!: () => void;
      vi.mocked(petsDatasource.create).mockReturnValue(
        new Promise((resolve) => {
          release = () => resolve(petDto);
        }),
      );
      renderForm();
      await fillValid();
      const button = screen.getByRole('button', { name: 'Salvar' });

      act(() => {
        button.click();
        button.click();
      });

      await waitFor(() => expect(petsDatasource.create).toHaveBeenCalledTimes(1));
      expect(screen.getByRole('button', { name: 'Salvar' })).toHaveAttribute('aria-busy', 'true');
      await act(async () => release());
      expect(petsDatasource.create).toHaveBeenCalledTimes(1);
    });

    it('422 do servidor: erro nos campos e foco no primeiro', async () => {
      vi.mocked(petsDatasource.create).mockRejectedValue(
        new ApiError({
          status: 422,
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos.',
          details: [
            { field: 'special_care', message: 'Use até 500 caracteres.' },
            { field: 'breed', message: 'A raça deve ter até 60 caracteres.' },
          ],
        }),
      );
      renderForm();
      await fillValid();

      await save();

      await waitFor(() => expect(screen.getByLabelText('Raça')).toHaveFocus());
      expect(screen.getByLabelText('Raça')).toHaveAccessibleDescription('A raça deve ter até 60 caracteres.');
      expect(screen.getByLabelText('Alergias ou cuidados especiais (opcional)')).toHaveAccessibleDescription(
        '0/500 Use até 500 caracteres.',
      );
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('erro geral (ex.: imagem em uso): FormAlert com a mensagem e a foto escolhida continua', async () => {
      vi.mocked(petsDatasource.create).mockRejectedValue(
        new ApiError({ status: 409, code: 'IMAGE_ALREADY_IN_USE', message: 'A imagem já está em uso.' }),
      );
      renderForm();
      await fillValid();
      await userEvent.upload(photoInput(), makeImageFile());

      await save();

      expect(await screen.findByRole('alert')).toHaveTextContent('A imagem já está em uso.');
      expect(screen.getByText(NEW_PHOTO_STATUS)).toBeInTheDocument();
    });
  });

  describe('foto', () => {
    it('arquivo grande demais: erro no campo da foto, nada enviado', async () => {
      renderForm();

      await userEvent.upload(photoInput(), makeImageFile({ size: 11 * 1024 * 1024 }));

      expect(photoButton()).toHaveAccessibleDescription(IMAGE_TOO_LARGE_MESSAGE);
      expect(imagesDatasource.upload).not.toHaveBeenCalled();
    });

    it('a foto so sobe ao salvar e o id vai no POST', async () => {
      renderForm();
      await fillValid();
      await userEvent.upload(photoInput(), makeImageFile());
      expect(screen.getByText(NEW_PHOTO_STATUS)).toBeInTheDocument();
      expect(imagesDatasource.upload).not.toHaveBeenCalled();

      await save();

      await waitFor(() => expect(petsDatasource.create).toHaveBeenCalledTimes(1));
      expect(imagesDatasource.upload).toHaveBeenCalledTimes(1);
      expect(vi.mocked(petsDatasource.create).mock.calls[0][0].photo_image_id).toBe(UPLOADED_ID);
    });

    it('IMAGE_REJECTED: mensagem fixa na foto, rascunho volta a salva e foco no botao da foto', async () => {
      vi.mocked(imagesDatasource.upload).mockRejectedValue(
        new ApiError({ status: 422, code: 'IMAGE_REJECTED', message: 'Conteúdo impróprio.' }),
      );
      renderForm();
      await fillValid();
      await userEvent.upload(photoInput(), makeImageFile());

      await save();

      await waitFor(() => expect(photoButton()).toHaveFocus());
      expect(photoButton()).toHaveAccessibleName('Escolher foto');
      expect(photoButton()).toHaveAccessibleDescription(IMAGE_REJECTED_MESSAGE);
      expect(screen.queryByText(NEW_PHOTO_STATUS)).not.toBeInTheDocument();
      expect(petsDatasource.create).not.toHaveBeenCalled();
    });

    it('503 da verificacao: mensagem na foto, arquivo mantido e o segundo Salvar envia de novo', async () => {
      vi.mocked(imagesDatasource.upload)
        .mockRejectedValueOnce(
          new ApiError({ status: 503, code: 'IMAGE_MODERATION_UNAVAILABLE', message: 'Indisponível.' }),
        )
        .mockResolvedValue({ ...imageDto, id: UPLOADED_ID });
      const onSaved = vi.fn();
      renderForm({ onSaved });
      await fillValid();
      await userEvent.upload(photoInput(), makeImageFile());

      await save();

      await waitFor(() => expect(photoButton()).toHaveFocus());
      expect(photoButton()).toHaveAccessibleDescription(`${IMAGE_MODERATION_UNAVAILABLE_MESSAGE} ${NEW_PHOTO_STATUS}`);

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalled());
      expect(imagesDatasource.upload).toHaveBeenCalledTimes(2);
      expect(vi.mocked(petsDatasource.create).mock.calls[0][0].photo_image_id).toBe(UPLOADED_ID);
    });
  });

  describe('edicao', () => {
    const savedPet = toPet({
      ...petDto,
      special_care: 'Alergia',
      photo_image_id: PHOTO_ID,
      photo_url: `http://localhost:8080/images/${PHOTO_ID}`,
    });

    it('pre-preenche uma vez: um refetch com dados novos nao apaga o digitado', async () => {
      const { rerender } = renderForm({ pet: savedPet });
      expect(screen.getByLabelText('Nome')).toHaveValue('Thor');
      expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked();
      expect(within(screen.getByRole('group', { name: 'Vacinado' })).getByRole('radio', { name: 'Sim' })).toBeChecked();
      const nameInput = screen.getByLabelText('Nome');

      await userEvent.clear(nameInput);
      await userEvent.type(nameInput, 'Thorzinho');
      rerender({ pet: { ...savedPet, breed: 'Labrador', updatedAt: '2026-12-01T00:00:00Z' } });

      expect(screen.getByLabelText('Nome')).toBe(nameInput);
      expect(nameInput).toHaveValue('Thorzinho');
      expect(screen.getByLabelText('Raça')).toHaveValue('Golden Retriever');
    });

    it('outro pet (id novo) preenche de novo', () => {
      const { rerender } = renderForm({ pet: savedPet });

      rerender({ pet: { ...savedPet, id: 'outro', name: 'Mel' } });

      expect(screen.getByLabelText('Nome')).toHaveValue('Mel');
    });

    it('foto intocada: PUT sem photo_image_id; 7 chaves', async () => {
      const onSaved = vi.fn();
      renderForm({ pet: savedPet, onSaved });

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalled());
      const [id, body] = vi.mocked(petsDatasource.update).mock.calls[0];
      expect(id).toBe(PET_ID);
      expect(body).toEqual({
        name: 'Thor',
        size: 'BIG',
        breed: 'Golden Retriever',
        sex: 'MALE',
        is_vaccinated: true,
        is_neutered: null,
        special_care: 'Alergia',
      });
    });

    it('"Remover foto" envia photo_image_id null', async () => {
      renderForm({ pet: savedPet });

      await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }));
      expect(screen.getByText(REMOVE_PHOTO_STATUS)).toBeInTheDocument();
      await save();

      await waitFor(() => expect(petsDatasource.update).toHaveBeenCalled());
      expect(vi.mocked(petsDatasource.update).mock.calls[0][1].photo_image_id).toBeNull();
    });

    it('PET_NOT_FOUND depois do upload: apaga a imagem enviada e chama onNotFound', async () => {
      vi.mocked(petsDatasource.update).mockRejectedValue(petNotFoundError());
      const onNotFound = vi.fn();
      const onSaved = vi.fn();
      renderForm({ pet: savedPet, onNotFound, onSaved });
      await userEvent.upload(photoInput(), makeImageFile());

      await save();

      await waitFor(() => expect(onNotFound).toHaveBeenCalledTimes(1));
      expect(imagesDatasource.remove).toHaveBeenCalledWith(UPLOADED_ID);
      expect(onSaved).not.toHaveBeenCalled();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
