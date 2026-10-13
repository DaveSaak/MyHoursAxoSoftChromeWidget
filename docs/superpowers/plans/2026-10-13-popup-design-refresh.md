# Popup Design Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reskin the extension popup to a modern, quiet "tool" look via a design-token layer, without changing layout, markup structure, or behavior.

**Architecture:** New design tokens live in `themes.css`; each popup theme (`body.theme-*`) sets only its accent, and legacy variables are aliased to the new tokens on `body`. `popup.css` is then restyled component by component to consume tokens, and loaded after Bulma/`sds.css` so it wins at equal specificity. Chart.js colors are read from the tokens at render time through one small helper.

**Tech Stack:** Chrome MV3 extension, plain CSS (with native CSS nesting, already used in `popup.css`), jQuery, Chart.js, Font Awesome 6, toastr.

**Spec:** `docs/superpowers/specs/2026-10-13-popup-design-refresh-design.md`

## Global Constraints

- Popup only. Do not modify `options.html`, `optionsPage.css`, `optionsPage.js`, `myhours.css`, `axo.css`.
- In `themes.css`, do NOT change the existing `:root` legacy block, the `body[data-theme=…]` blocks, or the `.theme-tile[…]` blocks — the options page uses them.
- No markup changes in `popup.html` except: (a) moving the `popup.css` `<link>`, (b) removing the inline `font-family` on `<body>`, (c) adding an icon to the Ratio nav link.
- JS changes limited to: `applyPopupTheme` in `popup.js`, a `themeColor` helper in `utils.js`, and chart color literals in `projects-view.js`, `recent-items-view.js`, `ratio-view.js`.
- Keep `html { font-size: 14px !important; }` and `html { height: 599px !important; }` unchanged.
- The selector `.drag-over` must stay exactly `.drag-over` as a standalone rule in `popup.css` — `updateCSSClass` in `popup.js:2136` finds it by `selectorText`.
- All `--accent` values are 6-digit hex (required by `themeColor`).
- Do not add new `!important` except where a vendor stylesheet already uses `!important` (toastr icons).
- Token values (verbatim from spec): `--surface-0 #f6f7f9`, `--surface-1 #ffffff`, `--surface-2 #f1f3f5`, `--border #e4e7ec`, `--text-1 #1d2330`, `--text-2 #5b6475`, `--text-3 #8a93a3`, `--r-sm 6px`, `--r-md 10px`, `--r-pill 999px`, `--shadow-1 0 1px 2px rgb(16 24 40 / .06)`, `--shadow-2 0 4px 12px rgb(16 24 40 / .10)`, spacing `4/8/12/16/24px`, font sizes `11/12/13/15/22px`, `--ease 150ms ease`.
- Theme accents: spica `#2589BF`, frost `#5b8db8`, forrest `#2f6a4c`, bloom `#c34f86`, desert `#8b735d`, meadow `#6b8e23`, aurora `#6e7fd6`, cave `#4a5568`.

## Deviations from spec (decided while planning)

- **Load order instead of specificity hacks:** `popup.css` currently loads *before* `bulma.css`/`sds.css`, so they win ties. Moving `popup.css` last is the cleanest way to honor "no new `!important`".
- **Dead CSS deleted, not restyled:** `.btn-toggle`, `.btn-clock-in`, `.actionButton`, `.panicButton`, `.tagX`, `.stats-card-deck`, `.myHoursStats`, `.attendanceStats` are not referenced in any `.html`/`.js` file.
- **Kaboom buttons keep their user-configured color:** `popup.js:2016` sets their background inline from user config, so only shape/hover are modernized (not "solid accent").

## Testing approach

There is no automated test harness for this extension and the change is visual. Every task is verified manually in the real popup:

1. `chrome://extensions` → Developer mode on → **Load unpacked** → select the repo folder (first time only); afterwards click the **reload** ↻ icon on the extension card.
2. Click the extension icon to open the popup. Right-click inside the popup → **Inspect** to get DevTools for it.
3. Theme is chosen on the options page (right-click extension icon → Options → theme tiles); reopen the popup after changing it.
4. Wide layout: in popup DevTools console run `document.body.classList.replace('narrow','wide')` (temporary, per session).

## Review Focus

1. **Bulma/`sds.css` rules that used to win now lose** after the load-order move (e.g. `.card`, `.tag`, `.nav-pills`, headings) — every tab must still look intentional; compare against the "before" screenshots (checked in Task 1 Step 6 and Task 7).
2. **Switching themes repeatedly** (aurora → frost → meadow) must leave exactly one `theme-*` class on `<body>` (checked in Task 1 Step 7).
3. **Unknown or missing saved theme** (e.g. legacy `"cave"` or garbage) must render with the spica accent, not unstyled (checked in Task 1 Step 7).
4. **Hover-revealed controls** (`.log-actions` floating at `top: -0.95rem`, `.edit-comment-button`, `.columnActions`) must stay visible and clickable, not clipped by rows (checked in Task 4 Step 3).
5. **Wide (800px) layout and long log titles / `no-tags` logs** must not break the row grid and must keep the red no-tags warning visible (checked in Task 4 Step 3).

---

### Task 0: Branch and "before" screenshots

**Files:** none

- [ ] **Step 1: Create a feature branch**

```bash
git checkout -b feature/popup-design-refresh
```

- [ ] **Step 2: Capture "before" screenshots**

Reload the unpacked extension, open the popup, and screenshot each tab (Tracker, Ratio, Balance, Recent, Activities, Projects, PRs) with the current default theme. In popup DevTools: `Ctrl+Shift+P` → "Capture full size screenshot". Save to the scratchpad (not the repo), e.g. `before-tracker.png`.

---

### Task 1: Tokens, themes, base, load order, theme-switch fix

**Files:**
- Modify: `themes.css` (insert token block after line 11; replace popup theme blocks lines 13–76)
- Modify: `popup.html:43-92` (move `popup.css` link), `popup.html:97-100` (body inline style)
- Modify: `popup.css:23-42` (body + `body::before`)
- Modify: `popup.js:71` (`applyPopupTheme`)

**Interfaces:**
- Produces CSS custom properties used by all later tasks: `--surface-0/1/2`, `--border`, `--text-1/2/3`, `--accent`, `--accent-soft`, `--accent-strong`, `--accent-contrast`, `--danger`, `--success`, `--r-sm`, `--r-md`, `--r-pill`, `--shadow-1`, `--shadow-2`, `--sp-1`…`--sp-5`, `--fs-xs/sm/md/lg/xl`, `--ease`, `--font`.

- [ ] **Step 1: Add the token block to `themes.css`**

Insert directly after the existing `:root { … }` block (after line 11):

```css
/* Design tokens (popup refresh) — new names only, safe for the options page */
:root {
    --surface-0: #f6f7f9;
    --surface-1: #ffffff;
    --surface-2: #f1f3f5;
    --border: #e4e7ec;

    --text-1: #1d2330;
    --text-2: #5b6475;
    --text-3: #8a93a3;

    --accent: #2589BF;
    --accent-contrast: #ffffff;
    --danger: #d64545;
    --success: #2f9e62;

    --r-sm: 6px;
    --r-md: 10px;
    --r-pill: 999px;

    --shadow-1: 0 1px 2px rgb(16 24 40 / .06);
    --shadow-2: 0 4px 12px rgb(16 24 40 / .10);

    --sp-1: 4px;
    --sp-2: 8px;
    --sp-3: 12px;
    --sp-4: 16px;
    --sp-5: 24px;

    --fs-xs: 11px;
    --fs-sm: 12px;
    --fs-md: 13px;
    --fs-lg: 15px;
    --fs-xl: 22px;

    --ease: 150ms ease;
    --font: 'Inter', 'Inter script=latin rev=2', 'Segoe UI', system-ui, sans-serif;
}
```

- [ ] **Step 2: Replace the popup theme blocks in `themes.css`**

Replace everything from `/* Popup Themes */` through the end of the `body.theme-aurora { … }` block (stop before `/* Options Page Themes */`) with:

```css
/* Popup Themes — each theme only sets its accent (+ optional faint surface tint) */
body.theme-spica   { --accent: #2589BF; }
body.theme-frost   { --accent: #5b8db8; }
body.theme-forrest { --accent: #2f6a4c; --surface-0: #f4f7f5; }
body.theme-bloom   { --accent: #c34f86; --surface-0: #faf6f8; }
body.theme-desert  { --accent: #8b735d; --surface-0: #f8f6f3; }
body.theme-meadow  { --accent: #6b8e23; --surface-0: #f6f8f2; }
body.theme-aurora  { --accent: #6e7fd6; --surface-0: #f5f6fb; }
body.theme-cave    { --accent: #4a5568; }

/* Derived tokens + legacy aliases. Must be declared on body (not :root) so
   color-mix() resolves against the active theme's --accent. */
body[class*="theme-"] {
    --accent-soft: color-mix(in srgb, var(--accent) 12%, transparent);
    --accent-strong: color-mix(in srgb, var(--accent) 85%, #000);

    --spica-ink: var(--text-1);
    --theme-primary: var(--accent);
    --theme-secondary: var(--accent);
    --theme-accent: var(--accent);
    --popup-bg: var(--surface-0);
    --panel-bg: var(--surface-1);
    --panel-border: var(--border);
}
```

- [ ] **Step 3: Move `popup.css` after `sds.css` and remove the body inline font in `popup.html`**

Cut this block (currently between the `themes.css` and `bulma.css` links):

```html
    <link
        rel="stylesheet"
        type="text/css"
        href="popup.css"
        media="screen"
    />
```

and paste it immediately after the `solid.min.css` link (before the commented `light.min.css` line), so it is the last stylesheet.

Then change the `<body>` opening tag from:

```html
<body
    class="narrow d-flex flex-row theme-spica"
    style="font-family: 'Inter script=latin rev=2', 'Nunito Sans', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;"
>
```

to:

```html
<body class="narrow d-flex flex-row theme-spica">
```

- [ ] **Step 4: Replace the body rules in `popup.css`**

Replace lines 23–42 (`body { … }` and `body::before { … }`) with:

```css
body {
    background: var(--surface-0);
    position: relative;
    overflow: hidden;
    color: var(--text-1);
    font-family: var(--font);
    font-size: var(--fs-md);
    -webkit-font-smoothing: antialiased;
}

#mhTotal,
#axoTotal,
#ahAttendance,
.log-time,
.statistics-sm div:first-child,
.statistics-xs div:first-child {
    font-variant-numeric: tabular-nums;
}
```

- [ ] **Step 5: Fix theme class removal in `popup.js`**

In `applyPopupTheme` replace:

```js
        $('body').removeClass('theme-spica theme-desert theme-frost theme-forrest theme-bloom');
```

with:

```js
        $('body').removeClass(supportedThemes.map(theme => `theme-${theme}`).join(' '));
```

- [ ] **Step 6: Verify base**

Reload extension, open popup. Expected: flat light-grey background (no blue radial glow), text in Inter/Segoe UI. In DevTools Elements → `<body>` → Computed, filter `--accent`: `#2589BF` (or the selected theme's value), `--accent-soft` resolves to a `color-mix(...)`. Open each tab once; note anything that changed unexpectedly due to load order (Review Focus #1) — fix by adjusting the relevant later task's rule, not with `!important`.

- [ ] **Step 7: Verify theme switching (Review Focus #2, #3)**

Options → pick Aurora → reopen popup → in popup console `document.body.className` contains exactly one `theme-*` (`theme-aurora`). Repeat with Frost, then Meadow.

Fallback check: in the popup console run `document.body.className = 'narrow d-flex flex-row theme-unknownx'`. The page must still render styled with the `:root` accent `#2589BF` (derived tokens apply because the class still matches `[class*="theme-"]`). Then run `document.body.className = 'narrow d-flex flex-row theme-cave'`: active nav tint turns slate. Close and reopen the popup afterwards.

- [ ] **Step 8: Commit**

```bash
git add themes.css popup.css popup.html popup.js
git commit -m "style(popup): add design tokens, flat theme accents, fix theme class switching"
```

---

### Task 2: Navigation rail

**Files:**
- Modify: `popup.css:753-836` (`#pills-tab` block and the two commented blocks after it)
- Modify: `popup.html` Ratio nav link (`id="pills-ratio-tab"`)

**Interfaces:**
- Consumes: tokens from Task 1.

- [ ] **Step 1: Add the Ratio icon in `popup.html`**

Change the Ratio link body from:

```html
                aria-selected="true"
            >Ratio</a>
```

to:

```html
                aria-selected="true"
            >
                <div class="nav-item-icon-container">
                    <i class="fa-solid fa-fw fa-scale-balanced"></i>
                </div>
                Ratio
            </a>
```

- [ ] **Step 2: Replace the nav styles in `popup.css`**

Replace lines 753–836 (the whole `#pills-tab { … }` block plus the two commented-out `#pills-tab a.nav-link…` blocks after it) with:

```css
#pills-tab {
    .nav-link {
        padding: var(--sp-1);
        margin-bottom: var(--sp-2);
        border-radius: 8px;

        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;

        font-size: var(--fs-xs);
        font-weight: 600;
        color: var(--text-2);
        transition: color var(--ease);

        .nav-item-icon-container {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 36px;
            height: 32px;
            border-radius: 8px;
            transition: background-color var(--ease);

            i {
                font-size: 16px;
            }
        }

        &:hover:not(.active) {
            color: var(--text-1);

            .nav-item-icon-container {
                background-color: var(--surface-2);
            }
        }
    }

    &.nav-pills .nav-link.active,
    &.nav-pills .show > .nav-link {
        background-color: transparent;
        color: var(--accent);

        .nav-item-icon-container {
            background-color: var(--accent-soft);

            i {
                color: var(--accent);

                &.fa-chess-king,
                &.fa-lightbulb,
                &.fa-flag,
                &.fa-clock {
                    font-weight: 900;
                }
            }
        }
    }
}
```

- [ ] **Step 3: Verify**

Reload, open popup. Expected: 7 nav items, all with icon over label (Ratio now has a scale icon). Active item: tinted accent square, accent icon + label, no gradient/drop shadow. Hover on inactive: grey square. Click through all tabs — tab switching still works. Switch to Bloom theme: active tint turns pink.

- [ ] **Step 4: Commit**

```bash
git add popup.css popup.html
git commit -m "style(popup): modern nav rail with accent-tinted active state"
```

---

### Task 3: Buttons, header bar, stats, cards, focus

**Files:**
- Modify: `popup.css` — `.panicButton*` (120–162), `.btn.roundButton*` (352–386), `.actionButton*` (393–441), `.btn.btn-toggle*` (443–460), `.tagX` (529–544), `.card*` (546–578), `.stats-card-deck*`, `.statistics-sm/-xs` (642–711), `.headerBar` (724–730), `.btn-clock-in` (737–738), `.btn-transparent*` (838–853), `.btn.kaboom-button*` (1153–1180)

**Interfaces:**
- Consumes: tokens from Task 1.

- [ ] **Step 1: Delete dead rules**

Delete these rule blocks entirely (no references in any `.html`/`.js`): `.panicButton`, `.panicButton:active`, `.panicButton.sizeS/M/L`, `.actionButton` and all its `:before/:after/:hover` variants, `.btn.btn-toggle`, `.btn.btn-toggle:hover`, `.tagX`, `.card.myHoursStats`, `.card.attendanceStats`, `.stats-card-deck`, `.stats-card-deck > .card`, the commented `.stats-card-deck > .statistics-sm…` block, `.stats-card-deck > .card .card-body`, `.btn-clock-in`. Confirm first:

```bash
grep -n -E "panicButton|actionButton|btn-toggle|tagX|myHoursStats|attendanceStats|stats-card-deck|btn-clock-in" *.html *.js
```

Expected: no output.

- [ ] **Step 2: Replace button rules**

Replace the `.btn.roundButton`, `.btn.roundButton.flat`, `.btn.roundButton:hover`, `.btn.roundButton.success:hover`, `.btn.roundButton.danger:hover` blocks with:

```css
.btn {
    border-radius: var(--r-sm);
    font-weight: 500;
    transition: background-color var(--ease), color var(--ease), border-color var(--ease);
}

.btn-light,
.btn-transparent {
    color: var(--text-2);
    background-color: transparent;
    border-color: transparent;
}

.btn-light:hover,
.btn-light:focus,
.btn-transparent:hover {
    color: var(--text-1);
    background-color: var(--surface-2);
    border-color: transparent;
}

.btn.roundButton {
    width: 28px;
    height: 28px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--r-sm);
    box-shadow: none;
}

.btn.roundButton:hover {
    background-color: var(--surface-2);
}

.btn.roundButton.success:hover {
    color: var(--success);
}

.btn.roundButton.danger:hover {
    color: var(--danger);
}

:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
}

.btn:focus {
    box-shadow: none;
}
```

Keep the existing `.btn.noFocus:focus` block as is. Then delete the old `.btn-transparent`, `.btn-transparent:hover`, `.btn-group button.btn-transparent:first-child` blocks (838–853) — now covered above.

- [ ] **Step 3: Replace kaboom button rules**

Replace `.btn.kaboom-button`, `.btn.kaboom-button i`, `.btn.kaboom-button:hover` with (background stays user-configured inline):

```css
.btn.kaboom-button {
    min-height: 2.5rem;
    min-width: 2.5rem;
    border-radius: var(--r-pill);
    border: 2px solid var(--surface-0);
    box-shadow: var(--shadow-1);
    display: flex;
    flex-direction: row;
    gap: var(--sp-2);
    align-items: center;
    margin-left: -0.85rem;
    transition: transform var(--ease), box-shadow var(--ease);
}

.btn.kaboom-button i {
    font-size: 0.8em;
}

.btn.kaboom-button:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-2);
    z-index: 1;
}
```

- [ ] **Step 4: Replace header, stats and card rules**

Replace `.headerBar` with:

```css
.headerBar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--sp-1);
    margin-top: var(--sp-2);
    margin-bottom: var(--sp-3);
}
```

Replace `.statistics-sm`, `.statistics-sm div:first-child`, `.statistics-sm div:nth-child(2)`, `.statistics-xs`, `.statistics-xs div:first-child`, `.statistics-xs div:nth-child(2)` with:

```css
.statistics-sm {
    margin-right: var(--sp-2);
    display: flex;
    flex-direction: row;
    align-items: baseline;
    gap: var(--sp-1);
    padding: var(--sp-1) var(--sp-3);
    background-color: var(--surface-1);
    border: 1px solid var(--border);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-1);
    cursor: default;
}

.statistics-sm div:first-child {
    font-size: var(--fs-lg);
    font-weight: 700;
    color: var(--text-1);
}

.statistics-sm div:nth-child(2) {
    font-size: var(--fs-xs);
    font-weight: 500;
    color: var(--text-3);
}

.statistics-xs {
    margin-right: var(--sp-2);
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: var(--sp-1);
    font-weight: 600;
    cursor: default;
}

.statistics-xs div:first-child {
    margin-right: var(--sp-1);
    width: 3rem;
}

.statistics-xs div:nth-child(2) {
    font-weight: 400;
    font-size: var(--fs-sm);
    color: var(--text-2);
}
```

Replace `.card > .card-body`, `.card.allHoursStats`, `.card.axoStats`, `#stats .card` (keep `#stats .card:hover`) with:

```css
.card {
    background-color: var(--surface-1);
    border: 1px solid var(--border);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-1);
}

.card > .card-body {
    padding: var(--sp-1) var(--sp-3);
}

.card.allHoursStats,
.card.axoStats {
    background-color: var(--accent);
    border-color: transparent;
    color: var(--accent-contrast);
}
```

Note: Projects tab creates `card border-0` (`popup.js:1646`); Bootstrap's `.border-0` uses `!important`, so those cards stay borderless — intended.

- [ ] **Step 5: Verify**

Reload. Tracker tab: date-nav buttons (`#today`, prev/next, home, reload, fill gaps) are ghost buttons — transparent, grey hover. Stats chips (ah / mh / Axo) are white rounded chips with bold number + small muted label. Kaboom buttons keep their configured colors, lift on hover instead of growing. Press `Tab` key in popup: an accent focus ring shows on the focused button; mouse clicks show no ring. Projects tab: accordion cards render white, borderless, rounded.

- [ ] **Step 6: Commit**

```bash
git add popup.css
git commit -m "style(popup): ghost buttons, stat chips, cards and focus rings; drop dead button styles"
```

---

### Task 4: Log rows, recent items, PRs, drag state

**Files:**
- Modify: `popup.css` — `div.logContainer*` (471–489), `.logContainer*` (904–1078), `.pull-request*` (1133–1140), `.drag-over` (1221–1232), `.draggable` (1212–1215)

**Interfaces:**
- Consumes: tokens from Task 1.
- Must keep: selectors `.logContainer`, `.logContainerGrid`, `.log-actions`, `.edit-comment-button`, `.columnActions`, `.drag-over` (exact, standalone), `.no-tags`, `.edit-mode`.

- [ ] **Step 1: Replace log container rules**

Replace `div.logContainer { … }` and `div.logContainer.active, div.logContainer:hover { … }` (471–489) with:

```css
div.logContainer {
    position: relative;
}
```

Replace `.logContainer`, `.logContainer.no-tags`, `.logContainer.edit-mode…` (904–933) with:

```css
.logContainer {
    padding: 10px var(--sp-3);
    margin: 0 var(--sp-2);
    border: 0;
    border-bottom: 1px solid var(--border);
    border-radius: 0;
    background-color: transparent;
    transition: background-color var(--ease);
}

.logContainer:hover,
.logContainer.active {
    background-color: var(--surface-1);
    border-radius: var(--r-sm);
}

.logContainer.no-tags {
    background-color: color-mix(in srgb, var(--danger) 7%, transparent);
}

.logContainer.edit-mode,
.logContainer:hover.edit-mode {
    background-color: var(--surface-1);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-2);
}
```

- [ ] **Step 2: Replace grid cell rules**

Replace the blocks for `.log-color-bar`, `.tags`, `.log-activity`, `.tags.no-tags`, `.log-title`, `.log-sub-title`, `.log-comment`, `.log-time`, `.log-actions` (incl. nested), `.log-effort` with (keep `.logContainer .logContainerGrid { … }` grid definition, `.log-tags`, `.logContainer:hover .log-actions`, `.edit-comment-button` rules unchanged):

```css
.logContainer .logContainerGrid .log-color-bar {
    grid-area: log-color-bar;
    width: 3px;
    height: 100%;
    border-radius: 2px;
}

.logContainer .logContainerGrid .tags {
    color: var(--text-3);
    font-size: var(--fs-xs);
    font-weight: 500;
}

.logContainer .logContainerGrid .log-activity {
    display: inline-block;
    padding: 0 var(--sp-2);
    border-radius: var(--r-pill);
    background-color: var(--surface-2);
    color: var(--text-2);
    font-size: var(--fs-xs);
    font-weight: 500;
    line-height: 18px;
}

.logContainer .logContainerGrid .tags.no-tags {
    color: var(--danger);
}

.logContainer .logContainerGrid .log-title {
    grid-area: log-title;
    font-weight: 600;
    font-size: var(--fs-lg);
    color: var(--text-1);
}

.logContainer .logContainerGrid .log-sub-title {
    grid-area: log-sub-title;
    font-size: var(--fs-sm);
    overflow: hidden;
    font-weight: 500;
    color: var(--text-2);
}

.logContainer .logContainerGrid .log-comment {
    grid-area: log-comment;
    font-size: var(--fs-md);
    font-weight: 400;
    color: var(--text-2);
    margin-top: var(--sp-1);
}

.logContainer .logContainerGrid .log-time {
    grid-area: log-time;
    text-align: end;
    margin-right: var(--sp-4);
    font-weight: 600;
    font-size: var(--fs-lg);
    display: flex;
    flex-direction: column;
}

.logContainer .log-actions {
    display: none;
    position: absolute;
    right: 5px;
    top: -0.95rem;
    z-index: 2;
    background-color: var(--surface-1);
    padding: 2px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border);
    box-shadow: var(--shadow-1);

    .action-button {
        color: var(--text-2);
        line-height: 1.3rem;
        border-radius: var(--r-pill);
        transition: color var(--ease), background-color var(--ease);

        &:hover {
            color: var(--text-1);
            background-color: var(--surface-2);
        }
    }
}

.logContainer .logContainerGrid .log-effort {
    grid-area: log-effort;
    display: flex;
    gap: var(--sp-1);
    justify-content: end;
    margin-right: var(--sp-3);
    color: var(--text-3);
    font-size: var(--fs-sm);
}
```

Also replace `.effort-info { color: #5b6369; }` with `.effort-info { color: var(--text-3); }`, and delete the commented-out block after `.edit-comment-button` (1072–1078).

- [ ] **Step 3: Replace PR, draggable and drag-over rules**

```css
.pull-request {
    border-radius: var(--r-sm);
    padding: var(--sp-2) var(--sp-3);
    transition: background-color var(--ease);
}

.pull-request:hover {
    background-color: var(--surface-1);
}

.draggable {
    border-radius: var(--r-pill) !important;
}

.drag-over {
    border-style: dashed;
    background-color: var(--surface-2);
    border-width: 1px;
}
```

(`.draggable` keeps its pre-existing `!important` — it overrides Bootstrap `.rounded`; not a new one.)

- [ ] **Step 4: Verify (Review Focus #4, #5)**

Reload. Tracker tab with logs for today (use prev-day button if today is empty):
- Rows are separated by hairlines, hover gives a white rounded background.
- Color bar is a thin 3px rounded strip.
- Activity label is a grey pill; time is right-aligned, tabular.
- Hover a row: the floating action pill appears above the row's top-right, fully visible (including the first row) and clickable; edit-comment button appears.
- A log with no tags: faint red row tint and red tag text.
- Drag a kaboom/recent item onto a log: dashed drag-over state shows, colored by the dragged item.
- Click edit comment: edit-mode row is a raised white card.
- Run `document.body.classList.replace('narrow','wide')`: rows still lay out on the grid; a long title wraps, not overflowing.
- PRs tab: rows have rounded white hover.

- [ ] **Step 5: Commit**

```bash
git add popup.css
git commit -m "style(popup): hairline log rows, pill labels and floating actions"
```

---

### Task 5: Calendar, timeline accent, scrollbar, toastr

**Files:**
- Modify: `popup.css` — `.customScroller*` (175–188), `.timeline-tick-now*` (232–250), `.calendar-day*` (870–897); append toastr rules at the end of the file

**Interfaces:**
- Consumes: tokens from Task 1.

- [ ] **Step 1: Scrollbar**

Replace the three `.customScroller::-webkit-scrollbar*` blocks with:

```css
.customScroller::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}

.customScroller::-webkit-scrollbar-track {
    background: transparent;
}

.customScroller::-webkit-scrollbar-thumb {
    background-color: var(--border);
    border-radius: var(--r-pill);
}

.customScroller::-webkit-scrollbar-thumb:hover {
    background-color: var(--text-3);
}
```

- [ ] **Step 2: Timeline "now" marker**

In `.timeline-tick-now` and `.timeline-tick-now::after`, change `background-color: #3b8fc2;` to `background-color: var(--accent);`. Delete the commented-out blocks at 252–254.

- [ ] **Step 3: Calendar**

Replace `.calendar-day`, `.calendar-day-blank`, `.calendar-day-highlight`, `.calendar-day-name` with:

```css
.calendar-day {
    background-color: var(--surface-2);
    border-radius: 3px;
}

.calendar-day-highlight {
    outline: 1.5px solid var(--accent);
    background-color: var(--accent-soft);
    transform: scale(1.3);
}

.calendar-day-name {
    font-size: var(--fs-xs);
    color: var(--text-3);
}
```

(Keep `.calendar-day-lowlight` and `.calendar-month-container`. JS may set inline `background-color` on days — inline still wins, which is intended.)

- [ ] **Step 4: Toastr as cards**

Append to the end of `popup.css`:

```css
/* toastr — card style with semantic left bar */
#toast-container > div {
    background-color: var(--surface-1);
    background-image: none !important; /* toastr.min.css sets icons with !important; white icons are invisible on white */
    color: var(--text-1);
    border: 1px solid var(--border);
    border-left-width: 4px;
    border-radius: var(--r-md);
    box-shadow: var(--shadow-2);
    padding: var(--sp-3) var(--sp-4);
    font-size: var(--fs-md);
    opacity: 1;
}

#toast-container > div:hover {
    box-shadow: var(--shadow-2);
}

#toast-container > .toast-success { border-left-color: var(--success); }
#toast-container > .toast-error   { border-left-color: var(--danger); }
#toast-container > .toast-info    { border-left-color: var(--accent); }
#toast-container > .toast-warning { border-left-color: #d9a21b; }

#toast-container .toast-close-button {
    color: var(--text-3);
    text-shadow: none;
}
```

- [ ] **Step 5: Verify**

Reload. Scroll a long list (Recent): thin rounded grey thumb, no inset shadow. Tracker timeline: "now" line in accent color. Calendar (Ratio/Balance tab where `.calendar-day` renders): soft grey rounded cells, highlighted day has accent outline. Trigger a toast — in popup console: `toastr.success('Saved'); toastr.error('Failed'); toastr.info('Info')` — white cards with green/red/accent left bars, readable text, grey close ×.

- [ ] **Step 6: Commit**

```bash
git add popup.css
git commit -m "style(popup): tokenized scrollbar, calendar, timeline marker and toasts"
```

---

### Task 6: Chart colors from theme tokens

**Files:**
- Modify: `utils.js` (append helper)
- Modify: `projects-view.js:76-78`, `recent-items-view.js:293-295`, `ratio-view.js:62,73`

**Interfaces:**
- Produces: `themeColor(token: string, alpha?: number): string` — returns the hex value of a CSS custom property on `<body>` (fallback `#2589BF`), or `rgba(r, g, b, alpha)` when `alpha` is given. Requires 6-digit hex token values.

- [ ] **Step 1: Add the helper to `utils.js`**

Append:

```js
function themeColor(token, alpha) {
    const hex = getComputedStyle(document.body).getPropertyValue(token).trim() || '#2589BF';
    if (alpha === undefined) {
        return hex;
    }
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
```

- [ ] **Step 2: Verify the helper**

Reload, open popup console:

```js
themeColor('--accent')        // "#2589BF" (spica) — or the active theme's accent
themeColor('--accent', 0.2)   // "rgba(37, 137, 191, 0.2)" for spica
themeColor('--does-not-exist', 1) // "rgba(37, 137, 191, 1)"
```

- [ ] **Step 3: Use it in the charts**

`projects-view.js` and `recent-items-view.js` — replace:

```js
backgroundColor: 'rgba(102, 153, 204, 0.2)',
borderColor: 'rgba(102, 153, 204, 1)',
pointBackgroundColor: 'rgba(102, 153, 204, 1)',
```

(in `recent-items-view.js` the literals use double quotes) with:

```js
backgroundColor: themeColor('--accent', 0.2),
borderColor: themeColor('--accent', 1),
pointBackgroundColor: themeColor('--accent', 1),
```

`ratio-view.js` lines 62 and 73 — replace `borderColor: '#3c5081',` with `borderColor: themeColor('--text-3'),`.

Leave `balance-view.js` colors and grid-line colors unchanged (semantic/neutral).

- [ ] **Step 4: Verify**

Reload. Projects and Activities charts render in the active theme's accent; Ratio threshold lines are muted grey. Switch to Meadow → reopen popup → charts are green. No console errors.

- [ ] **Step 5: Commit**

```bash
git add utils.js projects-view.js recent-items-view.js ratio-view.js
git commit -m "style(popup): derive chart colors from theme accent"
```

---

### Task 7: Cleanup and full verification

**Files:**
- Modify: `popup.css` (dead comments in touched sections)

- [ ] **Step 1: Remove dead commented-out CSS in touched sections**

Delete commented-out declarations/blocks inside: `html` (lines 2–13), `.main-container`, `.wide`, `.timelineItem` (196–205, 215–218), `.timeline-log`/`.no-tags`/`.timeline-segment*` comments, `#logsContainer`, `.columnInfo` area (`#home .statistics`), `.kaboom-group` and the trailing commented kaboom blocks. Do not change any live declaration.

- [ ] **Step 2: Check `!important` count did not grow**

```bash
grep -c '!important' popup.css
```

Expected: ≤ 13 (baseline). New ones allowed only: toastr `background-image`. Report the final count.

- [ ] **Step 3: Full manual pass**

For each theme in {spica (default), frost, bloom}, open the popup and go through all 7 tabs in narrow; repeat spica in wide. Checklist: no unstyled/clashing Bulma or sds elements (Review Focus #1); nav switching; hover actions; drag & drop; edit comment; toasts; charts render; login container (if logged out) readable. Capture "after" screenshots matching Task 0 names and compare side by side.

- [ ] **Step 4: Commit**

```bash
git add popup.css
git commit -m "chore(popup): remove dead commented CSS after refresh"
```
