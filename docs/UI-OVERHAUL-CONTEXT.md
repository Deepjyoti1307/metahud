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

- `Shell.tsx` owns sidebar state: desktop = collapse toggle (64px ↔ 256px,
  hamburger), mobile = fixed drawer with backdrop (same hamburger).
- `TopBar.tsx`: hamburger button + page title on the left; store link
  (merchant roles only) + email on the right. Nothing else.
- `Sidebar.tsx`: brand mark + "Aroma" (hidden when collapsed), merchant store
  selector (expanded, merchant role only), permission-filtered nav with icons,
  user email + logout footer. No badges, no labels, no glow effects.

## Sequence

1. ✅ Shell (hamburger sidebar + clean topbar)
2. Landing page (hero refinement + sticky-card section already wired)
3. Auth (demo role pills)
4. Merchant dashboard + catalog tables
5. Theme editor, imports, billing
6. Platform + sales dashboards
7. Storefront

Do not break: route paths, `api-client.ts`, `auth-context.tsx`, `nav.ts`
permission filtering.
