export type ResourceCategory = 'recap' | 'charts' | 'creative' | 'library';

export type ResourceId =
  | 'recap-stories'
  | 'recap-report'
  | 'hall-of-fame'
  | 'charts-weekly'
  | 'charts-live'
  | 'charts-records'
  | 'history-explorer'
  | 'weekly-card'
  | 'studio'
  | 'awards'
  | 'profile'
  | 'achievements'
  | 'compare'
  | 'insights'
  | 'edition'
  | 'library'
  | 'favorites'
  | 'catalog'
  | 'platforms'
  | 'sync-devices'
  | 'settings';

export type CompactWidgetId =
  | 'shortcuts'
  | 'leader'
  | 'recap'
  | 'top5'
  | 'stats'
  | 'artists'
  | 'pulse'
  | 'trajectory';

export interface AppResource {
  id: ResourceId;
  label: string;
  shortLabel: string;
  category: ResourceCategory;
  location: string;
  description: string;
  keywords: string[];
  tone: 'accent' | 'gold' | 'cyan';
}

export interface CompactWidgetMeta {
  id: CompactWidgetId;
  label: string;
  description: string;
  defaultEnabled: boolean;
}

export interface WorkspacePrefs {
  compactMode: boolean;
  widgets: CompactWidgetId[];
  shortcuts: ResourceId[];
}

export interface CompactPreset {
  id: string;
  label: string;
  description: string;
  widgets: CompactWidgetId[];
  shortcuts: ResourceId[];
}

export const WORKSPACE_PREFS_KEY = 'lastchart-studio:workspace-prefs:v1';
const LEGACY_QUICK_KEY = 'lastchart-studio:quick-access';

export const RESOURCE_CATEGORIES: Record<ResourceCategory, { label: string; subtitle: string }> = {
  recap: { label: 'Recap & Hall da Fama', subtitle: 'Retrospectivas interativas, eras e lendas de todos os tempos' },
  charts: { label: 'Charts & Histórico', subtitle: 'Paradas semanais, semana ao vivo, recordes e calendário' },
  creative: { label: 'Estúdio, Prêmios & Perfil', subtitle: 'Vídeos 60fps, Grammy pessoal, perfil musical e conquistas' },
  library: { label: 'Acervo & Configurações', subtitle: 'Biblioteca, favoritos, metadados, plataformas e backup' },
};

export const APP_RESOURCES: AppResource[] = [
  // Recap & Hall da Fama
  {
    id: 'recap-stories',
    label: 'Recap Interativo (Stories)',
    shortLabel: 'Recap Stories',
    category: 'recap',
    location: 'Em Recap › Stories',
    description: 'Retrospectiva em capítulos estilo Wrapped & YT Music com prévia de 30s e pôster.',
    keywords: ['recap', 'wrapped', 'spotify', 'youtube', 'retrospectiva', 'stories', 'resumo', 'ano'],
    tone: 'accent',
  },
  {
    id: 'recap-report',
    label: 'Relatório do Período',
    shortLabel: 'Recap',
    category: 'recap',
    location: 'Em Recap › Resumo',
    description: 'Músicas, artistas, álbuns, mosaico 3×3, linha do tempo de eras e hábitos por ano, trimestre ou mês.',
    keywords: ['recap', 'relatorio', 'listening report', 'lastfm', 'trimestre', 'mensal', 'anual', 'eras'],
    tone: 'accent',
  },
  {
    id: 'hall-of-fame',
    label: 'Hall da Fama',
    shortLabel: 'Hall da Fama',
    category: 'recap',
    location: 'Em Recap › Hall da Fama',
    description: 'Lendas all-time, campeões por ano, discos de Diamante, hitmakers e marcos históricos.',
    keywords: ['hall', 'fama', 'hall of fame', 'lendas', 'imortais', 'diamante', 'marcos', 'milestones', 'campeoes'],
    tone: 'gold',
  },

  // Charts & Histórico
  {
    id: 'charts-weekly',
    label: 'Tabela Semanal (Top 100)',
    shortLabel: 'Tabela Top 100',
    category: 'charts',
    location: 'Em Charts › Tabela',
    description: 'Ranking oficial de sexta a quinta com picos, variações, estreias, retornos e CSV.',
    keywords: ['charts', 'ranking', 'tabela', 'billboard', 'top 100', 'semanal', 'csv'],
    tone: 'accent',
  },
  {
    id: 'charts-live',
    label: 'Live Charts (Ao vivo)',
    shortLabel: 'Live Charts',
    category: 'charts',
    location: 'Em Charts › Live',
    description: 'Acompanhe em tempo real quem está liderando a semana atual em andamento.',
    keywords: ['live', 'ao vivo', 'tempo real', 'semana atual', 'parcial'],
    tone: 'accent',
  },
  {
    id: 'charts-records',
    label: 'Recordes & Eras Anuais',
    shortLabel: 'Recordes',
    category: 'charts',
    location: 'Em Charts › Recordes',
    description: 'Maiores reinados em #1, longevidade, maiores subidas, estreias e eras de cada ano.',
    keywords: ['recordes', 'records', 'maior subida', 'estreias', 'longevidade', 'anuais'],
    tone: 'gold',
  },
  {
    id: 'history-explorer',
    label: 'Explorar Datas & Períodos',
    shortLabel: 'Datas',
    category: 'charts',
    location: 'Em Início / Charts › Histórico',
    description: 'Navegue por dias, meses, anos e intervalos livres do seu histórico sincronizado.',
    keywords: ['historico', 'datas', 'calendario', 'meses', 'semanas', 'periodo', 'arquivo'],
    tone: 'cyan',
  },
  {
    id: 'weekly-card',
    label: 'Gerar Card Top 10',
    shortLabel: 'Card Top 10',
    category: 'charts',
    location: 'Em Charts › Card PNG/PDF',
    description: 'Baixe a imagem pronta do Top 10 da semana selecionada para compartilhar.',
    keywords: ['card', 'imagem', 'png', 'pdf', 'compartilhar', 'top 10', 'stories'],
    tone: 'cyan',
  },

  // Estúdio, Prêmios & Perfil
  {
    id: 'studio',
    label: 'Estúdio 60fps (Vídeos)',
    shortLabel: 'Estúdio',
    category: 'creative',
    location: 'Em Estúdio',
    description: 'Curvas Bézier estilo Billboard ou Corrida de Barras com trilha do #1 e exportação de vídeo.',
    keywords: ['estudio', 'studio', 'video', 'bar race', 'linhas', '60fps', 'animar', 'trilha'],
    tone: 'cyan',
  },
  {
    id: 'awards',
    label: 'Premiação Grammy Pessoal',
    shortLabel: 'Grammy',
    category: 'creative',
    location: 'Em Extras › Premiação',
    description: 'As 100 categorias do Grammy com seu histórico, voto pessoal, júri secreto e cerimônia.',
    keywords: ['grammy', 'premiacao', 'awards', 'cerimonia', 'juri', 'trofeu', 'gramofone'],
    tone: 'gold',
  },
  {
    id: 'profile',
    label: 'Perfil & Signo Musical',
    shortLabel: 'Meu Perfil',
    category: 'creative',
    location: 'Em Extras › Perfil',
    description: 'Descubra qual dos 16 perfis de ouvinte você é, seus selos, signo musical e relógio.',
    keywords: ['perfil', 'signo', 'personalidade', 'persona', 'eu do passado', 'relogio', 'selos'],
    tone: 'accent',
  },
  {
    id: 'achievements',
    label: 'Conquistas de Milhões',
    shortLabel: 'Conquistas',
    category: 'creative',
    location: 'Em Extras › Conquistas',
    description: 'Mais de 200 missões de fandoms, gêneros, décadas e hábitos com selos colecionáveis.',
    keywords: ['conquistas', 'missoes', 'achievements', 'selos', 'trofeus', 'badges'],
    tone: 'gold',
  },
  {
    id: 'compare',
    label: 'Comparar Amigos (até 5)',
    shortLabel: 'Comparar',
    category: 'creative',
    location: 'Em Extras › Comparar',
    description: 'Duelo lado a lado, matriz de afinidade, parada do grupo e quem ouviu primeiro.',
    keywords: ['comparar', 'amigos', 'duelo', 'afinidade', 'compatibilidade', 'grupo'],
    tone: 'cyan',
  },
  {
    id: 'insights',
    label: 'Insights & Hábitos',
    shortLabel: 'Insights',
    category: 'creative',
    location: 'Em Extras › Insights',
    description: 'Pulso semanal, comparação de épocas, concentração do gosto e tesouros para revisitar.',
    keywords: ['insights', 'habitos', 'tesouros', 'revisitar', 'pulso', 'epocas'],
    tone: 'accent',
  },
  {
    id: 'edition',
    label: 'Sua Edição de Charts',
    shortLabel: 'Edição',
    category: 'creative',
    location: 'Em Extras › Spotlight',
    description: 'Crie e nomeie uma parada personalizada de qualquer época e anime no Estúdio.',
    keywords: ['edicao', 'spotlight', 'parada', 'personalizada'],
    tone: 'gold',
  },

  // Acervo & Configurações
  {
    id: 'library',
    label: 'Biblioteca & Certificações',
    shortLabel: 'Acervo',
    category: 'library',
    location: 'Em Acervo',
    description: 'Todas as músicas, álbuns e artistas ouvidos com prévias de 30s e placas de Ouro a Diamante.',
    keywords: ['biblioteca', 'acervo', 'certificacoes', 'ouro', 'platina', 'diamante', 'previa'],
    tone: 'accent',
  },
  {
    id: 'favorites',
    label: 'Meus Favoritos',
    shortLabel: 'Favoritos',
    category: 'library',
    location: 'Em Acervo › Favoritos',
    description: 'Acesse direto as músicas, álbuns e artistas marcados com coração.',
    keywords: ['favoritos', 'coracao', 'salvos', 'curtidas'],
    tone: 'gold',
  },
  {
    id: 'catalog',
    label: 'Gêneros & Tempo Ouvido',
    shortLabel: 'Gêneros',
    category: 'library',
    location: 'Em Acervo › Catálogo',
    description: 'Consulte gênero, lançamento e duração no catálogo para enriquecer Recap e filtros.',
    keywords: ['generos', 'tempo', 'duracao', 'catalogo', 'metadados', 'minutos', 'horas'],
    tone: 'cyan',
  },
  {
    id: 'platforms',
    label: 'Spotify & YouTube Music',
    shortLabel: 'Conexões',
    category: 'library',
    location: 'Em Ajustes / Topo › Conexões',
    description: 'Conecte ou importe históricos do Spotify e YouTube Music para somar ao Last.fm.',
    keywords: ['spotify', 'youtube', 'ytmusic', 'takeout', 'conectar', 'importar', 'plataformas'],
    tone: 'accent',
  },
  {
    id: 'sync-devices',
    label: 'Projetos entre Aparelhos',
    shortLabel: 'Sincronizar',
    category: 'library',
    location: 'Em Ajustes › Aparelhos',
    description: 'Sincronize ajustes, premiações, trilhas e preferências entre celular e computador.',
    keywords: ['sincronizar', 'aparelhos', 'nuvem', 'chave', 'qr', 'transferir'],
    tone: 'cyan',
  },
  {
    id: 'settings',
    label: 'Ajustes & Backup',
    shortLabel: 'Ajustes',
    category: 'library',
    location: 'Em Ajustes',
    description: 'Perfil Last.fm, calendário, fuso horário, aliases, tema, notificações e backup JSON.',
    keywords: ['ajustes', 'configuracoes', 'backup', 'json', 'aliases', 'tema', 'notificacoes', 'lastfm'],
    tone: 'cyan',
  },
];

export const RESOURCE_BY_ID = new Map<ResourceId, AppResource>(APP_RESOURCES.map(r => [r.id, r]));

export const COMPACT_WIDGETS: CompactWidgetMeta[] = [
  {
    id: 'shortcuts',
    label: 'Meus atalhos diretos',
    description: 'Grade limpa com botões diretos para os recursos que você mais usa.',
    defaultEnabled: true,
  },
  {
    id: 'leader',
    label: 'Líder da semana (#1)',
    description: 'Cartão compacto do seu #1 atual com capa, plays e prévia de 30s.',
    defaultEnabled: true,
  },
  {
    id: 'recap',
    label: 'Recap & Hall da Fama',
    description: 'Acesso imediato aos Stories do Recap e ao seu Hall da Fama.',
    defaultEnabled: true,
  },
  {
    id: 'top5',
    label: 'Top 5 da semana',
    description: 'Ranking resumido da semana com botão para abrir o Top 100 completo.',
    defaultEnabled: true,
  },
  {
    id: 'stats',
    label: 'Resumo em números',
    description: 'Scrobbles, itens distintos, estreias e cobertura do arquivo.',
    defaultEnabled: false,
  },
  {
    id: 'artists',
    label: 'Artistas dominantes',
    description: 'Os 5 artistas mais ouvidos na semana selecionada.',
    defaultEnabled: false,
  },
  {
    id: 'pulse',
    label: 'Pulso de audição',
    description: 'Barras clicáveis de atividade das últimas semanas.',
    defaultEnabled: false,
  },
  {
    id: 'trajectory',
    label: 'Disputa pelo topo',
    description: 'Gráfico em tempo real das curvas do Top 5 da semana.',
    defaultEnabled: false,
  },
];

export const DEFAULT_COMPACT_WIDGETS: CompactWidgetId[] = ['shortcuts', 'leader', 'recap', 'top5'];
export const DEFAULT_SHORTCUTS: ResourceId[] = [
  'recap-stories',
  'hall-of-fame',
  'charts-weekly',
  'charts-live',
  'studio',
  'profile',
];

export const COMPACT_PRESETS: CompactPreset[] = [
  {
    id: 'essential',
    label: 'Essencial',
    description: 'Equilíbrio limpo: seus atalhos, #1 da semana, Recap e Top 5.',
    widgets: ['shortcuts', 'leader', 'recap', 'top5'],
    shortcuts: ['recap-stories', 'hall-of-fame', 'charts-weekly', 'charts-live', 'studio', 'profile'],
  },
  {
    id: 'charts-focus',
    label: 'Foco em Charts',
    description: 'Direto para paradas semanais, números, pulso e recordes.',
    widgets: ['shortcuts', 'stats', 'leader', 'top5', 'pulse'],
    shortcuts: ['charts-weekly', 'charts-live', 'charts-records', 'history-explorer', 'weekly-card', 'favorites'],
  },
  {
    id: 'recap-awards',
    label: 'Recap & Prêmios',
    description: 'Retrospectivas, Hall da Fama, Grammy pessoal, perfil e conquistas.',
    widgets: ['shortcuts', 'recap', 'leader'],
    shortcuts: ['recap-stories', 'hall-of-fame', 'awards', 'profile', 'achievements', 'compare'],
  },
  {
    id: 'minimal',
    label: 'Ultra Minimalista',
    description: 'Somente seus atalhos favoritos e o líder atual, sem nenhuma distração.',
    widgets: ['shortcuts', 'leader'],
    shortcuts: ['recap-stories', 'hall-of-fame', 'charts-weekly', 'studio', 'library'],
  },
];

const VALID_WIDGETS = new Set<string>(COMPACT_WIDGETS.map(w => w.id));
const VALID_RESOURCES = new Set<string>(APP_RESOURCES.map(r => r.id));

const LEGACY_MAP: Record<string, ResourceId> = {
  live: 'charts-live',
  profile: 'profile',
  achievements: 'achievements',
  favorites: 'favorites',
};

export function sanitizeWorkspacePrefs(raw: unknown): WorkspacePrefs {
  const fallback: WorkspacePrefs = {
    compactMode: false,
    widgets: [...DEFAULT_COMPACT_WIDGETS],
    shortcuts: [...DEFAULT_SHORTCUTS],
  };
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<WorkspacePrefs>;
  const compactMode = obj.compactMode === true;
  const widgets = Array.isArray(obj.widgets)
    ? ([...new Set(obj.widgets.filter((w): w is CompactWidgetId => typeof w === 'string' && VALID_WIDGETS.has(w)))] as CompactWidgetId[])
    : [...DEFAULT_COMPACT_WIDGETS];
  const shortcuts = Array.isArray(obj.shortcuts)
    ? ([...new Set(obj.shortcuts.filter((s): s is ResourceId => typeof s === 'string' && VALID_RESOURCES.has(s)))] as ResourceId[])
    : [...DEFAULT_SHORTCUTS];
  return {
    compactMode,
    widgets: widgets.length ? widgets : ['shortcuts'],
    shortcuts,
  };
}

export function readWorkspacePrefs(storage: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage): WorkspacePrefs {
  if (!storage) return sanitizeWorkspacePrefs(null);
  try {
    const raw = storage.getItem(WORKSPACE_PREFS_KEY);
    if (raw) return sanitizeWorkspacePrefs(JSON.parse(raw));
    // Migrate legacy quick-access pins gracefully so existing users keep their pins
    const legacyRaw = storage.getItem(LEGACY_QUICK_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) {
        const mapped = parsed
          .map(id => (typeof id === 'string' ? LEGACY_MAP[id] ?? (VALID_RESOURCES.has(id) ? (id as ResourceId) : null) : null))
          .filter((x): x is ResourceId => Boolean(x));
        const merged = [...new Set<ResourceId>(['recap-stories', 'hall-of-fame', ...mapped])];
        return {
          compactMode: false,
          widgets: [...DEFAULT_COMPACT_WIDGETS],
          shortcuts: merged,
        };
      }
    }
  } catch {
    /* ignore storage errors */
  }
  return sanitizeWorkspacePrefs(null);
}

export function saveWorkspacePrefs(
  prefs: WorkspacePrefs,
  storage: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage,
): void {
  if (!storage) return;
  try {
    const serialized = JSON.stringify(sanitizeWorkspacePrefs(prefs));
    if (storage.getItem(WORKSPACE_PREFS_KEY) === serialized) return;
    storage.setItem(WORKSPACE_PREFS_KEY, serialized);
    if (typeof window !== 'undefined' && storage === localStorage) {
      window.dispatchEvent(new Event('lastchart-data-changed'));
    }
  } catch {
    /* optional preference */
  }
}

export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const nextIdx = index + delta;
  if (index < 0 || index >= list.length || nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIdx, 0, moved);
  return copy;
}

export function searchResources(query: string, category: ResourceCategory | 'all' = 'all'): AppResource[] {
  const q = query.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return APP_RESOURCES.filter(r => {
    if (category !== 'all' && r.category !== category) return false;
    if (!q) return true;
    const hay = `${r.label} ${r.shortLabel} ${r.location} ${r.description} ${r.keywords.join(' ')}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return q.split(/\s+/).every(token => hay.includes(token));
  });
}
