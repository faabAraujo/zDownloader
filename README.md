# ⚡ zDownloader

**Versão atual:** `v1.2.4`

Aplicativo desktop nativo para Windows construído em **Rust + Tauri v2 + React** para baixar vídeos, áudios, legendas e playlists do **YouTube, TikTok, Instagram, Facebook, X, Twitch, Reddit e mais de 1.500 plataformas** — leve, rápido e 100% standalone (sem exigir instalação manual de dependências).

---

## Principais Recursos

- **Qualidade máxima nativa (até 4K / 2160p):** combina automaticamente streams DASH/HLS de vídeo e áudio AAC via **FFmpeg** em `.mp4`, `.mkv` ou `.webm`.
- **Extração de áudio:** converte para **MP3 (320 kbps)**, **M4A**, **FLAC Lossless** ou **OPUS** com capa e metadados embutidos.
- **Playlists e Legendas:** seleção individual de itens em playlists e download/embed de legendas (`.srt` ou embutidas no vídeo).
- **Suporte a Cookies:** leitura de cookies do navegador (Firefox/Chrome/Edge/Brave) ou importação de `cookies.txt` para Instagram, Facebook e conteúdos restritos, com fallback automático para vídeos públicos.
- **Fila em tempo real:** acompanhamento ao vivo das etapas (*Preparando*, *Baixando* com `%`, velocidade e ETA, *Convertendo FFmpeg* e *Concluído*), cancelamento instantâneo e histórico pesquisável com filtro por plataforma.
- **Auto-Updater nativo:** verifica novas versões automaticamente ao iniciar, valida assinatura criptográfica Minisign e atualiza em 1 clique.
- **Segurança:** validação TLS ativa, verificação **SHA-256** de binários (`yt-dlp` e `ffmpeg`), CSP restritiva no WebView2, proteção contra injeção de flags e abertura de pasta confinada ao diretório de downloads.

---

## Instalação (Windows)

1. Acesse a aba **[Releases](https://github.com/faabAraujo/zDownloader/releases/latest)**.
2. Baixe o instalador `zDownloader_<versão>_x64-setup.exe`.
3. Execute o instalador — **`yt-dlp` e `FFmpeg` já vêm embutidos**, não é necessário instalar mais nada.

---

## Desenvolvimento Local

Pré-requisitos: **Node.js 22+** e **Rust (stable)**.

```powershell
# Instalar dependências do frontend
npm install

# Rodar app desktop nativo (Tauri v2)
npm run tauri dev

# Validar frontend e backend
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
```

---

## Histórico de Versões

### `v1.2.4` — 2026-12-02
- **Retorno aos ícones Lucide (`lucide-react`):** migração completa de todos os 11 componentes de interface de volta para `lucide-react` (`strokeWidth={2}` padrão, tamanhos pares `14`/`16`/`18`/`24`/`30px` e `fill="currentColor"` no raio da marca `Zap`), com remoção total do wrapper `solarIcons.tsx` e da dependência `@solar-icons/react` para maior nitidez geométrica em telas 100% DPI e redução expressiva do bundle.

### `v1.2.3` — 2026-12-02
- **Nitidez de ícones (anti-serrilhado):** migração dos ícones de contorno de `Outline` (polígonos `evenodd` fixos) para **`Linear`** (`strokeWidth={1.75}` vetorial real), aplicação de `shapeRendering="geometricPrecision"` em todos os SVGs (`Bold` e `Linear`), remoção do `transform: scale(1.06)` nos ícones ativos da sidebar e alinhamento de todos os tamanhos ímpares (`13`/`15`/`17px`) para múltiplos pares (`14`/`16`/`18px`).

### `v1.2.2` — 2026-12-02
- **Iconografia Solar `Bold`:** substituição de todos os ícones `BoldDuotone` pela variante sólida `Bold` (`@solar-icons/react`) na sidebar, cabeçalhos de tela (`.view-header-icon`), estados vazios, destaque da tela inicial e toasts, atualizando também `solarIcons.tsx` e `DESIGN_DNA.md`.

### `v1.2.1` — 2026-12-02
- **Padronização fina 1:1 com o Notation:** ícones do rodapé da sidebar (`Abrir pasta` e `Alternar tema`) convertidos para **Solar `BoldDuotone`** com balanceamento óptico idêntico (`17px`/`18px`) e `gap: 6px`; alinhamento horizontal exato do rótulo `Menu` (`18px`) com os itens da navegação; ícones de menu em `17px BoldDuotone` com `scale(1.06)` no ativo e `font-weight: 550`; controles da titlebar alinhados aos tamanhos exatos do Notation (`15px`/`13px`/`15px`) e botões do modo rail uniformizados em `36×36px`.

### `v1.2.0` — 2026-12-02
- **DNA Visual v2 (Alinhamento total com Notation):** migração completa da iconografia para **Solar Icons (`@solar-icons/react`)** (`BoldDuotone` em menus, cabeçalhos e estados vazios; `Outline` em controles e ações), novo cabeçalho unificado `.view-header` (`44×44px` `radius: 14px`, `21px` bold) em *Fila*, *Histórico* e *Ajustes*, rodapé da sidebar com status neutro + ícone `var(--accent)` e rolagem híbrida (`4px` sem setas + `scrollbar-gutter: stable` na lista de playlists).
- **Playlists do YouTube aprimoradas:** exibição em tempo real da faixa atual (`Faixa X/N` + nome exato da música na Fila e na pílula flutuante), progresso global contínuo de 0% a 100%, limite explícito de **50 itens por download** (com compactação de intervalos e bloqueio visual/backend), continuação automática com `--ignore-errors` caso alguma faixa esteja indisponível e desativação do download/embutimento de capas por padrão para maior velocidade.
- **Tradução completa de erros para Português:** novo módulo tradutor no motor (`errors.rs`) e no Auto-Updater convertendo erros técnicos do `yt-dlp`, YouTube, Instagram/Facebook, FFmpeg, rede, TLS e disco em orientações claras em português.

### `v1.1.0` — 2026-11-26
- **DNA Visual Unificado (Família Monólito):** alinhamento 1:1 com o Notation usando fonte **Geist Variable** embutida offline (`@fontsource-variable/geist`, zero Google Fonts CDN), arquitetura modular `tokens.css` + `motion.css` + `app.css` com zero hex hardcoded e governança permanente em [DESIGN_DNA.md](./DESIGN_DNA.md) e `.agents/rules/design-dna.md`.
- **Alinhamento de Shell & Componentes:** titlebar unificada em `46px` com controles circulares `30×30px` e dot de update pulsante; sidebar `264px` / rail `72px` com logo squircle neutro `32×32px`, itens `38px` (`16px` ícones) e pílula deslizante corrigida; novo componente `CustomSelect` via Portal substituindo `<select>` nativo nos Ajustes; toasts centralizados na base em pílula borderless; persistência automática dos temas oficiais `monolito-noir` e `monolito-claro`.
- **Correções & Ícones Desktop:** corrigidas 9 variáveis CSS órfãs (`--ink-*`, `--ok`, `--err`) e regenerados os ícones desktop em proporção padronizada (`81,25%` squircle) para a barra de tarefas do Windows 11.

### `v1.0.2` — 2026-11-26
- **Janela frameless (sem barra nativa preta):** removida a barra de título padrão do Windows (`decorations: false`) e adicionada barra superior integrada ao tema do app com arraste, duplo clique para maximizar e controles customizados (`Minimizar`, `Maximizar/Restaurar` e `Fechar`).
- **Instalador NSIS personalizado:** tema escuro Monólito Noir (`#0C0C0C`) com detalhes e barra de progresso em Solar Yellow (`#F5C428`), cantos arredondados nativos no Windows 11 e arte exclusiva de cabeçalho e barra lateral com o ícone do zDownloader.

### `v1.0.1` — 2026-11-26
- Atualização de validação do fluxo de **Auto-Updater** (assinatura Minisign + `latest.json` via GitHub Actions).
- Adicionados `README.md` completo e regra obrigatória de sincronia de release (`.agents/rules/release-autoupdater.md`).

### `v1.0.0` — 2026-11-26
- Lançamento inicial do **zDownloader** (Rust + Tauri v2 + React 19).
- Suporte a YouTube, TikTok, Instagram, Facebook e +1.500 sites via `yt-dlp` + `FFmpeg` embutidos.
- Download de vídeos até 4K, áudio (MP3/M4A/FLAC/OPUS), playlists, legendas e cookies.
- Interface minimalista sem bordas com barra lateral recolhível, tema escuro/claro, indicadores em tempo real de preparação/conversão FFmpeg e histórico detalhado.
- Auditoria de segurança completa aplicada (CORS restrito, bloqueio de flag injection, TLS ativo, verificação SHA-256, CSP restritiva e confinamento do Explorer).

---

> **Aviso de uso:** O zDownloader atua apenas sobre streams públicos/não criptografados (não contorna DRM). Utilize apenas para arquivamento pessoal, uso educacional ou conteúdo com permissão adequada.
