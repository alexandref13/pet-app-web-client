import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import type { User } from '@/data/models/user';
import { meKeys } from '@/data/queries/me-keys';
import { toUser } from '@/data/repository/me-repository';
import { useEditProfileForm } from '@/modules/account/controllers/use-edit-profile-form';
import { profileDatasource } from '@/modules/account/data/datasource/profile-datasource';
import { EditProfileForm } from '@/modules/account/presentation/components/EditProfileForm/EditProfileForm';
import { PHONE_HINT } from '@/modules/account/service/account-texts';
import {
  IMAGE_MODERATION_UNAVAILABLE_MESSAGE,
  IMAGE_REJECTED_MESSAGE,
} from '@/shared/helpers/is-rejected-image-error';
import { NEW_PHOTO_STATUS, REMOVE_PHOTO_STATUS } from '@/shared/helpers/photo-draft-status';
import { serviceUnavailableError, tooManyRequestsError, validationError } from '@/test/support/account';
import { imageDto, makeImageFile } from '@/test/support/images';
import { createTestClient } from '@/test/support/query-client';
import { customerMeDto, customerUser } from '@/test/support/session';

vi.mock('@/modules/account/data/datasource/profile-datasource');
vi.mock('@/data/datasource/images-datasource');

const UPLOADED_ID = 'b7e6d5c4-3a2b-4c1d-8e9f-0a1b2c3d4e5f';
const TODAY = '2026-12-19';
const userWithPhoto: User = toUser({
  ...customerMeDto,
  birth_date: '1990-05-20',
  photo_image_id: '387f39a7-0f4e-42a4-ab49-f60c8a069ed7',
  photo_url: 'http://localhost:8080/images/387f39a7',
});

type HarnessProps = { user?: User; onSaved?: () => void };

function Harness({ user = customerUser, onSaved = vi.fn() }: HarnessProps) {
  const form = useEditProfileForm({ user, onSaved, today: () => TODAY });
  return (
    <>
      <h1 id="page-title">Editar perfil</h1>
      <EditProfileForm {...form} cancelTo="/conta" />
    </>
  );
}

function renderForm(props: HarnessProps = {}, client: QueryClient = createTestClient()) {
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Harness {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
const photoGroup = () => screen.getByRole('group', { name: 'Foto de perfil' });
const photoButton = () => within(photoGroup()).getByRole('button', { name: /^(Escolher|Trocar) foto$/ });

async function choosePhoto() {
  await userEvent.upload(screen.getByLabelText<HTMLInputElement>('Arquivo da foto'), makeImageFile());
}

describe('useEditProfileForm', () => {
  beforeEach(() => {
    vi.mocked(profileDatasource.update).mockResolvedValue(customerMeDto);
    vi.mocked(imagesDatasource.upload).mockResolvedValue({ ...imageDto, id: UPLOADED_ID });
    vi.mocked(imagesDatasource.remove).mockResolvedValue(undefined);
  });

  it('pre-preenche com o /me: nome, celular mascarado (com a dica) e nascimento com max = hoje', () => {
    renderForm({ user: userWithPhoto });

    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Souza');
    expect(screen.getByLabelText('Celular')).toHaveValue('(11) 98765-4321');
    expect(screen.getByLabelText('Celular')).toHaveAccessibleDescription(PHONE_HINT);
    expect(screen.getByLabelText('Data de nascimento (opcional)')).toHaveValue('1990-05-20');
    expect(screen.getByLabelText('Data de nascimento (opcional)')).toHaveAttribute('max', TODAY);
    expect(within(photoGroup()).getByRole('img', { name: 'Sua foto' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/conta');
  });

  it('salvar so os dados: PUT /me com phone, birth_date null e SEM photo_image_id; grava o /me e chama onSaved', async () => {
    const saved = { ...customerMeDto, name: 'Ana Maria' };
    vi.mocked(profileDatasource.update).mockResolvedValue(saved);
    const onSaved = vi.fn();
    const client = renderForm({ user: userWithPhoto, onSaved });
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText('Nome'));
    await user.type(screen.getByLabelText('Nome'), '  Ana Maria ');
    await user.clear(screen.getByLabelText('Data de nascimento (opcional)'));

    await save();

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    const body = vi.mocked(profileDatasource.update).mock.calls[0][0];
    expect(body).toEqual({ name: 'Ana Maria', phone: '11987654321', birth_date: null });
    expect(Object.hasOwn(body, 'photo_image_id')).toBe(false);
    expect(imagesDatasource.upload).not.toHaveBeenCalled();
    expect(client.getQueryData(meKeys.detail())).toEqual(toUser(saved));
  });

  it('campos desabilitados enquanto salva; dois cliques = um PUT', async () => {
    let resolve!: () => void;
    vi.mocked(profileDatasource.update).mockImplementation(
      () => new Promise((done) => (resolve = () => done(customerMeDto))),
    );
    renderForm();
    const user = userEvent.setup();

    await user.dblClick(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(screen.getByLabelText('Nome')).toBeDisabled());
    expect(screen.getByLabelText('Celular')).toBeDisabled();
    expect(screen.getByLabelText('Data de nascimento (opcional)')).toBeDisabled();
    expect(photoButton()).toBeDisabled();
    expect(profileDatasource.update).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
  });

  it('invalido no cliente: nenhuma requisicao e foco no primeiro campo com erro', async () => {
    renderForm();
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText('Celular'));
    await user.type(screen.getByLabelText('Celular'), '119');
    await user.type(screen.getByLabelText('Data de nascimento (opcional)'), TODAY);

    await save();

    await waitFor(() => expect(screen.getByLabelText('Celular')).toHaveFocus());
    expect(profileDatasource.update).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Celular')).toHaveAccessibleDescription(
      `${PHONE_HINT} Informe um telefone válido com DDD.`,
    );
    expect(screen.getByLabelText('Data de nascimento (opcional)')).toHaveAccessibleDescription(
      'A data de nascimento deve estar no passado.',
    );
  });

  it('422 do servidor: nome e celular nos campos (foco no primeiro), photo_image_id no campo da foto', async () => {
    vi.mocked(profileDatasource.update).mockRejectedValue(
      validationError([
        { field: 'phone', message: 'Informe um telefone válido com DDD.' },
        { field: 'name', message: 'O nome deve ter entre 2 e 100 caracteres.' },
        { field: 'photo_image_id', message: 'Imagem inválida.' },
      ]),
    );
    renderForm();

    await save();

    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus());
    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('O nome deve ter entre 2 e 100 caracteres.');
    expect(screen.getByLabelText('Celular')).toHaveAttribute('aria-invalid', 'true');
    expect(photoButton()).toHaveAccessibleDescription('Imagem inválida.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('422 so em photo_image_id: mensagem e foco no campo da foto, sem alerta geral', async () => {
    vi.mocked(profileDatasource.update).mockRejectedValue(
      validationError([{ field: 'photo_image_id', message: 'Imagem inválida.' }]),
    );
    renderForm();

    await save();

    await waitFor(() => expect(photoButton()).toHaveFocus());
    expect(photoButton()).toHaveAccessibleDescription('Imagem inválida.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('foto nova: upload antes e o id vai no PUT', async () => {
    renderForm();
    await choosePhoto();
    expect(photoButton()).toHaveAccessibleDescription(NEW_PHOTO_STATUS);

    await save();

    await waitFor(() =>
      expect(profileDatasource.update).toHaveBeenCalledWith(expect.objectContaining({ photo_image_id: UPLOADED_ID })),
    );
  });

  it('remover foto: photo_image_id null', async () => {
    renderForm({ user: userWithPhoto });
    await userEvent.click(within(photoGroup()).getByRole('button', { name: 'Remover foto' }));
    expect(photoButton()).toHaveAccessibleDescription(REMOVE_PHOTO_STATUS);

    await save();

    await waitFor(() =>
      expect(profileDatasource.update).toHaveBeenCalledWith(expect.objectContaining({ photo_image_id: null })),
    );
  });

  it('IMAGE_REJECTED: mensagem fixa na foto, rascunho volta para manter e foco no botao da foto', async () => {
    vi.mocked(imagesDatasource.upload).mockRejectedValue(
      new ApiError({ status: 422, code: 'IMAGE_REJECTED', message: 'Conteúdo impróprio.' }),
    );
    renderForm();
    await choosePhoto();

    await save();

    await waitFor(() => expect(photoButton()).toHaveFocus());
    expect(photoButton()).toHaveAccessibleName('Escolher foto');
    expect(photoButton()).toHaveAccessibleDescription(IMAGE_REJECTED_MESSAGE);
    expect(profileDatasource.update).not.toHaveBeenCalled();
  });

  it('503 da verificacao: mensagem na foto e o arquivo continua escolhido', async () => {
    vi.mocked(imagesDatasource.upload).mockRejectedValueOnce(
      new ApiError({ status: 503, code: 'IMAGE_MODERATION_UNAVAILABLE', message: 'Indisponível.' }),
    );
    renderForm();
    await choosePhoto();

    await save();

    await waitFor(() => expect(photoButton()).toHaveFocus());
    expect(photoButton()).toHaveAccessibleDescription(`${IMAGE_MODERATION_UNAVAILABLE_MESSAGE} ${NEW_PHOTO_STATUS}`);
    await save();
    await waitFor(() =>
      expect(profileDatasource.update).toHaveBeenCalledWith(expect.objectContaining({ photo_image_id: UPLOADED_ID })),
    );
  });

  it.each([
    ['413', new ApiError({ status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'A imagem deve ter até 10 MB.' })],
    ['INVALID_IMAGE', new ApiError({ status: 422, code: 'INVALID_IMAGE', message: 'Arquivo de imagem inválido.' })],
  ])('upload recusado (%s): mensagem do servidor no campo da foto', async (_label, failure) => {
    vi.mocked(imagesDatasource.upload).mockRejectedValue(failure);
    renderForm();
    await choosePhoto();

    await save();

    await waitFor(() => expect(photoButton()).toHaveAccessibleDescription(failure.message));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['429', tooManyRequestsError(), 'Muitas tentativas. Tente novamente em 15 min.'],
    [
      '507',
      new ApiError({ status: 507, code: 'STORAGE_QUOTA_EXCEEDED', message: 'Espaço para fotos esgotado.' }),
      'Espaço para fotos esgotado.',
    ],
  ])('upload parado por limite (%s): mensagem no campo da foto e arquivo mantido', async (_label, failure, message) => {
    vi.mocked(imagesDatasource.upload).mockRejectedValue(failure);
    renderForm();
    await choosePhoto();

    await save();

    await waitFor(() => expect(photoButton()).toHaveFocus());
    expect(photoButton()).toHaveAccessibleDescription(`${message} ${NEW_PHOTO_STATUS}`);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['429', tooManyRequestsError(), 'Muitas tentativas. Tente novamente em 15 min.'],
    ['503', serviceUnavailableError(), 'Serviço indisponível no momento. Tente novamente em 1 s.'],
  ])('PUT /me %s: alerta geral com a espera e os campos de volta', async (_label, failure, message) => {
    vi.mocked(profileDatasource.update).mockRejectedValue(failure);
    renderForm();

    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Nome')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Salvar' })).toHaveFocus();
  });

  it.each([
    ['IMAGE_NOT_FOUND', new ApiError({ status: 404, code: 'IMAGE_NOT_FOUND', message: 'Imagem não encontrada.' })],
    ['IMAGE_ALREADY_IN_USE', new ApiError({ status: 409, code: 'IMAGE_ALREADY_IN_USE', message: 'A imagem já está em uso.' })],
  ])('PUT /me %s: mensagem no campo da foto', async (_label, failure) => {
    vi.mocked(profileDatasource.update).mockRejectedValue(failure);
    renderForm();
    await choosePhoto();

    await save();

    await waitFor(() => expect(photoButton()).toHaveFocus());
    expect(photoButton()).toHaveAccessibleDescription(`${failure.message} ${NEW_PHOTO_STATUS}`);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('PUT /me 500 depois do upload: apaga a imagem enviada e mostra o alerta', async () => {
    vi.mocked(profileDatasource.update).mockRejectedValue(
      new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro inesperado.' }),
    );
    renderForm();
    await choosePhoto();

    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro inesperado.');
    expect(imagesDatasource.remove).toHaveBeenCalledWith(UPLOADED_ID);
  });
});
