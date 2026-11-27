# Regra Permanente de Design System — Família Monólito (zDownloader)

**Obrigatório em qualquer alteração de interface (UI/CSS/TSX/ícones) no zDownloader:**

1. **Fonte Única da Verdade:** Antes de criar ou editar qualquer componente visual, consulte [DESIGN_DNA.md](../../DESIGN_DNA.md) e utilize exclusivamente os tokens definidos em `src/styles/tokens.css` e `src/styles/motion.css`.
2. **Proibição Absoluta de Hardcode:** Nunca escreva cores hex (`#...`) ou `rgba()` em `src/styles/app.css`, `src/styles/motion.css` ou arquivos `.tsx` (exceto metadados de cor de plataformas externas em `src/lib/platform.ts`). Nunca referencie variáveis CSS não declaradas (`--ink-*`, `--ok`, `--err`).
3. **Alinhamento 1:1 com a Família (Notation):**
   - Mantenha a fonte **Geist Variable** offline (`@fontsource-variable/geist`, proibido Google Fonts CDN) e `--font-mono: var(--font-sans)` com `tabular-nums`.
   - Preserve os temas oficiais `monolito-noir` (`#0C0C0C / #131315 / #19191D / #212026 / #1D1C21 / #222128`) e `monolito-claro` (`#ECECF0 / #F7F7F9 / #FFFFFF`), sempre persistidos em `localStorage`, com assinatura Solar Yellow (`#F5C428` / `#EAB308`).
   - Preserve exatamente: titlebar `46px` com controles circulares `30×30px` (`--danger-bg`/`--danger` ao fechar + maximizar/restaurar dinâmico); sidebar `264px` / rail `72px` com logo squircle `32×32px` de fundo neutro (`var(--bg-card)` + raio `var(--accent)`), itens `38px` com ícones `16px`, `useSlidingIndicator` e rodapé sem borda com animação FLIP; botões pílula `32 / 38 / 44px`; checkboxes `18×18px` borderless; switches `40×22px`; toasts centralizados embaixo em pílula `999px` borderless com ícone semântico.
4. **Política Borderless & Componentes:**
   - Toda a interface deve permanecer **100% borderless tonal**.
   - Nunca use `<select>` HTML nativo — use sempre `<CustomSelect />` (`z-index: var(--z-popover)`).
   - Todo brilho atmosférico (`.horizon-glow`, `.z-hero-card`) deve derivar de `color-mix(in srgb, var(--accent) ...)`, nunca de hex fixos.
5. **Proibições Permanentes:** Não adicionar sons táteis de clique, não alterar a proporção dos ícones desktop (`832×832` em `1024×1024`, `rx = 196`) nem desalinhar o instalador NSIS (`src-tauri/nsis/dark-theme.nsh`).
6. **Validação:** Toda alteração visual deve ser validada em `monolito-noir` e `monolito-claro` e passar no `npm run build` com `0` hex hardcoded em `app.css`.
