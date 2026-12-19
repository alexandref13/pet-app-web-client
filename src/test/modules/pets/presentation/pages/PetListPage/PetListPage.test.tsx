import { readFileSync } from 'node:fs';

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import { PetListPage } from '@/modules/pets/presentation/pages/PetListPage/PetListPage';
import { NOTICE_DELAY_MS } from '@/navigation/use-route-notice';
import { LocationProbe } from '@/test/support/location-probe';
import { OTHER_PET_ID, PET_ID, otherPetDto, petDto } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/pets/data/datasource/pets-datasource');

function renderList(route: string | { pathname: string; state?: unknown } = '/pets') {
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/pets" element={<PetListPage />} />
      </Routes>
      <LocationProbe />
    </>,
    { route },
  );
}

const main = () => screen.getByRole('region', { name: 'Meus pets' });

describe('PetListPage', () => {
  it('carregando: h1 e o aviso "Carregando pets"', () => {
    vi.mocked(petsDatasource.list).mockReturnValue(new Promise(() => undefined));

    renderList();

    expect(screen.getByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
    const loading = screen.getAllByRole('status').find((element) => element.textContent === 'Carregando pets');
    expect(loading).toBeDefined();
  });

  it('erro: mensagem da API e "Tentar novamente" busca de novo', async () => {
    vi.mocked(petsDatasource.list)
      .mockRejectedValueOnce(new ApiError({ status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' }))
      .mockResolvedValue([]);

    renderList();

    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhum pet cadastrado' })).toBeInTheDocument();
    expect(petsDatasource.list).toHaveBeenCalledTimes(2);
  });

  it('vazio: estado vazio com link para cadastrar', async () => {
    vi.mocked(petsDatasource.list).mockResolvedValue([]);

    renderList();

    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhum pet cadastrado' })).toBeInTheDocument();
    expect(screen.getByText('Cadastre seu primeiro pet para agendar serviços.')).toBeInTheDocument();
    // Estado vazio + ação do cabeçalho (no jsdom com os dois rótulos, curto e longo)
    const links = [
      screen.getByRole('link', { name: 'Cadastrar pet' }),
      within(screen.getAllByRole('banner')[0]).getByRole('link', { name: /Cadastrar pet/ }),
    ];
    expect(links[0]).not.toBe(links[1]);
    links.forEach((link) => expect(link).toHaveAttribute('href', '/pets/novo'));
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('grade: um cartao-link por pet, na ordem da API, com nome acessivel e selos', async () => {
    vi.mocked(petsDatasource.list).mockResolvedValue([petDto, otherPetDto]);

    renderList();

    const list = await screen.findByRole('list');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    const thor = within(items[0]).getByRole('link');
    expect(thor).toHaveAccessibleName('Thor, Golden Retriever, porte grande, macho');
    expect(thor).toHaveAttribute('href', `/pets/${PET_ID}`);
    expect(within(thor).getByRole('heading', { level: 2, name: 'Thor' })).toBeInTheDocument();
    expect(within(thor).getByText('Golden Retriever · Macho')).toBeInTheDocument();
    expect(within(thor).getByText('Grande')).toBeInTheDocument();
    expect(within(thor).getByText('Vacinado')).toBeInTheDocument();
    const mel = within(items[1]).getByRole('link');
    expect(mel).toHaveAccessibleName('Mel, Shih-tzu, porte pequeno, fêmea');
    expect(mel).toHaveAttribute('href', `/pets/${OTHER_PET_ID}`);
    expect(within(mel).queryByText('Vacinado')).not.toBeInTheDocument();
    // Cartão tracejado que fecha a grade (o CSS o mostra só ≥ 1200)
    expect(items[2]).toHaveClass('addItem');
    expect(within(items[2]).getByRole('link', { name: 'Cadastrar outro pet' })).toHaveAttribute('href', '/pets/novo');
  });

  it('acao do cabecalho: "Novo" visivel com " pet" so para o leitor (< 768) e "Cadastrar pet" (≥ 768)', async () => {
    vi.mocked(petsDatasource.list).mockResolvedValue([petDto]);

    renderList();
    await screen.findByRole('list');

    // O jsdom não aplica CSS (os dois rótulos ficam no DOM): a troca por largura é conferida no CSS abaixo
    const header = screen.getAllByRole('banner')[0];
    const action = within(header).getByRole('link', { name: /Cadastrar pet/ });
    expect(action).toHaveAttribute('href', '/pets/novo');
    const short = within(action).getByText('Novo');
    expect(short).toHaveClass('shortLabel');
    expect(short).not.toHaveAttribute('aria-hidden');
    expect(short).toHaveTextContent(/^Novo pet$/);
    expect(within(short).getByText('pet')).toHaveClass('shortLabelSuffix');
    expect(within(action).getByText('Cadastrar pet')).toHaveClass('longLabel');
  });

  it('aviso da navegacao: anunciado uma vez e tirado do historico', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(petsDatasource.list).mockResolvedValue([petDto]);

    renderList({ pathname: '/pets', state: { notice: 'Pet excluído.' } });
    const status = within(main()).getAllByRole('status')[0];
    expect(status).toBeEmptyDOMElement();

    await act(() => vi.advanceTimersByTimeAsync(NOTICE_DELAY_MS));
    expect(status).toHaveTextContent('Pet excluído.');
    await waitFor(() => expect(screen.getByTestId('location-state')).toHaveTextContent('null'));
    vi.useRealTimers();
  });
});

// O jsdom não aplica CSS: colunas por largura lidas do arquivo (celular primeiro)
describe('PetListPage.module.css', () => {
  const css = readFileSync('src/modules/pets/presentation/pages/PetListPage/PetListPage.module.css', 'utf8');
  const media = (width: number) => new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';
  const base = css.split('@media')[0];

  it('base (celular, 320–767): 1 coluna e sem o cartao "Cadastrar outro pet"', () => {
    expect(base).toMatch(/\.grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base).toMatch(/\.addItem \{[^}]*display: none;/);
  });

  it('768: 2 colunas; 1200: 3 colunas e o cartao aparece', () => {
    expect(media(768)).toMatch(/\.grid \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
    expect(media(1200)).toMatch(/\.grid \{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
    expect(media(1200)).toMatch(/\.addItem \{[^}]*display: block;/);
  });
});

// Nome acessível por largura (WCAG 2.5.3): o rótulo inativo sai da árvore com display: none
describe('ButtonLink.module.css (rotulo curto)', () => {
  const css = readFileSync('src/shared/components/ButtonLink/ButtonLink.module.css', 'utf8');
  const base = css.split('@media')[0];
  const md = /@media \(min-width: 768px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';

  it('< 768: "Novo" visivel, " pet" so para o leitor, "Cadastrar pet" fora da arvore', () => {
    expect(base).toMatch(/\.longLabel \{[^}]*display: none;/);
    expect(base).toMatch(/\.shortLabelSuffix \{[^}]*clip: rect\(0, 0, 0, 0\);/);
    expect(base).not.toMatch(/\.shortLabel \{[^}]*display: none/);
  });

  it('≥ 768: "Cadastrar pet" visivel e o rotulo curto fora da arvore', () => {
    expect(md).toMatch(/\.shortLabel \{[^}]*display: none;/);
    expect(md).toMatch(/\.longLabel \{[^}]*display: inline;/);
  });
});
