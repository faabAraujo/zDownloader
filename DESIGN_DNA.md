# DESIGN DNA — Família Monólito (zDownloader)

> **Documento Canônico de Identidade Visual e Engenharia de UI.**  
> **App:** zDownloader (`faabAraujo/zDownloader`) · **Família:** Suíte Monólito (*Notation* + *zDownloader*).  
> Qualquer desenvolvedor humano ou agente de IA que criar, refatorar ou corrigir telas, componentes ou ícones neste repositório **DEVE seguir integralmente este documento**.

---

## 1. Princípio da Família (DNA Compartilhado)

Os aplicativos da **Família Monólito** compartilham 100% da arquitetura visual, geometria, tipografia, superfícies neutras, micro-interações e proporções de janela — diferenciando-se apenas pela **cor de assinatura do produto** (modelo suíte Adobe) e pelos recursos específicos de cada domínio:

| Produto | Cor de Assinatura (Dark) | Cor de Assinatura (Light) | Símbolo Interno |
| :--- | :--- | :--- | :--- |
| **Notation** | Monocromático `#FBFBFB` *(+ 12 temas extras opcionais)* | Monocromático `#111114` | Camadas (`Layers`) |
| **zDownloader** *(este repo)* | Solar Yellow `#F5C428` | Solar Yellow `#EAB308` | Raio (`Zap`) |

---

## 2. Arquitetura Obrigatória de Estilos

Os estilos **devem** seguir a divisão exata em 3 camadas carregadas nesta ordem em `src/main.tsx`:

1. `@fontsource-variable/geist` — Fonte oficial embutida localmente (100% offline).
2. `src/styles/tokens.css` — **Única fonte da verdade** para cores, tipografia, espaçamento, raios, dimensões de shell, sombras e camadas (`z-index`).
3. `src/styles/motion.css` — Escala `transitions.dev` (5 dimensões) e keyframes/utilitários compartilhados (`t-view`, `t-shake`, `t-skel-block`, `t-shimmer`, `t-toast`, `t-check-path`, `t-badge-pop`, `updatePulse`, `spin`).
4. `src/styles/app.css` — Layout e componentes consumindo **exclusivamente** os tokens de `tokens.css` e `motion.css` (zero hex hardcoded).

---

## 3. Tokens Oficiais da Família

### 3.1 Temas Oficiais da Família
O atributo raiz obrigatório em `<html>` é `data-theme`, **sempre persistido** em `localStorage` (`zdownloader:theme`):
- **Padrão Escuro:** `data-theme="monolito-noir"`
- **Padrão Claro:** `data-theme="monolito-claro"`

#### Superfícies & Textos — `monolito-noir`
| Token | Valor Hex / RGBA | Uso |
| :--- | :--- | :--- |
| `--bg-canvas` / `--bg-sidebar` | `#0C0C0C` | Fundo estrutural da janela, titlebar e sidebar |
| `--bg-panel` / `--bg-panel-solid` | `#131315` | Folha principal arredondada do workspace e modais |
| `--bg-card` | `#19191D` | Cards, badge neutro da marca e superfícies agrupadas |
| `--bg-card-hover` | `#212026` | Hover de cards, checkboxes/switches inativos |
| `--bg-card-active` | `#2A2930` | Card ativo/selecionado |
| `--bg-input` | `#1D1C21` | Inputs, barra de URL e campos |
| `--bg-elevated` | `#222128` | Popovers, menus `CustomSelect`, toasts e pílula flutuante |
| `--bg-hover` / `--bg-active` | `rgba(255,255,255,0.06)` / `0.11` | Hover e estado pressionado sutis |
| `--text-primary` | `#FBFBFB` | Títulos, conteúdo principal e ícones ativos |
| `--text-secondary` | `#A6A6A6` | Subtítulos, labels e itens de navegação |
| `--text-muted` | `#6B6B70` | Placeholders, caminhos e metadados |
| `--text-on-media` / `--scrim-media` | `#FFFFFF` / `rgba(12,12,12,0.80)` | Badges sobre thumbnails de vídeo |

#### Superfícies & Textos — `monolito-claro`
| Token | Valor Hex / RGBA | Uso |
| :--- | :--- | :--- |
| `--bg-canvas` / `--bg-sidebar` | `#ECECF0` | Fundo estrutural da janela, titlebar e sidebar |
| `--bg-panel` / `--bg-panel-solid` | `#F7F7F9` | Folha principal arredondada do workspace |
| `--bg-card` / `--bg-elevated` / `--bg-input` | `#FFFFFF` | Cards elevados borderless, inputs e popovers |
| `--bg-card-hover` / `--bg-card-active` | `#F0F0F4` / `#E4E4EB` | Estados de interação em cards |
| `--text-primary` / `--text-secondary` / `--text-muted` | `#111114` / `#5C5C66` / `#8C8C96` | Hierarquia tipográfica clara |

#### Assinatura do zDownloader (Solar Yellow) & Estados Semânticos
| Token | `monolito-noir` | `monolito-claro` |
| :--- | :--- | :--- |
| `--primary-bg` / `--primary-bg-hover` / `--primary-text` | `#F5C428` / `#FFD347` / `#0C0C0C` | `#EAB308` / `#D9A006` / `#111114` |
| `--accent` / `--accent-bright` / `--accent-soft` | `#F5C428` / `#FFD347` / `rgba(245,196,40,0.14)` | `#EAB308` / `#CA8A04` / `rgba(234,179,8,0.16)` |
| `--success` / `--success-bg` | `#51D083` / `rgba(81,208,131,0.14)` | `#16A34A` / `rgba(22,163,74,0.12)` |
| `--warning` / `--warning-bg` | `#E5B84B` / `rgba(229,184,75,0.15)` | `#D97706` / `rgba(217,119,6,0.12)` |
| `--danger` / `--danger-bg` | `#EF6461` / `rgba(239,100,97,0.14)` | `#DC2626` / `rgba(220,38,38,0.11)` |

### 3.2 Tipografia
- **Família Única (UI & Números):** `'Geist Variable', 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (embutida offline via `@fontsource-variable/geist`).
- **Números & Métricas (`.mono`):** Mesma família `--font-sans` com `font-variant-numeric: tabular-nums` (`--font-mono: var(--font-sans)`).
- **Base:** `font-size: 14px; line-height: 1.5;`.
- **Escala Oficial:** `--text-xs: 11px`, `--text-sm: 12px`, `--text-md: 13px`, `--text-base: 14px`, `--text-lg: 16px`, `--text-xl: 18px`, `--text-2xl: 20px`, `--text-3xl: 26px`, `--text-display: 40px`.
- **Pesos Permitidos:** `400` (`regular`), `500` (`medium`), `600` (`semibold`), `700` (`bold`).

### 3.3 Geometria, Espaçamento & Camadas (`z-index`)
- **Grid de Espaçamento (base `4px`):** `--space-1: 4px` até `--space-8: 32px`.
- **Raios Oficiais:** `--radius-sm: 8px`, `--radius-md: 12px`, `--radius-card: 16px`, `--radius-panel: 22px`, `--radius-modal: 24px`, `--radius-pill: 999px`.
- **Camadas (`z-index`):** `--z-sticky: 20`, `--z-floating: 40`, `--z-modal: 500`, `--z-modal-nested: 560`, `--z-modal-top: 620`, `--z-popover: 720`, `--z-lightbox: 850`, `--z-toast: 950`.

---

## 4. Padrões Obrigatórios de Shell, Layout e Componentes

1. **Titlebar (`46px` — idêntica ao Notation):**
   - Frameless (`decorations: false`), `height: var(--titlebar-h)` (`46px`), `padding: 0 12px 0 10px`.
   - Controles de janela circulares `30×30px` (`999px`), ícone Maximizar/Restaurar dinâmico (`<Square size={12} />` / `<Copy size={12} />`), hover de fechar vermelho translúcido (`var(--danger-bg)` + `var(--danger)`).
   - Pílula de update com dot pulsante (`updatePulse`).
2. **Sidebar (Espelho 1:1 com o Notation):**
   - Shell com `padding: 2px 12px 12px 10px; gap: 12px;`.
   - Largura `264px` expandida / `72px` recolhida (rail), sem bordas.
   - Cabeçalho `48px` (`padding: 6px 8px 10px 10px`) com botão de recolher `32×32px` (ícone `16px`).
   - Badge da marca `32×32px` (`radius: 10px`) com **fundo neutro `var(--bg-card)`** e raio Solar Yellow `var(--accent)`; permanece visível no topo no modo rail.
   - Itens de menu: altura `38px`, `padding: 0 14px`, `gap: 11px`, fonte `13.5px`, ícones **Lucide `18px`** (`lucide-react`, `strokeWidth={2}`), pílula ativa deslizante via `useSlidingIndicator`.
   - Rodapé sem borda com animação FLIP ao expandir/recolher e botão de status do motor em pílula (`height: 34px; border-radius: 999px;`) com **texto neutro e ícone na cor `var(--accent)`** (sem bolinhas verde/vermelha gritantes).
3. **Cabeçalho Unificado das Telas Principais (`.view-header`):**
   - Aplicado identicamente em **Fila**, **Histórico** e **Ajustes**:
     - Container com `padding: 24px 28px 22px` e `gap: 16px` (borderless).
     - Ícone Lucide (`24px`, `strokeWidth={2}`) dentro de badge `.view-header-icon` (`44×44px`, `radius: 14px`, `background: var(--accent-soft)`, `color: var(--accent)`).
     - Título `.view-title` em `21px` bold (`letter-spacing: -0.022em`, `line-height: 1.18`), subtítulo `.view-subtitle` em `12.5px`, e barra de ações `.view-header-actions` com botões em `height: 32px` e filtros segmentados `.toolbar-group` (`radius: 999px; padding: 3px`) com ícone Lucide `14px` antes do texto.
4. **Efeito Atmosférico & Rolagem Híbrida:**
   - Brilho radial na Home (`.horizon-arc` / `.horizon-rim`) derivado **exclusivamente** de `color-mix(in srgb, var(--accent) ...)` — proibido hex hardcoded.
   - **Listas internas roláveis** (ex.: `.playlist-list` no `InspectorCard`): usam barra fina de `4px` arredondada **sem setas** (`::-webkit-scrollbar-button { display: none }`) e `scrollbar-gutter: stable`.
   - **Workspace principal (fluxos longos):** mantém scrollbars nativas ocultas (`scrollbar-width: none`) acompanhadas de `.scroll-hint-fade` com degradê na cor `--bg-panel` e pílula `28×28px` centralizada.
5. **Iconografia Oficial — Lucide Icons (`lucide-react`):**
   - Todos os ícones de interface usam `lucide-react` em múltiplos pares (`14`/`16`/`18`/`24`/`30px`, `strokeWidth={2}` padrão) sem `transform: scale()` em ícones ativos para máxima nitidez em monitores 100% DPI.
   - O raio da marca (`Zap` no topo da sidebar e na tela inicial) usa `fill="currentColor"` para destaque de assinatura.
6. **Controles Unificados:**
   - **Botões:** pílula `999px` borderless em 3 alturas (`--btn-h-sm: 32px`, `--btn-h-md: 38px`, `--btn-h-lg: 44px`), `:active` `scale(0.975)`, `:disabled` `opacity: 0.42`.
   - **Selects:** sempre `<CustomSelect />` via Portal (`z-index: var(--z-popover)`). Proibido `<select>` nativo.
   - **Checkboxes:** `Square` / `CheckSquare` (`Lucide`, `14px`/`18px`, cor `--accent` quando marcado) ou `18×18px`, `radius: 6px`, borderless tonal (`var(--bg-card-hover)` → `var(--accent)`).
   - **Switches:** `40×22px` (thumb `16px`), `role="switch"` + `aria-checked`.
   - **Toasts:** centralizados na base (`bottom: 24px; left: 50%`), pílula `999px` borderless com ícone semântico (`--success`, `--danger`, `--accent`).
   - **Acessibilidade:** `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.
7. **Ícones Desktop (Windows Taskbar) & Instalador NSIS:**
   - Master `1024×1024` com squircle `832×832` centralizado (`81.25%` de ocupação, `rx = 196`, margem `96px`) sobre gradiente Monólito `#1B1B20 → #0D0D10` + anel interno sutil + raio Solar Yellow `#F5C428`.
   - Instalador `src-tauri/nsis/dark-theme.nsh` sincronizado com `#0C0C0C`, `#131315`, `#1D1C21` e `#F5C428`.

---

## 5. O Que NÃO Fazer (Regras Bloqueantes)

- **NUNCA** escrever cores hex (`#...`) ou `rgba()` em `app.css`, `motion.css` ou componentes `.tsx` (cores vivem exclusivamente em `src/styles/tokens.css`, salvo metadados de marca de plataformas externas em `platform.ts`).
- **NUNCA** referenciar variáveis CSS inexistentes (ex.: `--ink-*`, `--ok`, `--err`).
- **NUNCA** usar `<select>` HTML nativo — sempre usar `<CustomSelect />`.
- **NUNCA** adicionar `border: 1px solid`, barras laterais (`border-left: 3px solid`) ou chanfros parciais (`border-right`/`border-bottom`) em cards, inputs, painéis, sidebar, rodapé da sidebar, cabeçalhos de tela, modais ou toasts.
- **NUNCA** adicionar `<link>` de fontes externas (Google Fonts CDN) em `index.html` nem liberar domínios de fonte externa na CSP de `tauri.conf.json`.
- **NUNCA** adicionar sons de clique/feedback sonoro de UI.
- **NUNCA** alterar a altura da titlebar (`46px`), largura da sidebar (`264px` / `72px`) ou altura dos itens de menu (`38px`) sem espelhar no Notation.

---

## 6. Checklist de Conformidade Visual (para Novas Telas / Features / PRs)

- [ ] A nova UI usa exclusivamente tokens de `src/styles/tokens.css` e `src/styles/motion.css` (`0` hex hardcoded em `app.css`)?
- [ ] Usa **Lucide Icons (`lucide-react`)** em tamanhos pares (`14`/`16`/`18`/`24px`) sem `transform: scale()` em ícones ativos?
- [ ] Foi testada em **`monolito-noir`** e **`monolito-claro`** com persistência de tema?
- [ ] Todos os botões seguem formato pílula (`999px`) e alturas `32 / 38 / 44px`?
- [ ] Todos os selects usam `<CustomSelect />` (nenhum `<select>` nativo)?
- [ ] Todas as superfícies são 100% borderless tonais (sem `border-left` decorativo ou chanfros)?
- [ ] Listas internas roláveis usam scrollbar discreta `4px` (`scrollbar-gutter: stable`) e páginas longas usam `<ScrollHint />`?
- [ ] A hierarquia de `z-index` usa exclusivamente `--z-*`?
- [ ] Foco por teclado (`:focus-visible`) e atributos ARIA (`role="switch"`, `aria-checked`, `aria-live`) estão corretos?
- [ ] `npm run build` e testes unitários passam sem erros?
