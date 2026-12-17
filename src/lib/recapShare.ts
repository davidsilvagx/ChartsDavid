import { cacheImageUrl } from './canvas';
import { resolveCatalogMedia } from './catalog';
import { artistPhoto } from './artistPhoto';
import { formatDuration } from './metadata';
import type { HallOfFameData, RecapData } from './recap';
import type { Item } from './types';

export type RecapPosterTheme = 'neon' | 'gold' | 'aurora' | 'crystal';

interface ThemePalette {
  bg: string;
  bg2: string;
  card: string;
  cardBorder: string;
  fg: string;
  muted: string;
  accent: string;
  accent2: string;
  isLight: boolean;
}

const POSTER_THEMES: Record<RecapPosterTheme, ThemePalette> = {
  neon: {
    bg: '#070b13',
    bg2: '#0f1d2b',
    card: 'rgba(255,255,255,0.065)',
    cardBorder: 'rgba(255,255,255,0.12)',
    fg: '#f6f9fc',
    muted: '#9db1c7',
    accent: '#22dc6e',
    accent2: '#38bdf8',
    isLight: false,
  },
  gold: {
    bg: '#0c0907',
    bg2: '#1f160b',
    card: 'rgba(255,235,190,0.075)',
    cardBorder: 'rgba(245,196,81,0.24)',
    fg: '#fffaf0',
    muted: '#ccb892',
    accent: '#f5c451',
    accent2: '#fb923c',
    isLight: false,
  },
  aurora: {
    bg: '#090918',
    bg2: '#1b1235',
    card: 'rgba(255,255,255,0.075)',
    cardBorder: 'rgba(192,132,252,0.24)',
    fg: '#f8f7ff',
    muted: '#b9b1d8',
    accent: '#c084fc',
    accent2: '#38bdf8',
    isLight: false,
  },
  crystal: {
    bg: '#f2f5fa',
    bg2: '#e2ebf7',
    card: 'rgba(255,255,255,0.84)',
    cardBorder: 'rgba(15,23,42,0.1)',
    fg: '#0f172a',
    muted: '#53647c',
    accent: '#059669',
    accent2: '#0284c7',
    isLight: true,
  },
};

const fmt = (n: number) => n.toLocaleString('pt-BR');

async function resolveArtwork(item?: Item | null): Promise<CanvasImageSource | null> {
  if (!item) return null;
  let url = item.image || '';
  if (item.id.startsWith('["artists"')) {
    url = (await artistPhoto(item.artist).catch(() => '')) || url;
  } else if (!url) {
    url = (await resolveCatalogMedia(item).catch(() => null))?.artworkUrl || '';
  }
  return url ? cacheImageUrl(url) : null;
}

function drawTruncated(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, maxWidth: number) {
  let s = value;
  while (s.length > 1 && ctx.measureText(s).width > maxWidth) s = s.slice(0, -1);
  ctx.fillText(s === value ? s : `${s.slice(0, -1)}…`, x, y);
}

/** Gera o pôster compartilhável do Recap (1080×1350) estilo Spotify Wrapped + YouTube Music + Last.fm. */
export async function renderRecapPoster({
  recap,
  owner,
  theme = 'neon',
}: {
  recap: RecapData;
  owner: string;
  theme?: RecapPosterTheme;
}): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível criar o pôster do Recap.');
  await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 1200))]);

  const pal = POSTER_THEMES[theme];
  const [heroArtistImg, heroTrackImg, albumImg] = await Promise.all([
    resolveArtwork(recap.topArtists[0]),
    resolveArtwork(recap.topTracks[0]),
    resolveArtwork(recap.topAlbums[0]),
  ]);

  // Base gradient
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, pal.bg);
  grad.addColorStop(1, pal.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Ambient artwork glow
  const bgImg = heroArtistImg ?? heroTrackImg ?? albumImg;
  if (bgImg) {
    ctx.save();
    ctx.globalAlpha = pal.isLight ? 0.22 : 0.34;
    ctx.filter = 'blur(54px)';
    ctx.drawImage(bgImg, -140, -120, 1360, 1360);
    ctx.restore();
  }

  // Scrim for legibility
  const scrim = ctx.createLinearGradient(0, 0, 0, 1350);
  scrim.addColorStop(0, pal.isLight ? 'rgba(242,245,250,0.45)' : 'rgba(7,11,19,0.48)');
  scrim.addColorStop(0.55, pal.isLight ? 'rgba(242,245,250,0.82)' : 'rgba(7,11,19,0.78)');
  scrim.addColorStop(1, pal.isLight ? 'rgba(242,245,250,0.95)' : 'rgba(7,11,19,0.94)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 1080, 1350);

  // Decorative subtle grid
  ctx.save();
  ctx.strokeStyle = pal.fg;
  ctx.globalAlpha = pal.isLight ? 0.04 : 0.032;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < 1080; x += 90) { ctx.moveTo(x, 0); ctx.lineTo(x, 1350); }
  for (let y = 0; y < 1350; y += 90) { ctx.moveTo(0, y); ctx.lineTo(1080, y); }
  ctx.stroke();
  ctx.restore();

  const font = (weight: number, size: number) => `${weight} ${size}px 'Plus Jakarta Sans', sans-serif`;

  // Header
  ctx.fillStyle = pal.accent;
  ctx.font = font(800, 22);
  ctx.fillText('LASTCHART · RECAP', 64, 74);

  ctx.fillStyle = pal.fg;
  ctx.font = font(800, 52);
  drawTruncated(ctx, recap.period.label, 64, 138, 720);

  ctx.fillStyle = pal.muted;
  ctx.font = font(600, 23);
  drawTruncated(ctx, `@${owner} · ${recap.coverage.loadedWeeks}/${recap.coverage.totalWeeks} semanas`, 64, 178, 720);

  // Spotlight artwork square on top-right
  const mainImg = heroTrackImg ?? heroArtistImg ?? albumImg;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(816, 52, 200, 200, 32);
  ctx.clip();
  ctx.fillStyle = pal.card;
  ctx.fillRect(816, 52, 200, 200);
  if (mainImg) ctx.drawImage(mainImg, 816, 52, 200, 200);
  ctx.restore();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(816, 52, 200, 200, 32);
  ctx.stroke();

  // KPI Strip (4 tiles)
  const kpis = [
    { label: 'REPRODUÇÕES', value: fmt(recap.totalPlays) },
    { label: 'ARTISTAS', value: fmt(recap.uniqueArtists) },
    { label: 'DIAS ATIVOS', value: `${fmt(recap.activeDays)}` },
    {
      label: recap.durationCoverage >= 0.35 && recap.listeningMs > 0 ? 'TEMPO EST.' : 'SEQUÊNCIA',
      value:
        recap.durationCoverage >= 0.35 && recap.listeningMs > 0
          ? formatDuration(recap.listeningMs)
          : `${recap.longestDayStreak?.days ?? 0} dias`,
    },
  ];
  kpis.forEach((k, i) => {
    const x = 64 + i * 242;
    const y = 282;
    ctx.fillStyle = pal.card;
    ctx.beginPath();
    ctx.roundRect(x, y, 226, 114, 22);
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = font(700, 15);
    ctx.fillText(k.label, x + 20, y + 36);

    ctx.fillStyle = i === 0 ? pal.accent : pal.fg;
    ctx.font = font(800, 34);
    drawTruncated(ctx, k.value, x + 20, y + 86, 188);
  });

  // Two columns: Top 5 Artistas & Top 5 Músicas
  const colY = 430;
  const colH = 498;
  const colW = 462;
  const drawColumn = (x: number, heading: string, rows: Array<{ title: string; sub: string; plays: number }>) => {
    ctx.fillStyle = pal.card;
    ctx.beginPath();
    ctx.roundRect(x, colY, colW, colH, 28);
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.font = font(800, 18);
    ctx.fillText(heading, x + 26, colY + 42);

    rows.slice(0, 5).forEach((row, idx) => {
      const ry = colY + 86 + idx * 80;
      ctx.fillStyle = idx === 0 ? pal.accent : pal.muted;
      ctx.font = font(800, 26);
      ctx.fillText(String(idx + 1).padStart(2, '0'), x + 26, ry + 18);

      ctx.fillStyle = pal.fg;
      ctx.font = font(750, 24);
      drawTruncated(ctx, row.title, x + 76, ry + 12, colW - 104);

      ctx.fillStyle = pal.muted;
      ctx.font = font(500, 18);
      drawTruncated(ctx, `${row.sub} · ${fmt(row.plays)} plays`, x + 76, ry + 40, colW - 104);
    });
  };

  drawColumn(
    64,
    'TOP 5 ARTISTAS',
    recap.topArtists.slice(0, 5).map(a => ({
      title: a.name,
      sub: `${Math.round(a.share * 100)}% do período`,
      plays: a.plays,
    })),
  );
  drawColumn(
    554,
    'TOP 5 MÚSICAS',
    recap.topTracks.slice(0, 5).map(t => ({
      title: t.name,
      sub: t.artist,
      plays: t.plays,
    })),
  );

  // Bottom highlight strip: Álbum #1 + Persona / Ritmo
  const botY = 958;
  ctx.fillStyle = pal.card;
  ctx.beginPath();
  ctx.roundRect(64, botY, 952, 224, 28);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Album cover inside bottom card
  if (albumImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(92, botY + 34, 156, 156, 22);
    ctx.clip();
    ctx.drawImage(albumImg, 92, botY + 34, 156, 156);
    ctx.restore();
  }

  const infoX = albumImg ? 276 : 96;
  const infoW = albumImg ? 710 : 888;
  ctx.fillStyle = pal.accent2;
  ctx.font = font(800, 17);
  ctx.fillText('ÁLBUM DO PERÍODO', infoX, botY + 56);

  ctx.fillStyle = pal.fg;
  ctx.font = font(800, 32);
  drawTruncated(ctx, recap.topAlbums[0]?.name ?? 'Sem álbum dominante', infoX, botY + 98, infoW);

  ctx.fillStyle = pal.muted;
  ctx.font = font(600, 21);
  drawTruncated(
    ctx,
    recap.topAlbums[0]
      ? `${recap.topAlbums[0].artist} · ${fmt(recap.topAlbums[0].plays)} plays · ${recap.topAlbums[0].uniqueTracks} ${recap.topAlbums[0].uniqueTracks === 1 ? 'faixa' : 'faixas'}`
      : 'Sincronize álbuns para completar este destaque',
    infoX,
    botY + 132,
    infoW,
  );

  const badgeText = [
    recap.persona ? `Perfil: ${recap.persona.name}` : null,
    recap.sign ? `Signo: ${recap.sign.artist}` : null,
    `Horário: ${recap.daypart} (${String(recap.peakHour).padStart(2, '0')}h)`,
  ]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillStyle = pal.accent;
  ctx.font = font(700, 19);
  drawTruncated(ctx, badgeText, infoX, botY + 180, infoW);

  // Footer
  ctx.fillStyle = pal.muted;
  ctx.font = font(500, 18);
  ctx.fillText('Dados reais do histórico sincronizado · padrão ZeroCharts', 64, 1254);

  ctx.fillStyle = pal.fg;
  ctx.globalAlpha = 0.65;
  ctx.font = font(600, 16);
  ctx.fillText('feito com ❤️ por william santos', 64, 1298);
  ctx.globalAlpha = 1;

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Falha ao exportar pôster.'))), 'image/png'),
  );
}

/** Gera o card oficial do Hall da Fama (1080×1350) em acabamento dourado. */
export async function renderHallOfFamePoster({
  hall,
  owner,
  dark = true,
}: {
  hall: HallOfFameData;
  owner: string;
  dark?: boolean;
}): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível criar o card do Hall da Fama.');
  await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 1200))]);

  const pal = dark ? POSTER_THEMES.gold : POSTER_THEMES.crystal;
  const accentGold = dark ? '#f5c451' : '#b45309';
  const [artistImg, trackImg, albumImg] = await Promise.all([
    resolveArtwork(hall.legends.artists[0]?.item),
    resolveArtwork(hall.legends.tracks[0]?.item),
    resolveArtwork(hall.legends.albums[0]?.item),
  ]);

  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, pal.bg);
  grad.addColorStop(1, pal.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  if (artistImg ?? trackImg) {
    ctx.save();
    ctx.globalAlpha = dark ? 0.28 : 0.18;
    ctx.filter = 'blur(52px)';
    ctx.drawImage((artistImg ?? trackImg)!, -140, -100, 1360, 1360);
    ctx.restore();
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, 1350);
  scrim.addColorStop(0, dark ? 'rgba(12,9,7,0.45)' : 'rgba(242,245,250,0.48)');
  scrim.addColorStop(1, dark ? 'rgba(12,9,7,0.95)' : 'rgba(242,245,250,0.96)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 1080, 1350);

  const font = (weight: number, size: number) => `${weight} ${size}px 'Plus Jakarta Sans', sans-serif`;

  ctx.fillStyle = accentGold;
  ctx.font = font(800, 23);
  ctx.fillText('LASTCHART · HALL DA FAMA', 64, 78);

  ctx.fillStyle = pal.fg;
  ctx.font = font(800, 52);
  drawTruncated(ctx, `As Lendas de @${owner}`, 64, 144, 952);

  const span =
    hall.totals.firstYear && hall.totals.lastYear
      ? `${hall.totals.firstYear}–${hall.totals.lastYear}`
      : 'Todo o histórico';
  ctx.fillStyle = pal.muted;
  ctx.font = font(600, 22);
  drawTruncated(
    ctx,
    `${span} · ${fmt(hall.totals.plays)} reproduções · ${fmt(hall.totals.artists)} artistas · ${fmt(hall.certifications.tracksSummary.diamond + hall.certifications.albumsSummary.diamond)} Diamantes`,
    64,
    186,
    952,
  );

  // Three monumental cards: #1 Artist, #1 Track, #1 Album all-time
  const podium = [
    { tag: 'ARTISTA IMORTAL #1', legend: hall.legends.artists[0], img: artistImg },
    { tag: 'MÚSICA IMORTAL #1', legend: hall.legends.tracks[0], img: trackImg },
    { tag: 'ÁLBUM IMORTAL #1', legend: hall.legends.albums[0], img: albumImg },
  ];

  podium.forEach((p, idx) => {
    const y = 232 + idx * 246;
    ctx.fillStyle = pal.card;
    ctx.beginPath();
    ctx.roundRect(64, y, 952, 220, 28);
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(92, y + 32, 156, 156, 24);
    ctx.clip();
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(92, y + 32, 156, 156);
    if (p.img) ctx.drawImage(p.img, 92, y + 32, 156, 156);
    ctx.restore();

    ctx.fillStyle = accentGold;
    ctx.font = font(800, 17);
    ctx.fillText(p.tag, 276, y + 58);

    ctx.fillStyle = pal.fg;
    ctx.font = font(800, 38);
    drawTruncated(ctx, p.legend?.item.name ?? '—', 276, y + 108, 712);

    ctx.fillStyle = pal.muted;
    ctx.font = font(600, 22);
    const sub = p.legend
      ? `${p.legend.item.artist} · ${fmt(p.legend.item.plays)} plays${p.legend.weeksAtOne ? ` · ${p.legend.weeksAtOne}× #1` : ''}${p.legend.certification.tier !== 'none' ? ` · ${p.legend.certification.label}` : ''}`
      : 'Sincronize semanas para revelar';
    drawTruncated(ctx, sub, 276, y + 150, 712);

    if (p.legend?.weeks) {
      ctx.fillStyle = accentGold;
      ctx.font = font(700, 19);
      ctx.fillText(`Pico #${p.legend.peak ?? '—'} · ${p.legend.weeks} semanas no Top 100`, 276, y + 186);
    }
  });

  // Historic records strip at bottom
  const recY = 984;
  ctx.fillStyle = pal.card;
  ctx.beginPath();
  ctx.roundRect(64, recY, 952, 200, 28);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = accentGold;
  ctx.font = font(800, 18);
  ctx.fillText('MARCOS & RECORDES ABSOLUTOS', 92, recY + 42);

  const lines = [
    hall.records.peakDay
      ? `Dia recorde: ${hall.records.peakDay.date} · ${fmt(hall.records.peakDay.plays)} plays (${hall.records.peakDay.topArtist})`
      : null,
    hall.records.longestDayStreak
      ? `Maior sequência: ${hall.records.longestDayStreak.days} dias seguidos ouvindo música`
      : null,
    hall.hitmakers[0]
      ? `Maior hitmaker: ${hall.hitmakers[0].artist} (${hall.hitmakers[0].numberOneSongs} músicas em #1)`
      : null,
  ].filter(Boolean) as string[];

  lines.forEach((line, i) => {
    ctx.fillStyle = pal.fg;
    ctx.font = font(650, 22);
    drawTruncated(ctx, line, 92, recY + 86 + i * 38, 896);
  });

  ctx.fillStyle = pal.muted;
  ctx.font = font(500, 18);
  ctx.fillText(`${hall.totals.loadedWeeks}/${hall.totals.totalWeeks} semanas sincronizadas · Hall da Fama auditável`, 64, 1254);

  ctx.fillStyle = pal.fg;
  ctx.globalAlpha = 0.65;
  ctx.font = font(600, 16);
  ctx.fillText('feito com ❤️ por william santos', 64, 1298);
  ctx.globalAlpha = 1;

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Falha ao exportar card do Hall da Fama.'))), 'image/png'),
  );
}
