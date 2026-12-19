import { act, renderHook, waitFor } from '@testing-library/react';

import { ApiError } from '@/data/datasource/api-error';
import { SEARCH_DEBOUNCE_MS, useExplore } from '@/modules/stores/controllers/use-explore';
import { storesDatasource } from '@/modules/stores/data/datasource/stores-datasource';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { makeStoreDto, otherStoreDto, storeDto, storePageDto } from '@/test/support/stores';

vi.mock('@/modules/stores/data/datasource/stores-datasource');

const list = vi.mocked(storesDatasource.list);
const serverError = () => new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' });

type Props = { page?: number; term?: string };

function setup(initial: Props = {}) {
  const onParamsChange = vi.fn();
  const client = createTestClient();
  const hook = renderHook(({ page = 1, term = '' }: Props) => useExplore({ page, term, onParamsChange }), {
    wrapper: makeWrapper(client),
    initialProps: initial,
  });
  return { ...hook, onParamsChange };
}

describe('useExplore', () => {
  beforeEach(() => {
    list.mockResolvedValue(storePageDto({ items: [storeDto, otherStoreDto] }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('estados', () => {
    it('começa carregando e depois mostra os cartões e o resumo', async () => {
      const { result } = setup();

      expect(result.current.isLoading).toBe(true);
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.cards.map((card) => [card.name, card.addressLabel])).toEqual([
        ['Loja Demo Pet App', 'Bela Vista, São Paulo/SP'],
        ['Empório Felino', 'Endereço não informado'],
      ]);
      expect(result.current.summary).toBe('2 lojas');
      expect(list).toHaveBeenCalledWith({ offer: 'services', q: '', page: 0 });
    });

    it('pede a página 0-based a partir da 1-based e envia o termo', async () => {
      setup({ page: 3, term: 'gato' });

      await waitFor(() => expect(list).toHaveBeenCalledWith({ offer: 'services', q: 'gato', page: 2 }));
    });

    it('erro sem dados: isError com a mensagem do backend', async () => {
      list.mockRejectedValue(serverError());
      const { result } = setup();

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.errorMessage).toBe('Erro do servidor.');
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isUpdateError).toBe(false);
    });

    it('recarga em segundo plano que falha mantém os cartões em silêncio', async () => {
      const { result } = setup();
      await waitFor(() => expect(result.current.cards).toHaveLength(2));
      list.mockRejectedValue(serverError());

      await act(async () => result.current.retry());

      expect(result.current.isError).toBe(false);
      expect(result.current.isUpdateError).toBe(false);
      expect(result.current.cards).toHaveLength(2);
    });

    it('vazio sem busca (sem resumo) e busca sem resultado (com resumo)', async () => {
      list.mockResolvedValue(storePageDto({ items: [] }));
      const all = setup();
      await waitFor(() => expect(all.result.current.isEmpty).toBe(true));
      expect(all.result.current.isSearchEmpty).toBe(false);
      expect(all.result.current.summary).toBeNull();

      const search = setup({ term: 'xyz' });
      await waitFor(() => expect(search.result.current.isSearchEmpty).toBe(true));
      expect(search.result.current.summary).toBe('0 lojas para “xyz”');
    });

    it('resumo no singular com termo', async () => {
      list.mockResolvedValue(storePageDto({ items: [storeDto] }));
      const { result } = setup({ term: 'demo' });

      await waitFor(() => expect(result.current.summary).toBe('1 loja para “demo”'));
    });

    it('ao trocar de página mantém os cartões, marca isPageLoading e o resumo não muda enquanto carrega', async () => {
      list.mockResolvedValueOnce(storePageDto({ items: [storeDto], totalItems: 40 }));
      const { result, rerender } = setup();
      await waitFor(() => expect(result.current.cards).toHaveLength(1));
      list.mockImplementationOnce(() => new Promise(() => undefined));

      rerender({ page: 2 });

      expect(result.current.isPageLoading).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.cards).toHaveLength(1);
      expect(result.current.summary).toBe('40 lojas');
    });

    it('falha ao trocar de página: a página anterior fica, com o erro e "tentar de novo"', async () => {
      list.mockResolvedValueOnce(storePageDto({ items: [storeDto], totalItems: 40 }));
      const { result, rerender } = setup();
      await waitFor(() => expect(result.current.cards).toHaveLength(1));
      list.mockRejectedValueOnce(serverError());

      rerender({ page: 2 });
      await waitFor(() => expect(result.current.isUpdateError).toBe(true));

      expect(result.current.isError).toBe(false);
      expect(result.current.cards.map((card) => card.name)).toEqual(['Loja Demo Pet App']);
      expect(result.current.errorMessage).toBe('Erro do servidor.');
      expect(result.current.totalPages).toBe(2);

      list.mockResolvedValueOnce(storePageDto({ items: [makeStoreDto(21)], page: 1, totalItems: 40 }));
      act(() => result.current.retry());

      await waitFor(() => expect(result.current.cards.map((card) => card.name)).toEqual(['Pet Shop 21']));
      expect(result.current.isUpdateError).toBe(false);
      expect(list).toHaveBeenLastCalledWith({ offer: 'services', q: '', page: 1 });
    });
  });

  describe('paginação', () => {
    it('goToPage empilha no histórico, respeita os limites e diz se mudou', async () => {
      list.mockResolvedValue(storePageDto({ items: [storeDto], page: 1, totalItems: 60 }));
      const { result, onParamsChange } = setup({ page: 2, term: 'a' });
      await waitFor(() => expect(result.current.totalPages).toBe(3));

      const moves: boolean[] = [];
      act(() => {
        moves.push(result.current.goToPage(3), result.current.goToPage(4), result.current.goToPage(0));
        moves.push(result.current.goToPage(2));
      });

      expect(moves).toEqual([true, false, false, false]);
      expect(onParamsChange).toHaveBeenCalledTimes(1);
      expect(onParamsChange).toHaveBeenCalledWith({ page: 3, term: 'a' }, { replace: false });
    });

    it('página além do fim → última página (replace), sem piscar o vazio', async () => {
      list.mockResolvedValue(storePageDto({ items: [], page: 8, totalItems: 41, totalPages: 3 }));
      const { result, onParamsChange } = setup({ page: 9, term: 'a' });

      await waitFor(() => expect(onParamsChange).toHaveBeenCalled());

      expect(onParamsChange).toHaveBeenCalledTimes(1);
      expect(onParamsChange).toHaveBeenCalledWith({ page: 3, term: 'a' }, { replace: true });
      expect(result.current.isEmpty).toBe(false);
      expect(result.current.isLoading).toBe(true);
      expect(result.current.summary).toBeNull();
    });

    it('página além do fim sem nenhuma loja → página 1 (replace)', async () => {
      list.mockResolvedValue(storePageDto({ items: [], page: 4 }));
      const { onParamsChange } = setup({ page: 5 });

      await waitFor(() => expect(onParamsChange).toHaveBeenCalled());

      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: '' }, { replace: true });
    });
  });

  describe('busca', () => {
    async function ready(props: Props = {}) {
      const hook = setup(props);
      await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
      vi.useFakeTimers();
      return hook;
    }

    it('aplica uma vez, 300 ms depois da última tecla (replace, página 1)', async () => {
      const { result, onParamsChange } = await ready({ page: 2 });

      act(() => result.current.changeSearchText('a'));
      act(() => vi.advanceTimersByTime(200));
      act(() => result.current.changeSearchText('am'));
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
      expect(onParamsChange).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));

      expect(SEARCH_DEBOUNCE_MS).toBe(300);
      expect(onParamsChange).toHaveBeenCalledTimes(1);
      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: 'am' }, { replace: true });
      expect(result.current.searchText).toBe('am');
    });

    it('apara o termo aplicado', async () => {
      const { result, onParamsChange } = await ready();

      act(() => result.current.changeSearchText('  pet shop  '));
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: 'pet shop' }, { replace: true });
    });

    it('Enter no mesmo lote da última tecla usa o texto mais recente e cancela o timer', async () => {
      const { result, onParamsChange } = await ready();

      act(() => {
        result.current.changeSearchText('e');
        result.current.changeSearchText('empório');
        result.current.submitSearch();
      });
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2));

      expect(onParamsChange).toHaveBeenCalledTimes(1);
      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: 'empório' }, { replace: true });
    });

    it('texto vazio ou só espaços aplica o termo vazio na hora', async () => {
      const { result, onParamsChange } = await ready({ term: 'gato', page: 2 });

      act(() => result.current.changeSearchText('   '));

      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: '' }, { replace: true });
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      expect(onParamsChange).toHaveBeenCalledTimes(1);
    });

    it('clearSearch limpa o texto, cancela o timer e aplica vazio na hora', async () => {
      const { result, onParamsChange } = await ready({ term: 'gato' });

      act(() => result.current.changeSearchText('gatos'));
      act(() => result.current.clearSearch());
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

      expect(result.current.searchText).toBe('');
      expect(onParamsChange).toHaveBeenCalledTimes(1);
      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: '' }, { replace: true });
    });

    it('não reaplica o termo que já está na URL', async () => {
      const { result, onParamsChange } = await ready({ term: 'gato' });

      act(() => result.current.submitSearch());

      expect(onParamsChange).not.toHaveBeenCalled();
    });

    it('corta o termo em 120 caracteres ao aplicar', async () => {
      const { result, onParamsChange } = await ready();

      act(() => result.current.changeSearchText('a'.repeat(130)));
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

      expect(onParamsChange).toHaveBeenCalledWith({ page: 1, term: 'a'.repeat(120) }, { replace: true });
    });

    it('o campo segue o termo da URL (voltar/avançar)', async () => {
      const { result, rerender } = await ready({ term: 'banho' });
      expect(result.current.searchText).toBe('banho');

      rerender({ term: '' });
      expect(result.current.searchText).toBe('');

      rerender({ term: 'tosa' });
      expect(result.current.searchText).toBe('tosa');
    });

    it('não apaga o digitado quando a URL passa a ter o termo aparado', async () => {
      const { result, rerender } = await ready();

      act(() => result.current.changeSearchText('gato '));
      rerender({ term: 'gato' });

      expect(result.current.searchText).toBe('gato ');
    });

    it('não aplica nada depois de desmontar', async () => {
      const { result, onParamsChange, unmount } = await ready();

      act(() => result.current.changeSearchText('gato'));
      unmount();
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

      expect(onParamsChange).not.toHaveBeenCalled();
    });
  });
});
