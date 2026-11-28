# DESIGN.md

How My Listening Record looks, moves and speaks. Read this before changing UI, charts, posters or any text a visitor reads. Every value here comes from the code; when the code changes, update this file in the same PR. If this file and the code disagree, the code wins and this file is the bug.

## Principles

- **A record, not a dashboard.** The page is a dark record sleeve: sections are tracks (`A1`, `B2`) grouped into sides (`Side A`…`Side D`), the hero is a spinning platter, the summary is liner notes. New views take a track number and a place on a side (`Chapter` and `Side` in `src/components/ui.tsx`, used in `src/components/Dashboard.tsx`).
- **Your data, said once and plainly.** Each chart opens with a one-line lede of what it shows and, where marks need explaining, a `ReadingGuide` (takeaway plus key) before the visitor has to work it out.
- **Hands-on, user-paced.** The Long Play reuses the live charts with a tip per stop and an explicit Next; no auto-advancing slideshows or passive replicas (`src/components/Tour.tsx`).
- **Phones are first-class.** On a touch screen held upright the page becomes a deck of cards, one chapter per screen, nothing scrolls (see Phone deck below).
- **Nothing leaves the page.** No external fonts, images or requests; cover art is generated from names (`src/viz/cover.ts`). This is a hard rule in `AGENTS.md`, and it shapes design: never design around a fetched image.

## Color

Tokens live on `:root` in `src/index.css` (lines 7–36). Use them, never new literals. The page is dark only (`color-scheme: dark`).

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0b0a0f` | Page background, text on light fills |
| `--bg-raise` | `#111017` | Dialogs (`.modal`) |
| `--surface` | `#15131b` | Tooltips, cards |
| `--surface-2` | `#1c1a24` | A second, raised surface |
| `--line` | `rgba(244, 241, 234, 0.09)` | Quiet borders (segmented track) |
| `--line-strong` | `rgba(244, 241, 234, 0.2)` | Borders on chips, ghost buttons, dialogs |
| `--text` | `#f4f1ea` | Body text (warm paper) |
| `--muted` | `#afaaa3` | Ledes, secondary text, idle controls |
| `--faint` | `#807a83` | Hints, track numbers |
| `--accent` | `#ff277c` | Primary button, side labels, link underline, selection |
| `--accent-ink` | `#0b0a0f` | Text on `--accent` |
| `--cyan` / `--violet` | `#0ca2bc` / `#a053fd` | Decorative gradients only, alongside `--accent` |
| `--lime` | `#d4ff3a` | Focus ring (`:focus-visible`, 2px, offset 3px) and chart highlights |

Chart colors come only from `src/lib/palette.ts`:

- `SERIES`: ten colors for the top artists, validated against `#0b0a0f` for colorblind separation (worst adjacent CVD ΔE 11.9, all ≥ 3:1 contrast). **Don't reorder or add to it**; the order is what keeps neighbours distinguishable.
- `assignColors` keeps an artist's all-time slot when the year changes, so a filter never repaints a survivor. `colorFor` falls back to `OTHER` (`#4a4652`) outside the top ten.
- `HEAT`: a single-hue ramp, dim to bright, for magnitude (Every Day). Pick steps with `heatStep` and `quantileThresholds`.
- `SCROBBLE_RED` and `SPOTIFY_GREEN` are poster theme colors and stay out of `SERIES`.

## Type

Three faces, all bundled through `@fontsource` (`src/styles.css`), never a CDN:

| Token | Face | Use |
|---|---|---|
| `--display` | Bricolage Grotesque Variable | Everything: headings, body, buttons |
| `--serif` | Same as `--display` | Kept as a name; the old serif accent read as stock "editorial", so it now speaks in the display face (`src/index.css:25`) |
| `--mono` | JetBrains Mono Variable | Data and `code` |

Instrument Serif is used only on the generated album covers, as a record sleeve would (`src/viz/cover.ts`, note in `src/viz/record.ts:23`).

- Base: `line-height: 1.5`; headings `line-height: 1.05`.
- Big type is heavy and tight: chapter titles and track numbers `clamp(2.1rem, 5.4vw, 3.8rem)`, weight 800, `letter-spacing: -0.04em`; the hero number `clamp(5.5rem, 21vw, 15.5rem)`, `-0.065em`.
- Sizes scale with `clamp()` rather than breakpoints where they can. Body copy sits around `0.8rem`–`1.05rem`; ledes `1.02rem`, max `64ch`.
- `em` is bold, not italic (`src/index.css:72`).
- On phones (`max-width: 640px`) SVG chart labels start bigger because the SVG scales down (`src/index.css`, "Phones: keep text at a readable size").

## Space and shape

- There's no spacing token; the code uses a loose 2/4/6/8/10/12/14/16px rhythm for gaps and padding, and `clamp()` for page-level space. Match neighbours rather than inventing a step.
- Page gutter: `max(clamp(16px, 4vw, 48px), env(safe-area-inset-*))`; content max width `1140px` (`.dash__main`). Always respect safe-area insets at the edges.
- Chapters: `56px` top padding (`40px` on phones), `32px` under the header; sides `110px` above (`72px` on phones).
- Radius: `--radius` (`20px`) for panels, dialogs and empty states; `999px` for every pill (buttons, chips, segmented); `14px` for tooltips; small marks 2–10px.
- Shadows only for things that float: tooltips `0 18px 40px rgba(0,0,0,0.5)`, dialogs `0 30px 80px -20px rgba(0,0,0,0.7)`, the primary button's accent glow on hover.

## Components

Shared building blocks; reuse them before making new ones.

- **`Chapter`** (`src/components/ui.tsx`): a section styled as a track. Props: `num`, `title`, `lede` (desktop), `hint` (the phone card's stand-in for the lede: what to do, in a few words), `actions`, and `table`, which adds a "Show table" / "Show visual" toggle. Charts with a `*Table` sibling pass it here.
- **`Side`**: the divider between groups of chapters (`Side A` in `--accent`, a fading rule, a muted title).
- **`Segmented`**: one-of-many toggle, `role="group"` with `aria-pressed` buttons. Selected = `--text` fill with `--bg` ink. `scrollable` adds mouse drag for long lists (the year picker).
- **Buttons** (`src/index.css`, "Buttons"): `.button` is the accent pill (weight 700, lifts 2px on hover); `.button--ghost` is transparent with `--line-strong`; `--big` and `--small` sizes. `.chip-button` is the quiet pill for toggles (`aria-pressed='true'` turns it `--text`). `.round-button` is the 54px light circle (play controls).
- **`Modal`** (`src/components/Panels.tsx`): every dialog. Native `<dialog>` with focus trap; keys stay inside except ⌘K/Ctrl K (`isLaunchKey`); Escape and backdrop clicks ask the owner what closing means. Heading gets `data-autofocus`. Width `min(560px, 100vw - 32px)`.
- **`FloatTip`**: pointer-following tooltip portalled to `body`; dismisses on scroll and hides when its chapter goes offstage.
- **`ReadingGuide`**: a one-line takeaway from the visitor's data, then a key with a 28×16 glyph per mark.
- **Empty state**: `.empty`, dashed `--line-strong` border, muted centered text.
- **`FilterBar`** (`src/components/FilterBar.tsx`): the row under the top bar that narrows every chart at once: an app picker, a month picker for the picked year, and an "Only {artist} ×" chip that clears the artist filter. Each control shows only when it has something to offer, and the bar renders nothing when none does. Pickers are native `<select>`s styled like the top bar's (`.topbar__select`, 34px high); an app that would leave the page empty is disabled, never hidden. The top bar and filter bar share one sticky wrapper (`.dash__bars`, `z-index: 40`); on the phone deck the wrapper stops sticking and the filter bar scrolls sideways on its own row (`.dash.is-cards .filterbar`).
- **Row actions in The Charts** (`src/components/TopCharts.tsx`): "Only" and "Hide" are small `.chart-hide` pills (`--faint` ink, `--line` border, `0.75rem`) that wait until the row is hovered when there's a mouse. "Only" narrows the whole page to that artist; both disappear while an artist is shown alone, since the filter bar's chip clears it.
- **`AppTable`** (`src/components/AppTable.tsx`): Liner Notes' table, listening per year (or per month for a single year) with a column per app when there is more than one (marked "(est.)" where durations are estimated) and a total. It follows every filter, uses a screen-reader `<caption>`, and writes `–` for an empty cell.

## Motion

- Short and functional: control transitions are `0.2s`; the dialog enters in `0.18s cubic-bezier(0.2, 0.8, 0.2, 1)` from 8px up. The hero rings turn once every `80s`. Counters ease out over `1600ms` (`useCountUp`, `src/lib/hooks.ts`).
- **Respect reduced motion everywhere.** CSS: the `prefers-reduced-motion: reduce` block in `src/index.css` cuts all animation and transition to near zero and turns off smooth scroll. JS: check `prefersReducedMotion()` (`src/lib/hooks.ts`) before any animation you drive yourself; `useCountUp` jumps straight to the value.

## Phone deck

On `(pointer: coarse) and (max-width: 699px) and (orientation: portrait)` (`CARDS` in `src/components/Dashboard.tsx`) the dashboard is a deck of cards. Full rules are in `AGENTS.md` ("The phone deck"); the design ones:

- Each card fits at 360×600 and up with no overflow. Charts read `InCards` (`src/lib/stage.ts`) and size with `useSize`, `cqw`/`cqh` or flex, never by growing down the page.
- Anything draggable carries `data-drag` and `touch-action: none`; a drag that grabs at once uses `useFingerDrag` (`src/lib/pointer.ts`).
- Sheets over a card register `useCloseOnBack` (`src/lib/back.ts`).
- Card-only styles are scoped under `.dash.is-cards`; desktop keeps the long page.
- Keyboard hints are hidden on coarse pointers ("Keyboard shortcuts mean nothing to a finger").

## Voice and content

- **Second person, plain, short.** Talk to the visitor about their listening: "Every day you listened, pressed into vinyl." "Tap a day to see everything you played." Sentence case for copy; title case only for chapter names ("Around the Clock").
- **Use the record metaphor lightly and consistently**: groove, sleeve, side, track, liner notes. Explain the encoding in words a listener knows ("Each groove represents a day").
- **Say what to do, not how the UI works.** Phone hints are a few words of action ("Drag the needle, pinch to zoom."). Match the input: "Drop" with a mouse, "Add"/"Tap" on touch (`COARSE` in `src/components/DropZone.tsx`).
- **Be honest about limits.** Say when the export doesn't record something (Last.fm skips, older Apple shuffle) instead of showing a misleading number, and say up front when files couldn't be read (`MissingHistoryPanel`).
- **Privacy claims must stay true**: the landing page promises nothing is uploaded or stored. Never write copy that implies otherwise.
- Service differences and export instructions go in the guides (`src/components/Guide.tsx`), not the README.

### Posters

Posters and the race video (`src/components/PosterStudio.tsx`, `src/viz/posterShared.ts`) are designed for a phone first (an Instagram story is about 390pt wide):

- Large text, roughly 3% of the poster width or more, with few words.
- Explain the encoding on the poster itself (ring = day, angle = time of day).
- Avoid generic "AI design" moves: letterspaced mono caps labels, soft glows, film grain, gimmick stickers, `·`-separated stat strings.

## Accessibility

- Focus is always visible: `--lime` outline (`src/index.css:82`).
- Charts that can't be read without sight get a `*Table` sibling through `Chapter`'s `table` prop.
- Toggles use `aria-pressed`; decorative marks are `aria-hidden`; offstage chapters are `aria-hidden`.
