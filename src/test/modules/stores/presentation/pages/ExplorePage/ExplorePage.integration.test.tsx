import { readFileSync } from 'node:fs';

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { ApiError } from '@/data/datasource/api-error';
import { storesDatasource } from '@/modules/stores/data/datasource/stores-datasource';
import type { StoreListParams } from '@/modules/stores/data/models/store';
import { RootRouter } from '@/navigation/RootRouter';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { seedMe } from '@/test/support/session';
import { makeStoreDto, otherStoreDto, OTHER_STORE_ID, STORE_ID, storeDto, storePageDto } from '@/test/support/stores';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));
// Só o datasource é falso: página lazy, controller, cache (createQueryClient) e rotas reais
vi.mock('@/modules/stores/data/datasource/stores-datasource');

const list = vi.mocked(storesDatasource.list);
const TOTAL = 45; // 3 páginas de 20
const pageItems = (page: number) =>
  Array.from({ length: Math.min(20, TOTAL - page * 20) }, (_, index) => makeStoreDto(page * 20 + index + 1));

// Catálogo falso: 45 lojas "Pet Shop N" + a busca por nome (contém, sem caixa)
function catalog({ q, page }: StoreListParams) {
  if (q === '') return storePageDto({ items: pageItems(page), page, totalItems: TOTAL });
  const matches = [storeDto, otherStoreDto].filter((store) => store.name.toLowerCase().includes(q.toLowerCase()));
  return storePageDto({ items: page === 0 ? matches : [], page, totalItems: matches.length });
}

function renderSite(route: string) {
  const client = createQueryClient();
  seedMe(client);
  renderWithProviders(
    <>
      <RootRouter />
      <LocationProbe />
    </>,
    { route, client },
  );
  return client;
}

const main = () => screen.getByRole('main');
// Nomes das lojas (h2 dos cartões), esperando a lista chegar
const results = () => within(main()).findAllByRole('heading', { level: 2 });
const summary = () => within(main()).getAllByRole('status').find((node) => node.tagName === 'P') as HTMLElement;
const searchBox = () => within(main()).getByRole('searchbox', { name: 'Buscar pet shop' });

describe('Explorar (integração com datasource falso)', () => {
  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
    useSessionStore.getState().setSession('access-1');
    list.mockImplementation(async (params) => catalog(params));
  });

  it('lista as lojas com o resumo; cada cartão é um link para /lojas/<id>', async () => {
    list.mockResolvedValue(storePageDto({ items: [storeDto, otherStoreDto] }));
    renderSite('/explorar');

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    expect(await within(main()).findByRole('link', { name: 'Loja Demo Pet App Bela Vista, São Paulo/SP' })).toHaveAttribute(
      'href',
      `/lojas/${STORE_ID}`,
    );
    expect(within(main()).getByRole('link', { name: 'Empório Felino Endereço não informado' })).toHaveAttribute(
      'href',
      `/lojas/${OTHER_STORE_ID}`,
    );
    expect(summary()).toHaveTextContent('2 lojas');
    expect(within(main()).getByRole('search', { name: 'Buscar pet shop' })).toBeInTheDocument();
    expect(within(main()).getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith({ offer: 'services', q: '', page: 0 });
  });

  it('visitante (sem sessão) vê a lista, sem convite de login', async () => {
    useSessionStore.getState().clearSession();
    list.mockResolvedValue(storePageDto({ items: [storeDto] }));
    renderSite('/explorar');

    expect(await within(main()).findByRole('link', { name: /Loja Demo Pet App/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Entre para/ })).not.toBeInTheDocument();
  });

  it('paginação: pagina na URL (push), foco no resumo e Voltar restaura a página', async () => {
    renderSite('/explorar');
    const user = userEvent.setup();
    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
    expect(within(main()).getByText('Página 1 de 3')).toBeInTheDocument();

    await user.click(within(main()).getByRole('button', { name: 'Próxima página' }));

    await waitFor(() => expect(within(main()).getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Pet Shop 21'));
    expect(screen.getByTestId('search')).toHaveTextContent('?pagina=2');
    expect(summary()).toHaveFocus();
    expect(summary()).toHaveTextContent('45 lojas');
    expect(list).toHaveBeenLastCalledWith({ offer: 'services', q: '', page: 1 });

    await user.click(within(main()).getByRole('button', { name: 'Página anterior' }));
    await waitFor(() => expect(screen.getByTestId('search')).toBeEmptyDOMElement());
    expect(summary()).toHaveFocus();

    // Voltar do histórico: de volta à página 2 (a troca de página empilhou entradas)
    await user.click(screen.getByRole('button', { name: BACK_LABEL }));
    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent('?pagina=2'));
    expect(within(main()).getByText('Página 2 de 3')).toBeInTheDocument();
  });

  it('a ponta do pager não move o foco nem a URL', async () => {
    renderSite('/explorar?pagina=3');
    const user = userEvent.setup();
    await waitFor(() => expect(within(main()).getByText('Página 3 de 3')).toBeInTheDocument());
    const next = within(main()).getByRole('button', { name: 'Próxima página' });

    await user.click(next);

    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).toHaveFocus();
    expect(screen.getByTestId('search')).toHaveTextContent('?pagina=3');
  });

  it('busca: pausa de 300 ms troca a URL (replace, página 1) e pede q; Voltar não passa pelo termo digitado', async () => {
    renderSite('/explorar?pagina=2');
    const user = userEvent.setup();
    await waitFor(() => expect(within(main()).getByText('Página 2 de 3')).toBeInTheDocument());

    await user.type(searchBox(), 'felino');

    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent('?busca=felino'));
    expect(await within(main()).findByRole('link', { name: /Empório Felino/ })).toBeInTheDocument();
    expect(summary()).toHaveTextContent('1 loja para “felino”');
    expect(list).toHaveBeenLastCalledWith({ offer: 'services', q: 'felino', page: 0 });
    expect(list).not.toHaveBeenCalledWith(expect.objectContaining({ q: 'f' }));
    expect(searchBox()).toHaveFocus();

    // replace: a entrada "?pagina=2" foi trocada, então Voltar sai do Explorar (não há entrada anterior aqui)
    await user.click(screen.getByRole('button', { name: BACK_LABEL }));
    expect(screen.getByTestId('search')).toHaveTextContent('?busca=felino');
  });

  it('URL colada com busca e página: campo, lista e pager batem com a URL', async () => {
    renderSite('/explorar?busca=%20demo%20&servico=banho-e-tosa');

    expect(await within(main()).findByRole('link', { name: /Loja Demo Pet App/ })).toBeInTheDocument();
    expect(searchBox()).toHaveValue('demo');
    // Parâmetro desconhecido e espaços saem da URL (replace)
    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent(/^\?busca=demo$/));
    expect(list).toHaveBeenCalledWith({ offer: 'services', q: 'demo', page: 0 });
  });

  it.each(['0', '-1', 'abc'])('pagina inválida (%s) → página 1', async (value) => {
    renderSite(`/explorar?pagina=${value}`);

    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
    await waitFor(() => expect(screen.getByTestId('search')).toBeEmptyDOMElement());
    expect(list).toHaveBeenCalledWith({ offer: 'services', q: '', page: 0 });
  });

  it('pagina além do fim → última página (replace), sem o estado vazio', async () => {
    renderSite('/explorar?pagina=9');

    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent('?pagina=3'));
    expect((await results())[0]).toHaveTextContent('Pet Shop 41');
    expect(screen.queryByRole('heading', { name: 'Nenhuma loja com serviços' })).not.toBeInTheDocument();
  });

  it('sem lojas com serviços: estado vazio, sem resumo', async () => {
    list.mockResolvedValue(storePageDto({ items: [] }));
    renderSite('/explorar');

    expect(await within(main()).findByRole('heading', { level: 2, name: 'Nenhuma loja com serviços' })).toBeInTheDocument();
    expect(within(main()).getByText('Volte mais tarde.')).toBeInTheDocument();
    expect(summary()).toBeEmptyDOMElement();
  });

  it('busca sem resultado: "Nenhuma loja encontrada" + Limpar busca (foco no campo e busca fora da URL)', async () => {
    renderSite('/explorar?busca=zzz');
    const user = userEvent.setup();

    expect(await within(main()).findByRole('heading', { level: 2, name: 'Nenhuma loja encontrada' })).toBeInTheDocument();
    expect(within(main()).getByText('Tente buscar por outro nome.')).toBeInTheDocument();
    expect(summary()).toHaveTextContent('0 lojas para “zzz”');

    const emptyState = within(main()).getByRole('heading', { name: 'Nenhuma loja encontrada' }).parentElement as HTMLElement;
    await user.click(within(emptyState).getByRole('button', { name: 'Limpar busca' }));

    expect(searchBox()).toHaveFocus();
    expect(searchBox()).toHaveValue('');
    await waitFor(() => expect(screen.getByTestId('search')).toBeEmptyDOMElement());
    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
  });

  it('o "x" do campo limpa a busca e devolve o foco ao campo', async () => {
    renderSite('/explorar?busca=demo');
    const user = userEvent.setup();
    await within(main()).findByRole('link', { name: /Loja Demo Pet App/ });

    await user.click(within(main()).getByRole('search').querySelector('button') as HTMLButtonElement);

    expect(searchBox()).toHaveFocus();
    await waitFor(() => expect(screen.getByTestId('search')).toBeEmptyDOMElement());
  });

  it('erro no primeiro carregamento: mensagem + Tentar novamente refaz', async () => {
    list.mockRejectedValueOnce(new ApiError({ status: 503, code: 'X', message: 'Serviço indisponível.' }));
    renderSite('/explorar');
    const user = userEvent.setup();

    const alert = await within(main()).findByRole('alert');
    expect(alert).toHaveTextContent('Serviço indisponível.');
    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('erro ao trocar de página: a página anterior fica, com o erro e Tentar novamente', async () => {
    renderSite('/explorar');
    const user = userEvent.setup();
    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
    list.mockRejectedValueOnce(new ApiError({ status: 500, code: 'X', message: 'Erro do servidor.' }));

    await user.click(within(main()).getByRole('button', { name: 'Próxima página' }));

    const alert = await within(main()).findByRole('alert');
    expect(alert).toHaveTextContent('Erro do servidor.');
    expect(within(main()).getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Pet Shop 1');

    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() => expect(within(main()).getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Pet Shop 21'));
    expect(within(main()).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('lista em cache (< 5 min): sair e voltar para a mesma URL não faz nova requisição', async () => {
    renderSite('/explorar');
    const user = userEvent.setup();
    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
    const tabs = screen.getByRole('navigation', { name: 'Abas' });

    await user.click(within(tabs).getByRole('link', { name: 'Início' }));
    await screen.findByRole('heading', { level: 1, name: 'Início' });
    await user.click(within(tabs).getByRole('link', { name: 'Explorar' }));

    expect((await results())[0]).toHaveTextContent('Pet Shop 1');
    expect(list).toHaveBeenCalledTimes(1);
  });
});

// jsdom não aplica CSS: as regras por largura (AC de layout) são lidas do arquivo
describe('Explorar — CSS por largura (mobile-first)', () => {
  const page = readFileSync('src/modules/stores/presentation/pages/ExplorePage/ExplorePage.module.css', 'utf8');
  const search = readFileSync('src/modules/stores/presentation/components/StoreSearch/StoreSearch.module.css', 'utf8');
  const base = (css: string) => css.slice(0, css.indexOf('@media'));
  const media = (css: string, width: number) => {
    const start = css.indexOf(`@media (min-width: ${width}px)`);
    const next = css.indexOf('@media', start + 1);
    return css.slice(start, next === -1 ? undefined : next);
  };

  it('< 768: uma coluna de cartões e a busca na largura toda (sem coluna fixa)', () => {
    expect(base(page)).toMatch(/\.layout \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base(page)).toMatch(/\.grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base(page)).not.toMatch(/filters-width/);
    expect(base(search)).not.toMatch(/\.search \{[^}]*border/);
  });

  it('≥ 768: 2 colunas de cartões', () => {
    expect(media(page, 768)).toMatch(/\.grid \{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  });

  it('≥ 1024: coluna da busca de 280 px + resultados, e a busca vira cartão', () => {
    expect(media(page, 1024)).toMatch(/\.layout \{[^}]*grid-template-columns: var\(--filters-width\) minmax\(0, 1fr\);/);
    expect(readFileSync('src/shared/theme/tokens.css', 'utf8')).toContain('--filters-width: 280px;');
    expect(media(search, 1024)).toMatch(/\.search \{[^}]*border: 1px solid var\(--color-border\);/);
  });

  it('o "x" de limpar tem alvo de 44 px', () => {
    expect(search).toMatch(/\.clear \{[^}]*width: var\(--touch-target\);[^}]*height: var\(--touch-target\);/);
  });
});
