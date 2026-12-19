import { readFileSync } from 'node:fs';

import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { ApiError } from '@/data/datasource/api-error';
import { meRepository } from '@/data/repository/me-repository';
import { storesDatasource } from '@/modules/stores/data/datasource/stores-datasource';
import type { StoreProfileDto } from '@/modules/stores/data/dtos/store-dto';
import { storesKeys } from '@/modules/stores/data/queries/stores-keys';
import { RootRouter } from '@/navigation/RootRouter';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { PET_ID, petDto } from '@/test/support/pets';
import { customerUser, seedMe } from '@/test/support/session';
import {
  bareStoreProfileDto,
  makeServiceDto,
  SERVICE_ID,
  serviceDto,
  servicePageDto,
  STORE_ID,
  storeProfileDto,
} from '@/test/support/stores';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));
// Só o datasource é falso: página lazy, controllers, cache (createQueryClient), portão de conta e rotas reais
vi.mock('@/modules/stores/data/datasource/stores-datasource');
// Agendamento (WC-005): serviço achado na lista da loja, loja sem escolha de profissional e um pet
vi.mock('@/modules/appointments/data/datasource/booking-datasource', () => ({
  bookingDatasource: {
    listServices: vi.fn(async () => ({ items: [serviceDto], page: 0, size: 50, total_items: 1, total_pages: 1 })),
    listProfessionals: vi.fn(async () => ({ professional_mode: 'OFF', items: [] })),
    getAvailability: vi.fn(),
  },
}));
vi.mock('@/data/datasource/pets-datasource', () => ({ petsDatasource: { list: vi.fn(async () => [petDto]) } }));

const get = vi.mocked(storesDatasource.get);
const listServices = vi.mocked(storesDatasource.listServices);
const STORE_PATH = `/lojas/${STORE_ID}`;
const BOOKING_SEARCH = `?servico=${SERVICE_ID}`;

const storeNotFound = () => new ApiError({ status: 404, code: 'STORE_NOT_FOUND', message: 'Loja não encontrada.' });
const malformed = () => new ApiError({ status: 400, code: 'MALFORMED_REQUEST', message: 'Requisição inválida.' });
const serverError = () => new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' });

function renderSite(route = STORE_PATH) {
  const client = createQueryClient();
  seedMe(client);
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  renderWithProviders(
    <>
      <RootRouter />
      <LocationProbe />
    </>,
    { route, client },
  );
  return { client, invalidate };
}

const main = () => screen.getByRole('main');
const findTitle = (name: string) => screen.findByRole('heading', { level: 1, name });
const servicesSection = () => within(main()).getByRole('region', { name: 'Serviços' });
const infoSection = () => within(main()).getByRole('region', { name: 'Endereço e contatos' });
const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;
const bookLink = (name = 'Banho') => within(main()).getByRole('link', { name: `Agendar ${name}` });

function signIn() {
  useSessionStore.getState().setSession('access-1');
}

function signOut() {
  useSessionStore.getState().clearSession();
}

describe('Perfil da loja (integração com datasource falso)', () => {
  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
    signOut();
    get.mockResolvedValue(storeProfileDto);
    listServices.mockResolvedValue(servicePageDto({ items: [serviceDto] }));
  });

  it('visitante: h1 e título da aba com o nome, capa, endereço, contatos e serviços', async () => {
    renderSite();

    expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
    expect(document.title).toBe('Loja Demo Pet App · Pet App');
    expect(within(main()).getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(within(infoSection()).getByText('Avenida Paulista, 1000, Loja 3 — Bela Vista, São Paulo/SP')).toBeInTheDocument();
    expect(within(infoSection()).getByRole('link', { name: 'Ligar (11) 3333-4444' })).toHaveAttribute(
      'href',
      'tel:+551133334444',
    );
    expect(await within(servicesSection()).findByRole('heading', { level: 3, name: 'Banho' })).toBeInTheDocument();
    expect(within(servicesSection()).getByText('Banho · 45 min')).toBeInTheDocument();
    expect(within(servicesSection()).getByText('Todos os portes')).toBeInTheDocument();
    expect(bookLink()).toHaveAttribute('href', `${STORE_PATH}/agendar${BOOKING_SEARCH}`);
    // Capa decorativa: a imagem não tem nome
    expect(main().querySelector('img[alt=""]')).toHaveAttribute('src', '/api/images/387f39a7-0f4e-42a4-ab49-f60c8a069ed7');
    expect(get).toHaveBeenCalledWith(STORE_ID);
    expect(listServices.mock.calls).toEqual([[STORE_ID, 0]]);
    expect(screen.queryByRole('heading', { name: /Entre para/ })).not.toBeInTheDocument();
  });

  it('carregando: título "Loja" e "Carregando loja"; sem pedir serviços antes do perfil', async () => {
    get.mockReturnValue(new Promise<StoreProfileDto>(() => {}));
    renderSite();

    expect(await findTitle('Loja')).toBeInTheDocument();
    expect(await within(main()).findByRole('status')).toHaveTextContent('Carregando loja');
    expect(listServices).not.toHaveBeenCalled();
  });

  it('sem foto, endereço nem contatos: placeholder, "Endereço não informado" e sem lista de contatos', async () => {
    get.mockResolvedValue(bareStoreProfileDto);
    renderSite();

    expect(await findTitle('Empório Felino')).toBeInTheDocument();
    expect(within(infoSection()).getByText('Endereço não informado')).toBeInTheDocument();
    expect(within(infoSection()).queryByRole('list')).not.toBeInTheDocument();
    expect(screen.getByTestId('store-cover-placeholder')).toHaveAttribute('aria-hidden', 'true');
  });

  it('capa que falha ao carregar vira o placeholder', async () => {
    renderSite();
    await findTitle('Loja Demo Pet App');

    fireEvent.error(main().querySelector('img[alt=""]') as HTMLImageElement);

    expect(screen.getByTestId('store-cover-placeholder')).toBeInTheDocument();
  });

  it('com sessão: Agendar navega para o agendamento (passo 1, WC-005)', async () => {
    signIn();
    // Conta sem pendências: o agendamento confere o /me ao abrir (WC-006) e segue para o passo 1
    const getMe = vi.spyOn(meRepository, 'get').mockResolvedValue({ ...customerUser, petIds: [PET_ID] });
    onTestFinished(() => getMe.mockRestore());
    renderSite();
    const user = userEvent.setup();

    await user.click(await within(main()).findByRole('link', { name: 'Agendar Banho' }));

    // Página lazy (chunk do agendamento): a troca de rota aparece quando o chunk chega
    expect(await findTitle('Para quem é o agendamento?')).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(`${STORE_PATH}/agendar`);
    expect(screen.getByTestId('search')).toHaveTextContent(BOOKING_SEARCH);
    expect(await within(main()).findByRole('radio', { name: 'Thor Golden Retriever · grande' })).toBeInTheDocument();
  });

  it('visitante: Agendar abre o convite (motivo booking) sem trocar a URL; Entrar leva a loja como origem', async () => {
    renderSite();
    const user = userEvent.setup();

    await user.click(await within(main()).findByRole('link', { name: 'Agendar Banho' }));

    const dialog = screen.getByRole('dialog', { name: LOGIN_PROMPT_TITLE });
    expect(dialog).toHaveAccessibleDescription(LOGIN_PROMPT_COPY.booking);
    expect(LOGIN_PROMPT_COPY.booking).toBe('Para agendar um serviço, entre na sua conta ou crie uma.');
    expect(screen.getByTestId('pathname')).toHaveTextContent(STORE_PATH);
    expect(screen.getByTestId('search')).toBeEmptyDOMElement();

    await user.click(within(dialog).getByRole('link', { name: 'Entrar' }));

    expect(screen.getByTestId('pathname')).toHaveTextContent('/entrar');
    expect(locationState()).toEqual({ from: STORE_PATH });
  });

  it.each([
    // O stub de <dialog> do jsdom não traduz Esc: o navegador entrega o evento cancel
    ['Esc', () => void fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))],
    ['Agora não', () => void fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))],
  ])('visitante: %s fecha o convite e o foco volta ao Agendar', async (_label, close) => {
    renderSite();
    const user = userEvent.setup();
    const link = await within(main()).findByRole('link', { name: 'Agendar Banho' });

    link.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    close();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(bookLink()).toHaveFocus();
  });

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['⌘', { metaKey: true }],
    ['Shift', { shiftKey: true }],
  ])('visitante: %s+clique no Agendar fica com o navegador (sem convite)', async (_label, modifiers) => {
    renderSite();
    const link = await within(main()).findByRole('link', { name: 'Agendar Banho' });

    const notPrevented = fireEvent.click(link, modifiers);

    expect(notPrevented).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(STORE_PATH);
  });

  it('clique normal do visitante cancela a navegação do link', async () => {
    renderSite();
    const link = await within(main()).findByRole('link', { name: 'Agendar Banho' });

    expect(fireEvent.click(link)).toBe(false);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('404: "Loja indisponível", mensagem com foco, Voltar para Explorar e listas invalidadas', async () => {
    get.mockRejectedValue(storeNotFound());
    const { invalidate } = renderSite();

    expect(await findTitle('Loja indisponível')).toBeInTheDocument();
    const message = within(main()).getByRole('heading', { level: 2, name: 'Esta loja não está mais disponível.' });
    await waitFor(() => expect(message).toHaveFocus());
    expect(within(main()).getByRole('link', { name: 'Voltar para Explorar' })).toHaveAttribute('href', '/explorar');
    expect(listServices).not.toHaveBeenCalled();
    expect(invalidate.mock.calls.filter(([filters]) => filters?.queryKey?.[1] === 'list')).toHaveLength(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: storesKeys.lists() });
  });

  it('400 (id que não é UUID): mesma página de indisponível, sem invalidar listas', async () => {
    get.mockRejectedValue(malformed());
    const { invalidate } = renderSite('/lojas/abc');

    expect(await findTitle('Loja indisponível')).toBeInTheDocument();
    expect(within(main()).getByRole('link', { name: 'Voltar para Explorar' })).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: storesKeys.lists() });
  });

  it('loja sem serviços (offers.services false): estado vazio e nenhuma requisição de serviços', async () => {
    get.mockResolvedValue({ ...storeProfileDto, offers: { products: true, services: false } });
    renderSite();

    expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
    expect(within(servicesSection()).getByRole('heading', { level: 3, name: 'Nenhum serviço disponível' })).toBeInTheDocument();
    expect(within(servicesSection()).getByText('Esta loja não tem serviços no momento.')).toBeInTheDocument();
    expect(listServices).not.toHaveBeenCalled();
  });

  it('lista vazia: o mesmo estado vazio', async () => {
    listServices.mockResolvedValue(servicePageDto({ items: [] }));
    renderSite();

    expect(
      await within(main()).findByRole('heading', { level: 3, name: 'Nenhum serviço disponível' }),
    ).toBeInTheDocument();
  });

  it('serviços com 404: a mensagem de indisponível só na seção de serviços', async () => {
    listServices.mockRejectedValue(storeNotFound());
    renderSite();

    expect(
      await within(main()).findByRole('heading', { level: 3, name: 'Esta loja não está mais disponível.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Loja Demo Pet App' })).toBeInTheDocument();
  });

  it('erro no primeiro carregamento do perfil: mensagem + Tentar novamente refaz', async () => {
    get.mockRejectedValueOnce(serverError());
    renderSite();
    const user = userEvent.setup();

    expect(await within(main()).findByRole('alert')).toHaveTextContent('Erro do servidor.');
    await user.click(within(main()).getByRole('button', { name: 'Tentar novamente' }));

    expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('erro nos serviços afeta só a seção de serviços', async () => {
    listServices.mockRejectedValueOnce(serverError());
    renderSite();
    const user = userEvent.setup();

    expect(await within(main()).findByRole('alert')).toHaveTextContent('Erro do servidor.');
    expect(within(infoSection()).getByRole('link', { name: 'Ligar (11) 3333-4444' })).toBeInTheDocument();

    await user.click(within(servicesSection()).getByRole('button', { name: 'Tentar novamente' }));

    expect(await within(servicesSection()).findByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
  });

  describe('mais de 20 serviços', () => {
    const TOTAL = 25;
    beforeEach(() => {
      listServices.mockImplementation(async (_storeId, page) =>
        page === 0
          ? servicePageDto({ items: Array.from({ length: 20 }, (_, i) => makeServiceDto(i + 1)), totalItems: TOTAL })
          : servicePageDto({ items: Array.from({ length: 5 }, (_, i) => makeServiceDto(i + 21)), page: 1, totalItems: TOTAL }),
      );
    });

    const rows = () => within(servicesSection()).getAllByRole('heading', { level: 3 });
    const summary = () => within(servicesSection()).getByRole('status');

    it('Mostrar mais acrescenta a página, anuncia "N serviços" e some na última (foco no 1º Agendar novo)', async () => {
      renderSite();
      const user = userEvent.setup();
      await waitFor(() => expect(rows()).toHaveLength(20));
      expect(summary()).toHaveTextContent('20 serviços');

      await user.click(within(servicesSection()).getByRole('button', { name: 'Mostrar mais serviços' }));

      await waitFor(() => expect(rows()).toHaveLength(25));
      expect(summary()).toHaveTextContent('25 serviços');
      expect(within(servicesSection()).queryByRole('button', { name: 'Mostrar mais serviços' })).not.toBeInTheDocument();
      expect(bookLink('Serviço 21')).toHaveFocus();
    });

    it('enquanto a página chega o botão fica ocupado (aria-busy) sem perder o foco', async () => {
      let release!: () => void;
      renderSite();
      const user = userEvent.setup();
      await waitFor(() => expect(rows()).toHaveLength(20));
      listServices.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            release = () => resolve(servicePageDto({ items: [makeServiceDto(21)], page: 1, totalItems: TOTAL }));
          }),
      );
      const button = within(servicesSection()).getByRole('button', { name: 'Mostrar mais serviços' });

      await user.click(button);

      await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();
      expect(button).toHaveFocus();
      release();
      await waitFor(() => expect(rows()).toHaveLength(21));
    });

    it('próxima página falha: linhas ficam, erro inline e o mesmo botão vira "Tentar novamente"', async () => {
      renderSite();
      const user = userEvent.setup();
      await waitFor(() => expect(rows()).toHaveLength(20));
      listServices.mockRejectedValueOnce(serverError());
      const button = within(servicesSection()).getByRole('button', { name: 'Mostrar mais serviços' });

      await user.click(button);

      expect(await within(servicesSection()).findByRole('alert')).toHaveTextContent('Erro do servidor.');
      expect(rows()).toHaveLength(20);
      expect(button).toHaveAccessibleName('Tentar novamente');
      expect(button).toHaveFocus();

      await user.click(button);

      await waitFor(() => expect(rows()).toHaveLength(25));
      expect(within(servicesSection()).queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('voltar à mesma loja em menos de 5 min não faz novas requisições', async () => {
    renderSite();
    const user = userEvent.setup();
    expect(await within(main()).findByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();

    await user.click(within(screen.getByRole('navigation', { name: 'Abas' })).getByRole('link', { name: 'Início' }));
    await findTitle('Início');
    await user.click(screen.getByRole('button', { name: BACK_LABEL }));

    expect(await within(main()).findByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
    expect(listServices).toHaveBeenCalledTimes(1);
  });

  it('perfil e lista em cache + recarga que falha: o conteúdo fica, sem erro', async () => {
    const { client } = renderSite();
    expect(await within(main()).findByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
    get.mockRejectedValue(serverError());
    listServices.mockRejectedValue(serverError());

    await client.refetchQueries({ queryKey: storesKeys.detail(STORE_ID) });

    expect(get).toHaveBeenCalledTimes(2);
    expect(listServices).toHaveBeenCalledTimes(2);
    expect(within(main()).getByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
    expect(within(main()).queryByRole('alert')).not.toBeInTheDocument();
  });
});

// jsdom não aplica CSS: as regras por largura (AC de layout) são lidas do arquivo
describe('Perfil da loja — CSS por largura (mobile-first)', () => {
  const page = readFileSync('src/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.module.css', 'utf8');
  const row = readFileSync('src/modules/stores/presentation/components/ServiceRow/ServiceRow.module.css', 'utf8');
  const contacts = readFileSync('src/modules/stores/presentation/components/StoreContacts/StoreContacts.module.css', 'utf8');
  const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');
  const base = (css: string) => css.slice(0, css.indexOf('@media'));
  const media = (css: string, width: number) => {
    const start = css.indexOf(`@media (min-width: ${width}px)`);
    const next = css.indexOf('@media', start + 1);
    return css.slice(start, next === -1 ? undefined : next);
  };

  it('< 768: uma coluna; "Agendar" abaixo do texto; contatos em 1 coluna com alvo de 44 px; título do bloco oculto', () => {
    expect(base(page)).toMatch(/\.layout \{[^}]*display: flex;[^}]*flex-direction: column;/);
    expect(base(page)).not.toMatch(/store-aside-width/);
    expect(base(page)).toMatch(/\.infoTitle \{\s*composes: visually-hidden from global;/);
    expect(base(row)).toMatch(/grid-template-areas:\s*'thumb body'\s*'action action';/);
    expect(base(contacts)).toMatch(/\.list \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base(contacts)).toMatch(/\.link \{[^}]*min-height: var\(--touch-target\);/);
  });

  it('textos longos quebram (nome do serviço, endereço, valor do contato)', () => {
    expect(row).toMatch(/\.name \{[^}]*overflow-wrap: break-word;/);
    expect(page).toMatch(/\.addressText \{[^}]*overflow-wrap: break-word;/);
    expect(contacts).toMatch(/\.value \{[^}]*overflow-wrap: break-word;/);
  });

  it('≥ 768: linha de serviço em 3 colunas com o "Agendar" à direita; contatos em 2 colunas', () => {
    expect(media(row, 768)).toMatch(/grid-template-columns: var\(--thumbnail-size\) minmax\(0, 1fr\) auto;/);
    expect(media(row, 768)).toMatch(/grid-template-areas: 'thumb body action';/);
    expect(media(contacts, 768)).toMatch(/\.list \{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  });

  it('≥ 1024: grade minmax(0,1fr) + 380 px com o cartão à direita; contatos voltam a 1 coluna; título visível', () => {
    expect(media(page, 1024)).toMatch(/grid-template-columns: minmax\(0, 1fr\) var\(--store-aside-width\);/);
    expect(media(page, 1024)).toMatch(/grid-template-areas:\s*'cover info'\s*'services info';/);
    expect(media(page, 1024)).toMatch(/\.info \.infoTitle \{[^}]*position: static;/);
    expect(media(contacts, 1024)).toMatch(/\.list \{\s*grid-template-columns: minmax\(0, 1fr\);/);
    expect(tokens).toContain('--store-aside-width: 380px;');
    expect(tokens).toContain('--store-profile-cover-height: 160px;');
  });
});
