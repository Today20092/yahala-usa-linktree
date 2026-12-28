# Site structure

Start with the route in `src/pages/`. It chooses a layout, sets metadata, and lists sections in reading order. Aim for 80 lines or fewer. A short form or a one-off text page can keep its own markup.

| Under `src/`                               | Owns                                                                                | May compose                                                   |
| ------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `pages/`                                   | Routes and route metadata                                                           | Layouts, sections, features, shared presentation              |
| `layouts/`                                 | Document, header, footer, admin frame                                               | Other layouts, frame parts, UI                                |
| `components/layout/`                       | Navigation, footer, theme switch, Container, Section, Stack, Cluster and PageHeader | Frame parts, features, UI                                     |
| `components/sections/`                     | Independently movable bands, grouped by page when needed                            | Sections, layout primitives, features, topic presentation, UI |
| `features/<name>/`                         | Interactive workflows and their state                                               | Same feature, topic presentation, UI                          |
| `components/stories/`                      | Story presentation shared by multiple bands                                         | Same topic, UI                                                |
| `components/ui/`, `components/animate-ui/` | General and vendored primitives                                                     | Other primitives                                              |
| `lib/`, `data/`                            | Domain calculations, site settings and catalogs                                     | Each other                                                    |

All presentation layers can import data, logic, styles and assets. Nothing imports routes. Keep the frame and the reusable layout primitives together per [UI consistency](ui-consistency.md). Keep shared style sheets in `styles/` and existing global entry points where the [design system](design-system.md) specifies.

## Where changes go

- Add a page band as a section when it could move as a unit. Extract smaller shared markup by the third use, or earlier for behavior that must stay identical. Leave single-use details with their section.
- Put state and interaction code near the feature that owns it. Share domain rules through `lib/` when multiple features need them. For example, the About Page and homepage use `summarizeReach` for the same totals, while the chart owns how to display them.
- `BrandedPageDocument` owns the skip link, header, theme boot and footer. Use its named head slot for metadata and its footer slot for extras such as the homepage QR button. Use `AdminPage` for private routes.
- Import the layout before styled components. On the About Page keep `typeset.css` before the layout so the original layer order and paragraph spacing survive. Keep Astro hydration directives and fallback content with their islands.
- `socialSeo` derives canonical and social URLs under the configured base path. `profilePage` also supplies linked profile data for the homepage and About Page.

## Verification

Run `pnpm run validate:ui` and `pnpm run test:ui-validation`. The structure check resolves relative and `@/` imports in JavaScript, TypeScript and Astro frontmatter. It cannot check computed paths, template scripts or asset glob matches. After a move, inspect those paths, build, and check the rendered routes using the [accessibility workflow](accessibility-testing.md). Verify state flags and bento images after moving Story presentation.
