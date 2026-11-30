# Aroma Frontend — Design Overhaul Context

Working context for the visual overhaul. Backend is done and untouched; this
file is the reference for all frontend design work.

## Design direction (agreed)

Hybrid of two design systems from `VoltAgent/awesome-design-md`:

- **Mercury** — glassmorphic translucency: secondary buttons/pills are
  translucent (20% fill + 1px border at ~35% opacity), calm light-weight type,
  single saturated indigo/violet action color.
- **Linear** — structure: 4-step dark surface ladder, hairline borders,
  negative letter-spacing on display type, 4px base spacing unit, 12px card
  radius, no drop shadows on dark (depth via surface lift).

Target palette (obsidian dark luxury):

| Token | Value | Role |
| --- | --- | --- |
| canvas | `#09090b` | page background |
| surface-1 | `#121214` | cards, panels |
| surface-2 | `#18181b` | elevated/hover |
| hairline | `rgba(255,255,255,0.08)` | all 1px borders |
| accent | violet `#8b5cf6` / bright `#c4b5fd` | single CTA, focus, active state |
| text | `#f4f4f5` / muted `#a1a1aa` / faint `#71717a` | hierarchy |

Rules:

- One accent color. Glassmorphism = translucency + blur on nav/overlays only,
  not on every card.
- No fake data in chrome: no decorative "latency badges", no non-functional
  search pills, no all-caps section labels (NAVIGATION, STORE ENGINE, etc.).
- `LiquidMetalButton` reserved for hero-level CTAs (landing, auth). App-shell
  CTAs use the regular `Button`.
- Empty states and skeletons required on every data page.

## Live-data rule (enforced)

No dashboard may render hardcoded numbers. Verified state:

- Sales hub (`/sales`) and Platform hub (`/platform`) — fully API-driven
  (`/api/sales/*`, `/api/platform/*`).
- Merchant hub (`/app`) — the four metric cards now pull live data, keyed to
  the active store:
  - Catalog inventory → `GET /api/catalog/products?pageSize=1` (`total`)
  - Collections → `GET /api/catalog/categories` (`.length`)
  - Theme boundary → `GET /api/theme/draft` (`published` vs `draft`,
    `gridColumns`/`density`)
  - Storage plan → `GET /api/billing/subscription` (`planName`, `status`,
    `billingInterval`)
  - Each card shows a `MetricSkeleton` pulse while loading.
- Any new dashboard page MUST follow the same pattern: fetch on mount,
  skeleton while loading, empty state on zero rows — never static mock values.

## Sequence (progress)

1. ✅ Shell: persistent **left** glass panel, open by default; TopBar
   hamburger (left of the title) collapses it; mobile drawer from the left.
   No all-caps labels, no fake latency badges, no non-functional search.
2. ✅ Merchant hub live metrics (above).
3. Landing page refinement (sticky-card section wired; Antigravity also added
   its own `StickySectionCards` — keep one, drop the other)
4. Auth demo role pills
5. Catalog tables, theme editor, imports, billing polish
6. Platform + sales dashboard polish
7. Storefront

## What is installed

- shadcn base: `button, avatar, dropdown-menu, sidebar, sheet, tooltip,
  separator, input, skeleton` in `frontend/src/components/ui/`.
- Capitalio dashboard template:
  `frontend/src/components/dashboards/capitalio-dashboard/` (registry:
  `https://registry.watermelon.sh/r/capitalio-dashboard.json`). Recharts +
  `@base-ui/react` installed. Use its layout/data as reference; wire the real
  dashboard from `/api` data, never the demo dataset, in production views.
- Sticky scroll section: `frontend/src/components/ui/sticky-card-002.tsx`
  (GSAP ScrollTrigger + Lenis). **Only scroll animation used on the landing
  page.**
- Existing: `wave-grid-background`, `spotlight-navbar`, `animated-footer`,
  `liquid-metal`.

## App shell conventions (post-overhaul)

`frontend/src/components/shell/`:

- **Navigation lives in a persistent left-hand glass panel**
  (`Sidebar.tsx`, 288px), **open by default** on desktop. The TopBar hamburger
  (left side, next to the page title) collapses it to zero width; clicking it
  again reopens it.
  Panel surface is translucent (`bg-[#0e0e14]/60 backdrop-blur-2xl`, inset
  edge highlight) over ambient purple glows placed by `Shell.tsx`.
- **Mobile (<md)**: the same panel becomes an off-canvas drawer sliding in
  from the left, with a blurred backdrop; closes on backdrop click or after
  a nav link is tapped.
- `TopBar.tsx`: hamburger (left) + page title, user email on the right.
  Nothing else.
- `Sidebar.tsx` content (unchanged set): header (Aroma + workspace key +
  close), store switcher (merchant roles with >1 store only),
  permission-filtered nav with icons, user + logout footer. No badges, no
  all-caps labels, no glow effects on items.
- `Shell.tsx` owns the open/closed state (default open).

Do not break: route paths, `api-client.ts`, `auth-context.tsx`, `nav.ts`
permission filtering.
