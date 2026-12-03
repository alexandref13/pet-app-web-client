import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { PhotoChange } from '@/data/models/image';
import { PhotoField } from '@/shared/components/PhotoField/PhotoField';
import { makeImageFile } from '@/test/support/images';

type Props = Partial<Parameters<typeof PhotoField>[0]>;

function renderField(props: Props = {}) {
  const onSelectFile = vi.fn();
  const onRemove = vi.fn();
  const draft: PhotoChange = props.draft ?? { type: 'keep' };
  const utils = render(
    <PhotoField
      label="Foto (opcional)"
      previewAlt="Foto do produto"
      currentImageUrl={null}
      status={null}
      onSelectFile={onSelectFile}
      onRemove={onRemove}
      {...props}
      draft={draft}
    />,
  );
  return { ...utils, onSelectFile, onRemove };
}

describe('PhotoField', () => {
  it('deve usar previewAlt como texto alternativo do preview', () => {
    renderField({ currentImageUrl: 'http://x/s.png', previewAlt: 'Foto do serviço' });

    expect(screen.getByRole('img', { name: 'Foto do serviço' })).toHaveAttribute('src', 'http://x/s.png');
    expect(screen.queryByRole('img', { name: 'Foto do produto' })).not.toBeInTheDocument();
  });

  it('sem foto deve mostrar o espaco reservado e so "Escolher foto"', () => {
    renderField();

    expect(screen.getByRole('group', { name: 'Foto (opcional)' })).toBeInTheDocument();
    expect(screen.getByText('Sem foto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Escolher foto' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remover foto' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('com foto salva deve mostrar a imagem, "Trocar foto" e "Remover foto"', async () => {
    const { onRemove } = renderField({ currentImageUrl: 'http://x/img.png' });

    expect(screen.getByRole('img', { name: 'Foto do produto' })).toHaveAttribute('src', 'http://x/img.png');
    expect(screen.getByRole('button', { name: 'Trocar foto' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }));

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('deve cair no espaco reservado quando a imagem salva falha', () => {
    renderField({ currentImageUrl: 'http://x/quebrada.png' });

    screen.getByRole('img').dispatchEvent(new Event('error'));

    return screen.findByText('Sem foto').then(() => {
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      // A foto salva ainda existe: dá para trocar e remover
      expect(screen.getByRole('button', { name: 'Trocar foto' })).toBeInTheDocument();
    });
  });

  it('com rascunho "remove" deve esconder a imagem e voltar a "Escolher foto" sem remover', () => {
    renderField({ currentImageUrl: 'http://x/img.png', draft: { type: 'remove' }, status: 'A foto será removida ao salvar.' });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Escolher foto' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remover foto' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('A foto será removida ao salvar.');
  });

  it('o botao deve abrir o seletor e o arquivo escolhido deve subir sem upload', async () => {
    const { onSelectFile } = renderField();
    const input = screen.getByLabelText('Arquivo da foto');
    const click = vi.spyOn(input as HTMLInputElement, 'click');
    const file = makeImageFile();

    await userEvent.click(screen.getByRole('button', { name: 'Escolher foto' }));
    await userEvent.upload(input, file);

    expect(click).toHaveBeenCalled();
    expect(onSelectFile).toHaveBeenCalledWith(file);
    expect(input).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    expect(input).not.toBeVisible();
  });

  it('deve limpar o valor do input para poder escolher o mesmo arquivo de novo', async () => {
    const { onSelectFile } = renderField();
    const input = screen.getByLabelText<HTMLInputElement>('Arquivo da foto');
    const file = makeImageFile();

    await userEvent.upload(input, file);
    await userEvent.upload(input, file);

    expect(input.value).toBe('');
    expect(onSelectFile).toHaveBeenCalledTimes(2);
  });

  it('deve criar e revogar a URL local do arquivo escolhido', () => {
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-1');
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const file = makeImageFile();
    const { rerender, unmount } = renderField({ draft: { type: 'replace', file }, status: 'A nova foto será enviada ao salvar.' });

    expect(create).toHaveBeenCalledWith(file);
    expect(screen.getByRole('img', { name: 'Foto do produto' })).toHaveAttribute('src', 'blob:preview-1');
    expect(screen.getByRole('button', { name: 'Trocar foto' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('A nova foto será enviada ao salvar.');

    // Outro arquivo: a URL anterior é revogada
    const other = makeImageFile({ name: 'outra.png' });
    create.mockReturnValue('blob:preview-2');
    rerender(
      <PhotoField
        label="Foto (opcional)"
        previewAlt="Foto do produto"
        currentImageUrl={null}
        draft={{ type: 'replace', file: other }}
        status={null}
        onSelectFile={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(revoke).toHaveBeenCalledWith('blob:preview-1');

    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:preview-2');
  });

  // WEB-016 F6 (AC7): a URL local nasce uma vez por arquivo e e revogada em todo caminho que a deixa de usar
  describe('URL local do arquivo escolhido (WEB-016)', () => {
    const element = (draft: PhotoChange, status: string | null = null) => (
      <PhotoField
        label="Foto (opcional)"
        previewAlt="Foto do produto"
        currentImageUrl="http://x/salva.png"
        draft={draft}
        status={status}
        onSelectFile={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    it('deve criar uma unica URL para o mesmo rascunho em varios renders', () => {
      const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-1');
      const file = makeImageFile();
      const draft: PhotoChange = { type: 'replace', file };
      const { rerender } = render(element(draft));

      for (let index = 0; index < 5; index += 1) rerender(element({ type: 'replace', file }, `aviso ${index}`));

      expect(create).toHaveBeenCalledTimes(1);
      expect(create).toHaveBeenCalledWith(file);
    });

    it('deve revogar a URL quando o rascunho volta para "manter" (imagem recusada pelo servidor)', () => {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-1');
      const revoke = vi.spyOn(URL, 'revokeObjectURL');
      const { rerender } = render(element({ type: 'replace', file: makeImageFile() }));
      expect(revoke).not.toHaveBeenCalled();

      rerender(element({ type: 'keep' }));

      expect(revoke).toHaveBeenCalledTimes(1);
      expect(revoke).toHaveBeenCalledWith('blob:preview-1');
      expect(screen.getByRole('img', { name: 'Foto do produto' })).toHaveAttribute('src', 'http://x/salva.png');
    });

    it('deve revogar a URL quando o rascunho vira "remover"', () => {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-1');
      const revoke = vi.spyOn(URL, 'revokeObjectURL');
      const { rerender } = render(element({ type: 'replace', file: makeImageFile() }));

      rerender(element({ type: 'remove' }));

      expect(revoke).toHaveBeenCalledTimes(1);
      expect(revoke).toHaveBeenCalledWith('blob:preview-1');
    });

    it('deve revogar cada URL uma vez ao trocar de arquivo e ao desmontar', () => {
      const create = vi.spyOn(URL, 'createObjectURL');
      create.mockReturnValueOnce('blob:preview-1').mockReturnValueOnce('blob:preview-2');
      const revoke = vi.spyOn(URL, 'revokeObjectURL');
      const { rerender, unmount } = render(element({ type: 'replace', file: makeImageFile() }));

      rerender(element({ type: 'replace', file: makeImageFile({ name: 'outra.png' }) }));
      expect(revoke.mock.calls).toEqual([['blob:preview-1']]);
      unmount();

      expect(revoke.mock.calls).toEqual([['blob:preview-1'], ['blob:preview-2']]);
      expect(create).toHaveBeenCalledTimes(2);
    });
  });

  it('deve ligar erro e aviso ao botao e desabilitar tudo quando disabled', () => {
    renderField({ error: 'Formato inválido.', status: 'Aviso.', disabled: true, currentImageUrl: 'http://x/i.png' });

    const choose = screen.getByRole('button', { name: 'Trocar foto' });
    expect(choose).toHaveAccessibleDescription('Formato inválido. Aviso.');
    expect(choose).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remover foto' })).toBeDisabled();
    expect(screen.getByLabelText('Arquivo da foto')).toBeDisabled();
  });

  it('AC19: o preview da foto salva reserva 160x160 e carrega de forma preguicosa e assincrona', () => {
    renderField({ currentImageUrl: '/api/images/7e5d1b2a-4c3f-4b8e-9a01-2f6d8c0b5e11' });

    const image = screen.getByRole('img', { name: 'Foto do produto' });
    expect(image).toHaveAttribute('width', '160');
    expect(image).toHaveAttribute('height', '160');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
  });

  it('AC19: o preview blob: do arquivo escolhido tem os mesmos atributos', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-1');
    renderField({ draft: { type: 'replace', file: makeImageFile() } });

    const image = screen.getByRole('img', { name: 'Foto do produto' });
    expect(image).toHaveAttribute('src', 'blob:preview-1');
    expect(image).toHaveAttribute('width', '160');
    expect(image).toHaveAttribute('height', '160');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
  });
});
