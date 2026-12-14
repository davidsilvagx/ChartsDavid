<div align="center">
  <img src="public/favicon.svg" alt="LastChart Studio Pro" width="84" height="84" />

  <h1>LastChart Studio Pro</h1>

  <p>
    <strong>Seu gosto. Sua era. Seu palco.</strong><br />
    Transforme seu histórico do Last.fm em rankings semanais auditáveis, recordes pessoais, premiações e vídeos animados em 60fps.
  </p>

  <p>
    <img src="https://img.shields.io/badge/versão-0.1.4%20beta-10b981?style=flat-square" alt="Versão 0.1.4 beta" />
    <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=111" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
    <img src="https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Supabase-Auth%20%26%20Storage-3ecf8e?style=flat-square&logo=supabase&logoColor=111" alt="Supabase" />
    <img src="https://img.shields.io/badge/PWA-Offline%20Ready-0d141c?style=flat-square" alt="PWA" />
  </p>
</div>

---

## Sobre o Projeto

**LastChart Studio Pro** é um aplicativo web e **PWA** independente integrado à API oficial do **Last.fm**, enriquecido com metadados do **iTunes**, **MusicBrainz** e **Wikidata**, e sincronizado com contas privadas via **Supabase**.

Ele transforma seus scrobbles em tabelas semanais determinísticas no padrão **ZeroCharts** (sexta-feira `00:00` a quinta-feira `23:59`), gera gráficos e vídeos animados em **60fps**, organiza conquistas, premiações pessoais e comparações entre perfis — tudo com armazenamento local rápido em `IndexedDB` e backup privado na nuvem.

---

## Principais Recursos

### Charts & Histórico Auditável
- **Tabela Semanal Padrão ZeroCharts:** corte determinístico de sexta `00:00` a quinta `23:59` com `Temporal`, cálculo real de pico, semanas no chart, semanas em `#1` e *chart run* preservados sem misturar épocas.
- **Hall de Recordes & Certificações:** maiores domínios em `#1`, longevidade no Top 100, maiores saltos, maiores estreias e certificações pessoais (Prata, Ouro, Platina, 2× Platina e Diamante).
- **Mesclagem Auditável de Aliases:** unifique variações de faixas, álbuns ou artistas localmente com reversão instantânea, sem alterar os scrobbles originais salvos no `IndexedDB`.
- **Card Semanal Top 10 (`PNG 1080×1350`):** pronto para compartilhar em redes sociais.

### Estúdio de Vídeo 60fps
- **Trajetória em Linhas (estilo Billboard):** curvas Bézier suaves, escalas `Top 10` a `Top 100`, grade limpa, coroa e confetes ao atingir `#1`, destaque ao entrar no Top 10 e suporte a *re-entries*.
- **Corrida de Reproduções (estilo Chart Race):** barras horizontais animadas por reproduções acumuladas ou semanais, capas circulares e ultrapassagens em tempo real.
- **Exportação Completa:** formatos `16:9`, `9:16` e `1:1`, personalização de paleta/velocidade/espessura, **Trilha do #1** (arquivos locais via tags ID3/MP4/Vorbis) e exportação em `WebM`/`MP4` ou `PNG`.

### Spotlight, Premiações & Perfil Musical
- **Spotlight & Cerimônia:** edição pessoal com as **100 categorias da 69ª edição do Grammy (2027)**, votação pessoal, **júri automático** (6 jurados com critérios explícitos) ou modo híbrido, e cerimônia animada com revelação e confetes *(simulação independente, sem vínculo com a Recording Academy)*.
- **Carreira & Grammys Oficiais:** discografia e estreias via **MusicBrainz** e indicações/vitórias via **Wikidata**.
- **Perfil Musical & Comparação:** 16 perfis musicais em 4 eixos, relógio de audição, signo musical e comparação de até **5 perfis** com matriz de afinidade e parada do grupo.
- **Catálogo Enriquecido:** capas em alta resolução (`600×600`), prévias de 30s com `MiniPlayer` flutuante e estimativa de tempo ouvido.

### Conta Privada, Backup & Mobile
- **Autenticação & Backup na Nuvem:** login obrigatório com confirmação por código de e-mail, isolamento por conta no `IndexedDB` e backup comprimido com verificação de integridade (`SHA-256`) no **Supabase** (com RLS).
- **Sincronização entre Aparelhos:** transferência por QR Code/link com cifragem ponta a ponta `AES-GCM` ou exportação/importação manual de projeto.
- **PWA & Notificações:** instalável no celular e desktop, temas Claro/Escuro/Sistema, suporte offline do histórico e notificações Web Push de marcos (opt-in).

---

## Tecnologias Utilizadas

| Camada | Tecnologias |
| --- | --- |
| **Frontend** | React 19, TypeScript 5.9, Vite 8, Web Workers, Canvas 2D, `Temporal` polyfill |
| **Armazenamento Local** | IndexedDB (`idb`), LocalStorage isolado por workspace, Service Worker PWA |
| **Autenticação & Backup** | Supabase Auth (PKCE + OTP), Postgres RPC, Supabase Storage privado com RLS |
| **APIs & Serverless** | Vercel Functions (`/api/*`), Netlify Functions, Cloudflare Pages Functions, Last.fm, iTunes, MusicBrainz, Wikidata, Web Push |
| **Qualidade & Testes** | Vitest, `fake-indexeddb`, TypeScript strict (`tsc --noEmit`) |

---

## Como Rodar Localmente

### Pré-requisitos
- **Node.js `>= 20.19.0`**
- Chave da API do [Last.fm](https://www.last.fm/api/account/create)
- Projeto ativo no [Supabase](https://supabase.com/) (para login e backup privado)

### Passo a passo

```bash
# 1. Instale as dependências
npm install

# 2. Crie o arquivo de ambiente a partir do modelo
cp .env.example .env.local

# 3. Inicie o servidor de desenvolvimento (com rotas /api locais)
npm run dev
```

### Variáveis de Ambiente Principais

| Variável | Onde configurar | Finalidade |
| --- | --- | --- |
| `LASTFM_API_KEY` | Servidor / `.env.local` | Proxy oficial da API do Last.fm (`/api/lastfm`) |
| `VITE_SUPABASE_URL` | Cliente e Servidor | URL do projeto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Cliente e Servidor | Chave pública (*publishable/anon*) protegida por RLS |
| `BLOB_READ_WRITE_TOKEN` | Servidor (opcional) | Armazenamento privado da sincronização entre aparelhos (`/api/sync`) |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Servidor (opcional) | Notificações Web Push com o app fechado |
| `CRON_SECRET` | Servidor (opcional) | Proteção do cron diário de notificações (`/api/push-cron`) |

> Veja todas as opções comentadas em [`.env.example`](.env.example).

---

## Scripts Disponíveis

```bash
npm run dev            # Servidor de desenvolvimento com proxy /api local
npm run typecheck      # Verificação estrita TypeScript (tsc --noEmit)
npm test               # Executa a suíte de testes unitários com Vitest
npm run build          # Typecheck + build de produção em dist/
npm run preview        # Pré-visualiza o build de produção localmente
npm run version:check  # Verifica consistência entre manifesto, package.json e CHANGELOG
```

---

## Deploy

O projeto já inclui adaptadores prontos para três plataformas:

- **Vercel (Recomendado):** [`vercel.json`](vercel.json) + [`api/`](api/) — importe o repositório na Vercel, configure as variáveis de ambiente e publique.
- **Cloudflare Pages:** [`functions/api/`](functions/api/) — build `npm run build`, saída `dist`.
- **Netlify:** [`netlify.toml`](netlify.toml) + [`netlify/functions/`](netlify/functions/).

> Para produção com contas privadas, execute a migration SQL em [`supabase/migrations/`](supabase/migrations/) no seu projeto Supabase e configure as URLs de redirecionamento de autenticação.

---

## Documentação Adicional

- [`docs/PROJETO-TECNICO.md`](docs/PROJETO-TECNICO.md) — arquitetura, regras de calendário, desempate e motor gráfico 60fps
- [`docs/LOGIN-E-SINCRONIZACAO.md`](docs/LOGIN-E-SINCRONIZACAO.md) — fluxo de autenticação, RLS e sincronização de snapshots
- [`CHANGELOG.md`](CHANGELOG.md) — histórico de versões e entregas
