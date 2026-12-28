# Ya Hala with Haithum

[![Astro](https://img.shields.io/badge/Astro-7.0.0-BC52EE?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![shadcn/ui](https://img.shields.io/badge/shadcn/ui-ready-111827?style=for-the-badge)](https://ui.shadcn.com/)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-deployed-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/license-proprietary-lightgrey?style=for-the-badge)](#)

> Ya Hala shares Arab American stories, featured videos, and official social links through a landing page, an About Page, and a filterable Story Browser.

The semantic YouTube transcript search uses Workers AI, Vectorize, R2, Queues,
and owner-authorized YouTube captions. See
[`docs/video-search-setup.md`](docs/video-search-setup.md) for provisioning,
OAuth, deployment, and backfill instructions.

## Project guides

- [Project setup and review](docs/project-foundation-review.md)
- [Agent instructions and preview deployment](AGENTS.md)
- [Specifications and issue tracking](docs/agents/issue-tracker.md)
- [Domain language](CONTEXT.md)
- [Versioning and releases](docs/releasing.md)
- [Git integration and promotion](docs/branch-workflow.md)
- [Preview smoke checks](docs/preview-smoke.md)

## Overview

Ya Hala with Haithum is a modern linktree-style landing page built for the web presence behind the channel. It is designed to be fast, mobile-friendly, and easy to maintain, with all core content driven from `src/data/site.yaml`.

The project is hosted on Cloudflare Pages/Workers and uses Astro, Tailwind CSS, and shadcn components with shared color tokens for a consistent visual system.

## Features

- Landing page, About Page, and filterable Story Browser
- Branded social link hub for YouTube, TikTok, Instagram, and Facebook
- Featured episodes and community-focused content blocks
- Data-driven site content from `src/data/site.yaml`
- Astro 7 with Tailwind and shadcn-based UI patterns
- Cloudflare-ready deployment workflow

## Tech Stack

- [Astro 7](https://astro.build/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- React integration for interactive pieces
- Cloudflare Pages / Workers hosting

## Local Development

All commands run from the project root.

| Command | Action |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm run dev` | Start the Astro dev server |
| `pnpm run check` | Check Astro templates and types |
| `pnpm run build` | Build the production site |
| `pnpm run preview` | Preview the production build locally |
| `pnpm run astro ...` | Run Astro CLI commands |

The site content is configured in `src/data/site.yaml`, so updates to links, labels, featured videos, and visited places should usually start there.

## Deployment

The [Git workflow](docs/branch-workflow.md) is feature branch → pull request to `main` → review and merge → automatic Cloudflare production deployment. Catalog refreshes and Dependabot updates also arrive as PRs to `main`. An optional Cloudflare preview can be deployed directly from a feature branch; see [AGENTS.md](AGENTS.md). Follow [the release policy](docs/releasing.md) for versioned releases.

Before deploying, it is a good idea to:

1. Run `pnpm run build`
2. Check the generated output for any warnings
3. Confirm the README or site copy still matches the current data in `src/data/site.yaml`

## Project Structure

```text
/
├── public/
├── src/
│   ├── components/
│   ├── data/
│   │   └── site.yaml
│   ├── layouts/
│   └── pages/
├── astro.config.mjs
├── package.json
└── README.md
```

## Social icons

Use [favicons.page](https://github.com/peleda-app/favicons) for social platform marks. The SVGs in `src/icons/` come from `https://favicons.page/color/simple-icons/{slug}` (Simple Icons, CC0-1.0). Check for fallback responses, review the SVG, and replace the path fill with `currentColor` so each placement keeps its theme colors. Astro bundles these files locally.

## Notes

- This is a polished landing page, not a full application.
- The README is intentionally concise so visitors can quickly understand what the repository does.
- The visual content and site identity should stay aligned with Ya Hala branding across the repository and the live site.
