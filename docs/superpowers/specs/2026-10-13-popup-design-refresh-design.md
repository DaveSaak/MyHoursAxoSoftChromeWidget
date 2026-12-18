# Popup Design Refresh — Design

Date: 2026-10-13
Status: Approved for planning

## Goal

The popup looks dated (heavy radial-gradient background, inconsistent spacing/radii, Bootstrap-4-era pills and buttons, mixed fonts). Refresh it to a modern, quiet "tool" look (Linear/Raycast style) **without changing layout, markup structure, or behavior**.

## Scope

In scope:
- `popup.html` (all tabs: Tracker, Ratio, Balance, Recent, Activities, Projects, PRs), styled via `themes.css` and `popup.css`.
- One targeted JS fix in `popup.js` `applyPopupTheme` (theme class removal).
- Adding a single Font Awesome icon to the Ratio nav link (only markup addition).

Out of scope:
- Options page (`options.html`, `optionsPage.css`).
- Content-script styles (`myhours.css`, `axo.css`).
- Layout/structure changes, removing Bulma/`sds.css`, dark mode.

## Approach

Token layer + component pass:
1. Introduce design tokens in `themes.css` `:root`.
2. Alias the legacy variables (`--spica-ink`, `--theme-primary`, `--theme-secondary`, `--theme-accent`, `--popup-bg`, `--panel-bg`, `--panel-border`) to the new tokens so existing rules keep working mid-migration.
3. Walk `popup.css` component by component, replacing hard-coded values with tokens. No new override stylesheet.

## 1. Tokens (`themes.css`, `:root`)

| Token | Value |
|---|---|
| `--surface-0` (page) | `#f6f7f9` |
| `--surface-1` (cards) | `#ffffff` |
| `--surface-2` (hover/wells) | `#f1f3f5` |
| `--border` | `#e4e7ec` |
| `--text-1` | `#1d2330` |
| `--text-2` | `#5b6475` |
| `--text-3` (muted meta) | `#8a93a3` |
| `--accent` | per theme (default `#2589BF`) |
| `--accent-soft` | `color-mix(in srgb, var(--accent) 12%, transparent)` |
| `--accent-contrast` | `#ffffff` |
| `--r-sm` / `--r-md` / `--r-pill` | `6px` / `10px` / `999px` |
| `--shadow-1` | `0 1px 2px rgb(16 24 40 / .06)` |
| `--shadow-2` | `0 4px 12px rgb(16 24 40 / .10)` |
| `--sp-1..5` | `4px 8px 12px 16px 24px` |
| `--fs-xs/sm/md/lg/xl` | `11px 12px 13px 15px 22px` |
| `--ease` | `150ms ease` |
| `--font` | `'Inter', 'Segoe UI', system-ui, sans-serif` |

Numbers/times use `font-variant-numeric: tabular-nums`.

Note: `html { font-size: 14px !important; }` stays (rem-based framework utilities depend on it); body text uses `--fs-md`.

## 2. Themes

- Each `body.theme-*` sets only `--accent` and optionally a faint tint on `--surface-0`. Neutrals are shared.
- Remove the gradient `background-image` on `body`; body uses `background: var(--surface-0)`.
- Accent appears only in: active nav item, primary buttons, focus rings, progress/charts, color bars.
- Accent values:

| Theme | `--accent` |
|---|---|
| spica (default, new) | `#2589BF` |
| frost | `#5b8db8` |
| forrest | `#2f6a4c` |
| bloom | `#c34f86` |
| desert | `#8b735d` |
| meadow | `#6b8e23` |
| aurora | `#6e7fd6` |
| cave (new; listed in JS but undefined) | `#4a5568` |

- JS fix: `popup.js` `applyPopupTheme` must remove all `theme-*` classes (currently misses `meadow`, `aurora`, `cave`) — derive the remove list from `supportedThemes`.
- The inline `font-family` style on `<body>` in `popup.html` is replaced by `font-family: var(--font)` in CSS.

## 3. Components (`popup.css`)

- **Nav rail `#pills-tab`**: ~60px wide, icon above 11px label, `--r-sm`+2 (8px) radius. Active: `--accent-soft` bg, `--accent` text. Hover: `--surface-2`. Ratio link gets an icon (`fa-solid fa-scale-balanced`) inside `.nav-item-icon-container` for consistency.
- **`.headerBar`**: title `--fs-lg` semibold, actions right-aligned, uniform icon buttons.
- **`.card`, `.stats-card-deck`, `.statistics-sm/-xs`**: `--surface-1`, 1px `--border`, `--r-md`, `--shadow-1`, padding `--sp-3`/`--sp-4`. Stat value large + tabular-nums; label `--fs-xs` `--text-3`.
- **Buttons**:
  - `.btn-light`, `.btn-transparent`, `.btn-toggle` → ghost (transparent, `--text-2`, hover `--surface-2`).
  - `.btn.roundButton` → 28px, `--r-sm` squircle; `.danger`/`.success` hover keep semantic red/green.
  - `.btn-clock-in`, `.kaboom-button`, `.panicButton` → solid `--accent` with `--accent-contrast` text (panic keeps its danger color).
- **Rows `.logContainer`, `.pull-request`, recent items**: padding 8×12px, hairline `--border` dividers, 3px rounded color bar (`.log-color-bar`, `.columnColorBar`), activity label (`.log-activity`) as muted pill, tags as `--r-pill` pills `--fs-xs`. Hover-revealed actions fade in with `--ease` (behavior unchanged).
- **Calendar** (`.calendar-day*`): tokenized colors; highlight uses `--accent-soft`.
- **Charts**: where Chart.js colors are configured in JS, read `--accent`/`--text-3` via `getComputedStyle(document.body)` at render time. Only touch charts whose colors are already set in code; no chart logic changes.
- **Scrollbar** `.customScroller`: 6px thumb, `--border` color, transparent track.
- **Focus**: `:focus-visible` → 2px `--accent` outline, offset 2px. `.btn.noFocus:focus` rule preserved.
- **Toastr**: card style (`--surface-1`, `--border`, `--shadow-2`, `--r-md`), keep semantic colors as left accent bar.
- **Cleanup**: remove `!important` where no longer needed and delete commented-out dead CSS in touched sections.

## 4. Verification

No automated CSS tests exist. Manual:
1. Capture "before" screenshots of each of the 7 tabs (narrow 400px) before changes.
2. Load unpacked extension; check all 7 tabs in narrow (400px) and wide (800px).
3. Check default (spica) + frost + bloom themes; switch themes in options and confirm popup updates without leftover classes.
4. Confirm interactions still work: hover-reveal log actions, drag-and-drop, edit-comment mode, toasts, charts render, login container.
5. Capture "after" screenshots for side-by-side comparison.

## Risks

- `sds.css`/Bulma rules may outrank `popup.css` selectors; resolve with selector specificity (scoped to `body`/`#pills-tab`) rather than new `!important`s.
- Legacy variable aliases must remain until every usage is migrated.
