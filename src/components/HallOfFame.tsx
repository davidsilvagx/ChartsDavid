import { useState } from 'react';
import {
  Award,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Crown,
  Disc3,
  Download,
  Flame,
  History,
  Medal,
  Music2,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { formatDateBR } from '../lib/calendar';
import { download, shareCardPDF } from '../lib/export';
import type { CertificationTier } from '../lib/charts';
import type { HallOfFameData } from '../lib/recap';
import { renderHallOfFamePoster } from '../lib/recapShare';
import type { Item, Kind } from '../lib/types';
import { Duration } from './Duration';
import { ScrollStrip } from './ScrollStrip';
import { Cover, Empty, MusicLoader, number } from './UI';

type HallTab = 'legends' | 'years' | 'certs' | 'milestones';
type CertFilter = 'all' | Exclude<CertificationTier['tier'], 'none'>;

const CERT_TIERS: Array<{ id: Exclude<CertificationTier['tier'], 'none'>; label: string; min: string }> = [
  { id: 'diamond', label: 'Diamante', min: '200+ plays' },
  { id: 'double-platinum', label: '2× Platina', min: '100+ plays' },
  { id: 'platinum', label: 'Platina', min: '50+ plays' },
  { id: 'gold', label: 'Ouro', min: '25+ plays' },
  { id: 'silver', label: 'Prata', min: '12+ plays' },
];

export function HallOfFame({
  hall,
  owner,
  dark,
  onDetail,
  onOpenYearRecap,
}: {
  hall: HallOfFameData;
  owner: string;
  dark: boolean;
  onDetail: (item: Item) => void;
  onOpenYearRecap: (year: number) => void;
}) {
  const [tab, setTab] = useState<HallTab>('legends');
  const [legendKind, setLegendKind] = useState<Kind>('artists');
  const [legendLimit, setLegendLimit] = useState<number>(12);
  const [certKind, setCertKind] = useState<'tracks' | 'albums'>('tracks');
  const [certFilter, setCertFilter] = useState<CertFilter>('all');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  if (!hall.totals.plays) {
    return (
      <Empty
        title="Seu Hall da Fama espera pelo primeiro scrobble"
        description="Sincronize semanas do seu perfil Last.fm ou importe seu histórico para eternizar suas lendas, discos de Diamante e campeões por ano."
      />
    );
  }

  const exportCard = async (asPdf: boolean) => {
    if (exporting) return;
    setExporting(true);
    setError('');
    try {
      const png = await renderHallOfFamePoster({ hall, owner, dark });
      download(asPdf ? await shareCardPDF(png) : png, `lastchart-hall-da-fama.${asPdf ? 'pdf' : 'png'}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível gerar o card do Hall da Fama.');
    } finally {
      setExporting(false);
    }
  };

  const legends = hall.legends[legendKind];
  const crowns = hall.crowns[legendKind];
  const certSummary = certKind === 'tracks' ? hall.certifications.tracksSummary : hall.certifications.albumsSummary;
  const certList = (certKind === 'tracks' ? hall.certifications.tracks : hall.certifications.albums).filter(
    entry => certFilter === 'all' || entry.cert.tier === certFilter,
  );
  const totalDiamonds = hall.certifications.tracksSummary.diamond + hall.certifications.albumsSummary.diamond;

  return (
    <div className="hall-of-fame">
      <section className="hall-hero">
        <div className="hall-hero-top">
          <div className="hall-hero-copy">
            <span className="eyebrow gold-eyebrow">
              <Crown size={14} /> HALL DA FAMA · ACERVO IMORTAL
            </span>
            <h2>As lendas da sua história musical</h2>
            <p>
              @{owner}
              {hall.totals.firstYear && hall.totals.lastYear
                ? ` · ${hall.totals.firstYear}–${hall.totals.lastYear}`
                : ''}
              {' · '}
              {hall.totals.loadedWeeks}/{hall.totals.totalWeeks} semanas sincronizadas
            </p>
          </div>

          <div className="hall-hero-actions">
            <button type="button" className="button primary small" disabled={exporting} onClick={() => void exportCard(false)}>
              {exporting ? <MusicLoader size="sm" tone="ink" /> : <Download size={15} />}
              <span>{exporting ? 'Gerando…' : 'Card PNG'}</span>
            </button>
            <button type="button" className="button small" disabled={exporting} onClick={() => void exportCard(true)}>
              <Download size={15} />
              <span>PDF</span>
            </button>
          </div>
        </div>

        <div className="hall-kpi-strip">
          <div>
            <strong>{number(hall.totals.plays)}</strong>
            <span>reproduções totais</span>
          </div>
          <div>
            <strong>{number(hall.totals.artists)}</strong>
            <span>artistas únicos</span>
          </div>
          <div>
            <strong>{number(hall.totals.activeDays)}</strong>
            <span>dias com música</span>
          </div>
          <div>
            <strong className="gold-num">{number(totalDiamonds)}</strong>
            <span>discos Diamante</span>
          </div>
        </div>
      </section>

      {error && <p className="alert error" role="alert">{error}</p>}

      <ScrollStrip className="hall-tabs-strip" trackClassName="hall-tabs" role="tablist" ariaLabel="Alas do Hall da Fama">
        {(
          [
            ['legends', 'Lendas & Coroas', Crown],
            ['years', 'Campeões por Ano', CalendarDays],
            ['certs', 'Certificações', Award],
            ['milestones', 'Marcos & Recordes', History],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            type="button"
            role="tab"
            key={id}
            aria-selected={tab === id}
            className={`button small ${tab === id ? 'primary' : ''}`}
            onClick={() => setTab(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </ScrollStrip>

      {tab === 'legends' && (
        <div className="hall-section">
          <div className="hall-section-bar">
            <div>
              <h3>Pódio de Todos os Tempos</h3>
              <p>Seus maiores nomes por total de reproduções acumuladas no histórico.</p>
            </div>
            <div className="segmented compact-seg" role="group" aria-label="Categoria das lendas">
              {(
                [
                  ['artists', 'Artistas', Users],
                  ['tracks', 'Músicas', Music2],
                  ['albums', 'Álbuns', Disc3],
                ] as const
              ).map(([k, lbl, Icon]) => (
                <button
                  type="button"
                  key={k}
                  className={legendKind === k ? 'selected' : ''}
                  aria-pressed={legendKind === k}
                  onClick={() => {
                    setLegendKind(k);
                    setLegendLimit(12);
                  }}
                >
                  <Icon size={14} />
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="hall-podium">
            {legends.slice(0, 3).map((leg, i) => (
              <button
                type="button"
                key={leg.item.id}
                className={`podium-card place-${i + 1}`}
                onClick={() => onDetail(leg.item)}
              >
                <span className="podium-medal">#{i + 1}</span>
                <Cover item={leg.item} size="large" round={legendKind === 'artists'} />
                <strong className="truncate">{leg.item.name}</strong>
                {legendKind !== 'artists' && <small className="truncate">{leg.item.artist}</small>}
                <div className="podium-stats">
                  <span className="podium-plays">{number(leg.item.plays)} plays</span>
                  {leg.weeksAtOne > 0 && (
                    <span className="podium-gold">
                      <Crown size={12} /> <Duration weeks={leg.weeksAtOne} /> em #1
                    </span>
                  )}
                  {leg.certification.tier !== 'none' && (
                    <span className={`cert-pill ${leg.certification.tier}`}>{leg.certification.label}</span>
                  )}
                </div>
              </button>
            ))}
          </div>

          {legends.length > 3 && (
            <div className="panel hall-list-panel">
              <ol className="hall-rank-list">
                {legends.slice(3, legendLimit).map((leg, i) => (
                  <li key={leg.item.id}>
                    <button type="button" onClick={() => onDetail(leg.item)}>
                      <span className="hall-rank-num">{String(i + 4).padStart(2, '0')}</span>
                      <Cover item={leg.item} round={legendKind === 'artists'} />
                      <div className="truncate">
                        <strong>{leg.item.name}</strong>
                        <small>
                          {legendKind !== 'artists' ? `${leg.item.artist} · ` : ''}
                          {leg.peak ? `Pico #${leg.peak} · ` : ''}
                          {leg.weeks > 0 ? `${leg.weeks} sem.` : 'fora do Top 100'}
                          {legendKind === 'artists' && leg.yearsPresent > 1 ? ` · ${leg.yearsPresent} anos` : ''}
                        </small>
                      </div>
                      <div className="hall-row-right">
                        <strong>{number(leg.item.plays)}</strong>
                        {leg.certification.tier !== 'none' && (
                          <span className={`cert-pill ${leg.certification.tier}`}>{leg.certification.label}</span>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
              {legends.length > 12 && (
                <div className="hall-list-more">
                  {legendLimit < legends.length && (
                    <button
                      type="button"
                      className="button small"
                      onClick={() => setLegendLimit(v => (v < 25 ? Math.min(25, legends.length) : legends.length))}
                    >
                      <ChevronDown size={15} />
                      <span>
                        Ver até Top {legendLimit < 25 ? Math.min(25, legends.length) : legends.length}
                      </span>
                    </button>
                  )}
                  {legendLimit > 12 && (
                    <button type="button" className="button small ghost" onClick={() => setLegendLimit(12)}>
                      <ChevronUp size={15} />
                      <span>Recolher para Top 12</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="hall-two-col">
            <section className="panel hall-subpanel">
              <div className="record-card-head">
                <Crown size={18} />
                <h3>Reis e Rainhas do #1</h3>
              </div>
              {crowns.length ? (
                <div className="hall-compact-rows">
                  {crowns.map(leg => (
                    <button type="button" key={leg.item.id} className="record-row" onClick={() => onDetail(leg.item)}>
                      <Cover item={leg.item} round={legendKind === 'artists'} />
                      <div className="truncate">
                        <strong>{leg.item.name}</strong>
                        <small>{legendKind === 'artists' ? `${number(leg.item.plays)} plays totais` : leg.item.artist}</small>
                      </div>
                      <span className="record-metric gold">
                        <Duration weeks={leg.weeksAtOne} /> em #1
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="note">Sincronize semanas para revelar os maiores reinados no #1.</p>
              )}
            </section>

            <section className="panel hall-subpanel">
              <div className="record-card-head">
                <Sparkles size={18} />
                <h3>Maiores Hitmakers (#1 distintos)</h3>
              </div>
              {hall.hitmakers.length ? (
                <div className="hall-compact-rows">
                  {hall.hitmakers.map(hm => (
                    <button type="button" key={hm.artist} className="record-row" onClick={() => onDetail(hm.item)}>
                      <Cover item={hm.item} round />
                      <div className="truncate">
                        <strong>{hm.artist}</strong>
                        <small>{hm.songs.join(', ')}</small>
                      </div>
                      <span className="record-metric gold">
                        {hm.numberOneSongs} {hm.numberOneSongs === 1 ? 'hit #1' : 'hits #1'}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="note">Ainda sem músicas em #1 confirmadas no histórico.</p>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'years' && (
        <div className="hall-section">
          <div className="hall-section-bar">
            <div>
              <h3>Galeria dos Campeões por Ano</h3>
              <p>Os grandes vencedores de cada ano sincronizado. Abra o Recap completo de qualquer era.</p>
            </div>
          </div>
          <div className="hall-years-grid">
            {hall.yearlyChampions.map(yc => (
              <article key={yc.year} className="hall-year-card">
                <header>
                  <div>
                    <span className="eyebrow">{yc.loadedWeeks}/{yc.totalWeeks} SEMANAS</span>
                    <h4>{yc.year}</h4>
                  </div>
                  <div className="hall-year-plays">
                    <strong>{number(yc.plays)}</strong>
                    <small>plays · {number(yc.uniqueArtists)} artistas</small>
                  </div>
                </header>
                <div className="hall-year-winners">
                  {yc.topArtist && (
                    <button type="button" className="hall-year-row" onClick={() => onDetail(yc.topArtist!)}>
                      <Cover item={yc.topArtist} round />
                      <div className="truncate">
                        <small>ARTISTA DO ANO</small>
                        <strong>{yc.topArtist.name}</strong>
                      </div>
                      <span>{number(yc.topArtist.plays)}p</span>
                    </button>
                  )}
                  {yc.topTrack && (
                    <button type="button" className="hall-year-row" onClick={() => onDetail(yc.topTrack!)}>
                      <Cover item={yc.topTrack} />
                      <div className="truncate">
                        <small>MÚSICA DO ANO</small>
                        <strong>{yc.topTrack.name}</strong>
                      </div>
                      <span>{number(yc.topTrack.plays)}p</span>
                    </button>
                  )}
                  {yc.topAlbum && (
                    <button type="button" className="hall-year-row" onClick={() => onDetail(yc.topAlbum!)}>
                      <Cover item={yc.topAlbum} />
                      <div className="truncate">
                        <small>ÁLBUM DO ANO</small>
                        <strong>{yc.topAlbum.name}</strong>
                      </div>
                      <span>{number(yc.topAlbum.plays)}p</span>
                    </button>
                  )}
                </div>
                <button type="button" className="button small full" onClick={() => onOpenYearRecap(yc.year)}>
                  <Sparkles size={14} />
                  <span>Abrir Recap {yc.year}</span>
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'certs' && (
        <div className="hall-section">
          <div className="hall-section-bar">
            <div>
              <h3>Estante de Certificações Pessoais</h3>
              <p>Placas concedidas automaticamente conforme suas reproduções acumuladas.</p>
            </div>
            <div className="segmented compact-seg" role="group" aria-label="Tipo de certificação">
              <button
                type="button"
                className={certKind === 'tracks' ? 'selected' : ''}
                onClick={() => setCertKind('tracks')}
              >
                <Music2 size={14} />
                <span>Músicas</span>
              </button>
              <button
                type="button"
                className={certKind === 'albums' ? 'selected' : ''}
                onClick={() => setCertKind('albums')}
              >
                <Disc3 size={14} />
                <span>Álbuns</span>
              </button>
            </div>
          </div>

          <div className="cert-vault-summary">
            <button
              type="button"
              className={`cert-vault-tile ${certFilter === 'all' ? 'active' : ''}`}
              onClick={() => setCertFilter('all')}
            >
              <strong>{number(Object.values(certSummary).reduce((a, b) => a + b, 0))}</strong>
              <span>Todos</span>
              <small>12+ plays</small>
            </button>
            {CERT_TIERS.map(t => (
              <button
                type="button"
                key={t.id}
                className={`cert-vault-tile tier-${t.id} ${certFilter === t.id ? 'active' : ''}`}
                onClick={() => setCertFilter(t.id)}
              >
                <strong>{number(certSummary[t.id])}</strong>
                <span>{t.label}</span>
                <small>{t.min}</small>
              </button>
            ))}
          </div>

          {certList.length ? (
            <div className="cert-vault-grid">
              {certList.map(({ item, cert }) => (
                <button type="button" key={item.id} className="cert-vault-item" onClick={() => onDetail(item)}>
                  <Cover item={item} />
                  <div className="truncate">
                    <strong>{item.name}</strong>
                    <small>{item.artist}</small>
                  </div>
                  <div className="hall-row-right">
                    <span className={`cert-pill ${cert.tier}`}>{cert.label}</span>
                    <small>{number(item.plays)}p</small>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="note">Nenhum item nesta faixa de certificação ainda.</p>
          )}
        </div>
      )}

      {tab === 'milestones' && (
        <div className="hall-section">
          <div className="hall-records-grid">
            {hall.records.peakDay && (
              <article className="hall-rec-card">
                <Flame size={20} />
                <span>DIA MAIS INTENSO</span>
                <strong>{number(hall.records.peakDay.plays)} plays</strong>
                <small>
                  {hall.records.peakDay.date} · {hall.records.peakDay.topArtist} ({hall.records.peakDay.topTrack})
                </small>
              </article>
            )}
            {hall.records.peakWeek && (
              <article className="hall-rec-card">
                <Trophy size={20} />
                <span>SEMANA MAIS INTENSA</span>
                <strong>{number(hall.records.peakWeek.plays)} plays</strong>
                <small>
                  Sem. {hall.records.peakWeek.number} ({hall.records.peakWeek.label}) · #1 {hall.records.peakWeek.leaderName}
                </small>
              </article>
            )}
            {hall.records.longestDayStreak && (
              <article className="hall-rec-card">
                <CalendarDays size={20} />
                <span>MAIOR SEQUÊNCIA DIÁRIA</span>
                <strong>{hall.records.longestDayStreak.days} dias seguidos</strong>
                <small>
                  De {formatDateBR(hall.records.longestDayStreak.startDate)} até{' '}
                  {formatDateBR(hall.records.longestDayStreak.endDate)}
                </small>
              </article>
            )}
            {hall.records.mostConsistentArtist && (
              <article className="hall-rec-card">
                <Medal size={20} />
                <span>ARTISTA MAIS CONSISTENTE</span>
                <strong>{hall.records.mostConsistentArtist.item.name}</strong>
                <small>
                  Presente em {hall.records.mostConsistentArtist.yearsPresent}{' '}
                  {hall.records.mostConsistentArtist.yearsPresent === 1 ? 'ano' : 'anos'} ·{' '}
                  {number(hall.records.mostConsistentArtist.item.plays)} plays
                </small>
              </article>
            )}
            {hall.records.longestChartRun && (
              <article className="hall-rec-card">
                <Crown size={20} />
                <span>MAIOR LONGEVIDADE (TOP 100)</span>
                <strong>{hall.records.longestChartRun.item.name}</strong>
                <small>
                  <Duration weeks={hall.records.longestChartRun.weeks} /> no chart · Pico #{hall.records.longestChartRun.peak}
                </small>
              </article>
            )}
            {hall.records.biggestJump && (
              <article className="hall-rec-card">
                <TrendingUp size={20} />
                <span>MAIOR ESCALADA EM 1 SEMANA</span>
                <strong>
                  +{hall.records.biggestJump.jump}{' '}
                  {hall.records.biggestJump.jump === 1 ? 'posição' : 'posições'}
                </strong>
                <small>
                  {hall.records.biggestJump.item.name} · Sem. {hall.records.biggestJump.weekNumber}
                </small>
              </article>
            )}
          </div>

          <section className="panel hall-milestones-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">MARCOS DO HISTÓRICO (LAST.FM STYLE)</span>
                <h3>Scrobbles que entraram para a história</h3>
                <p>Exatamente qual faixa e artista cravaram cada marco no seu arquivo sincronizado.</p>
              </div>
            </div>
            {hall.hasMissingGaps && (
              <p className="note">
                Há semanas não baixadas no seu calendário; os números dos marcos refletem a ordem dos scrobbles já salvos neste aparelho.
              </p>
            )}
            <ol className="milestone-timeline">
              {hall.milestones.map(m => (
                <li key={m.count}>
                  <span className="milestone-badge">{m.label}</span>
                  <div className="milestone-row">
                    <Cover
                      item={{
                        id: JSON.stringify(['tracks', m.artist, m.track, m.album]),
                        name: m.track,
                        artist: m.artist,
                        album: m.album,
                        image: m.image,
                      }}
                    />
                    <div className="truncate">
                      <strong>{m.track}</strong>
                      <small>
                        {m.artist}
                        {m.album ? ` · ${m.album}` : ''}
                      </small>
                    </div>
                    <time>{m.dateLabel}</time>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
