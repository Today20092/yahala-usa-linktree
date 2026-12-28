# Design system

Reference for colors, layout primitives and themes. Read it before adding color, a surface, or page layout. [UI consistency](ui-consistency.md) covers shared components and typography; [accessibility testing](accessibility-testing.md) covers rendered checks.

## Tokens

[tokens.css](../tokens.css) owns the palette. `:root` declares the light values and `.dark` replaces theme-dependent values on the same element. `@theme inline` exposes the semantic color utilities. Read the two blocks for exact values. This table names the roles so a palette change needs only one edit.

| Surface or role            | Paired foreground or treatment                    | Use                                                       |
| -------------------------- | ------------------------------------------------- | --------------------------------------------------------- |
| `--background`             | `--foreground`                                    | Page paper and primary text                               |
| `--card`                   | `--card-foreground`                               | Cards and panels                                          |
| `--popover`                | `--popover-foreground`                            | Menus and dialogs                                         |
| `--primary`                | `--primary-foreground`                            | Brand actions                                             |
| `--secondary`              | `--secondary-foreground`                          | Secondary buttons and chips                               |
| `--muted`                  | `--muted-foreground`                              | Quiet surfaces and supporting text                        |
| `--accent`                 | `--accent-foreground`                             | Hover and selected states                                 |
| `--destructive`            | `--destructive-foreground`                        | Destructive actions and error messages on tinted surfaces |
| `--success`                | `--success-foreground`                            | Successful submissions                                    |
| `--warning`                | `--warning-foreground`                            | Cautions                                                  |
| `--info`                   | `--info-foreground`                               | Informational notices                                     |
| `--border`                 | Decorative                                        | Dividers and card edges                                   |
| `--input`                  | At least 3:1 on page and card                     | Form control boundaries                                   |
| `--ring`                   | At least 3:1 on page and card                     | Focus indicators                                          |
| `--color-shadow`           | `--elevation-2`, `--elevation-3`, `--elevation-4` | Layered shadows                                           |
| `--color-scrim`            | `--scrim-foreground`                              | Overlays and text on photographs                          |
| `--logo-plate`             | Transparent in light, light paper in dark         | Partner marks                                             |
| `--avatar-edge-blend`      | Darken in light, lighten in dark                  | Avatar border blend mode                                  |
| `--map-attribution-filter` | Invert in dark                                    | MapLibre attribution artwork                              |
| `--map-control-hover`      | Accent in light, translucent accent in dark       | Map control hover background                              |

Use `--social-*` and their `-dark` variants only for platform marks. Keep paper, ink, focus and brand palette primitives inside the token file.

## Which token for what

- Text: `text-foreground`; secondary text `text-muted-foreground`; text on a brand fill `text-primary-foreground`; errors `text-destructive`.
- Surfaces: page `bg-background`; cards `bg-card` or `ui-surface-card`; quiet panels `bg-muted`; hover/selected `bg-accent`.
- Edges: dividers `border-border`; inputs, selects and checkboxes `border-input`; focus `ring-ring` / `outline-ring`.
- Overlays: `bg-(--color-scrim)/40`. Shadows: `color-mix(in oklch, var(--color-shadow) N%, transparent)` or an existing elevation class.
- Tints: `bg-primary/10` or `color-mix(in oklch, var(--primary) N%, transparent)`. Repeated tints become a named token.

## Do and don't

- Do reference a semantic token for every color, in classes, CSS and inline styles.
- Do add a new token to the token file with a light and a dark value, then run `pnpm run test:contrast`. A `--x` with `--x-foreground` is checked automatically; add other pairs to `PAIRS` in `scripts/test-token-contrast.mjs`.
- Do use one class that works in both themes. A `dark:` color variant means a token is missing.
- Don't use hex, `rgb()`, `hsl()` or `oklch()` literals, Tailwind palette classes (`bg-white`, `text-black`, `*-gray-500`, `*-red-*`), or arbitrary values (`bg-[#…]`, `text-[rgb(…)]`) outside the token file.
- Don't use `--border` as the only boundary of a control; it is below 3:1 by design.

## Forbidden colors and lint messages

`pnpm run validate:ui` (rules in `scripts/ui-color-rules.mjs`) scans every `.astro`, `.ts`, `.tsx`, `.js`, `.jsx` and `.css` file under `src/`. Comment lines and token files are skipped. Each finding prints `file:line:` and one of these messages:

| Finding         | Message                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| Theme override  | `theme-specific utility "dark:invert". Use a token with light and dark values.`                               |
| Arbitrary value | `arbitrary color value "bg-[#123456]". <literal hint>`                                                        |
| Palette class   | `Tailwind palette class "text-white". Use text-primary-foreground on brand fills, otherwise text-background.` |
| Color function  | `raw color function "oklch(…)". <literal hint>`                                                               |
| Hex literal     | `raw hex color "#4285F4". <literal hint>`                                                                     |

The literal hint reads: `Use var(--token) from the token file: --foreground/--background for text and page, --muted-foreground for secondary text, --border/--input for edges, --primary for brand actions, --destructive for errors, and color-mix(in oklch, var(--color-shadow) N%, transparent) for shadows or var(--color-scrim) for overlays.`

Palette-class suggestions by hue:

| Hue                           | `bg-`                                                           | `border-` / `ring-` / `outline-` / `divide-`       | `text-` / `fill-` / `stroke-`                                       |
| ----------------------------- | --------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------- |
| white                         | `bg-background or bg-card`                                      | `border-background`                                | `text-primary-foreground on brand fills, otherwise text-background` |
| black                         | `bg-(--color-scrim)/40 for overlays, otherwise bg-foreground`   | `border-foreground`                                | `text-foreground`                                                   |
| slate/gray/zinc/neutral/stone | `bg-muted`                                                      | `border-border, or border-input for control edges` | `text-muted-foreground`                                             |
| red/rose                      | `bg-destructive for errors, otherwise bg-primary`               | same pattern                                       | same pattern                                                        |
| other hues                    | `bg-primary or another semantic token in docs/design-system.md` | same pattern                                       | same pattern                                                        |

### Exceptions

A literal that cannot be a token (a canvas or raster API that cannot read CSS variables) carries `ui-color-allow: <reason>` on the same line or the line above. The reason is required; a bare marker still fails. Three adapters require literal colors.

- MapLibre paint defaults in [map.tsx](../src/components/ui/map.tsx) go to a map renderer that cannot resolve CSS variables.
- The [QR encoder](../src/components/sections/home/QrCodeButton.astro) needs fixed, high-contrast raster colors.
- Browser chrome uses the two `theme-color` meta values in [BrandedPageDocument.astro](../src/layouts/BrandedPageDocument.astro). Keep them aligned with the light and dark page backgrounds. The boot script reads their initial values and restores both when the visitor selects System.

## Contrast gate

`pnpm run test:contrast` (`scripts/test-token-contrast.mjs`, run in CI) resolves tokens for light and dark and asserts WCAG 2.2 AA:

- 4.5:1 for every `--x-foreground` on `--x`, `--foreground`, `--muted-foreground`, `--primary` and `--destructive` on page and card.
- 3:1 (1.4.11) for `--ring` and `--input` on page and card.
- `--border` on page prints a `note` without failing: decorative edges are exempt.

It assumes flat backgrounds and composites alpha tokens over the background. Rendered states (hover, gradients, images) stay with the Playwright axe gate. Forced-colors checks remain in `pnpm run test:a11y`.

## Layout primitives

Pages compose the [layout primitives](../src/components/layout/) for consistent widths, gutters and spacing.

| Primitive    | Intended API                                                                        | Replaces                                  |
| ------------ | ----------------------------------------------------------------------------------- | ----------------------------------------- |
| `Container`  | Centered 76rem shell with 20–32px responsive gutters; `size` for narrower prose     | Per-page `max-w-*` + `mx-auto` + `px-*`   |
| `Section`    | Vertical rhythm block with `id` and optional `aria-labelledby`; wraps a `Container` | Ad hoc `py-*` section wrappers            |
| `PageHeader` | Kicker, `ui-page-title` h1 and lead paragraph                                       | Repeated hero heading markup              |
| `Stack`      | Vertical flex with a `gap` from the space scale                                     | `flex flex-col gap-*` and margin stacking |
| `Cluster`    | Wrapping horizontal flex with `gap`, `align`, `justify`                             | Button rows, chip and badge groups        |

## Themes

- `.dark` on `<html>` activates the dark token set. Put theme differences in tokens. The UI validator rejects `dark:` utilities.
- Apply the stored or system preference with an inline script in `<head>` before first paint, so no route flashes the wrong theme. The boot script owns persistence and system preference changes. The footer calls `window.yahalaTheme.set` and uses `subscribe` to receive the current preference and later changes. A choice survives blocked storage until the visitor leaves the page.
- `color-scheme` and `<meta name="theme-color">` follow the active theme.
- Every route must look equivalent in both themes. After token or theme changes, run `pnpm run test:contrast`, `pnpm run validate:ui`, and the extended accessibility matrix (`pnpm run test:a11y:full`).
