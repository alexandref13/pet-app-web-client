// Quanto tempo um dado vale antes de ser buscado de novo, por tipo (WEB-014). Hooks usam estes nomes, nunca números.
export const FRESHNESS = {
  live: 30_000, // muda por ação de clientes: agenda do dia, próximos agendamentos (padrão do createQueryClient)
  catalog: 5 * 60_000, // dado da loja editado no painel: produtos, serviços, horários, bloqueios, profissionais, perfil, equipe, opções de select
  profile: 5 * 60_000, // dado do próprio cliente (pets): ele mesmo edita aqui; outro aparelho pode mudar (foco refaz)
  identity: 5 * 60_000, // GET /me: o servidor é a guarda; 403 de permissão e 401 já refazem na hora
  once: 'static', // lido uma vez por sessão/carga (config do servidor, execução única): nem foco, nem reconexão, nem invalidação
  local: 0, // leitura do navegador, sem rede (estado do web push)
} as const;

// Para quem só lê uma query cujo dono (outro componente sempre montado) cuida da atualização
export const READER_OPTIONS = { refetchOnMount: false, refetchOnWindowFocus: false, refetchOnReconnect: false } as const;
