# Console UI

The root administrative dashboard for managing the platform.

[![React Version](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Build-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4.3-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)

## Overview

The console UI acts as the secure entry point and primary access dashboard for the platform. It interfaces with the `gateway` API to provide login mechanisms, manage API keys, MCP access tokens and connected apps, and act as a central hub to navigate to other internal applications.

## Architecture

This section explains the technologies and physical layout of the console UI.

- **Framework**: Built with React 19 and compiled using Vite for hot-module replacement
- **Package manager**: Managed and executed using `bun`
- **Styling**: Styled with Tailwind CSS v4, utilizing `shadcn` tooling and `@base-ui/react` primitives
- **State**: Uses `@tanstack/react-query` for asynchronous state management and `@tanstack/react-form` for complex form handling
- **Data grids**: Admin Users, Projects, Published Notes, Orphaned Data and the Security sessions list use `@tanstack/react-table` v9 through a shared `DataTable` component (sortable headers, pagination, a sort menu when headers are hidden on small screens). Users keeps its email, role, and status filters; Published Notes adds search and a user filter
- **Routing**: Client-side navigation handled by TanStack Router (file-based routes in `src/routes`)

### Project structure

- `public/`: Static assets
- `src/`: React component source code
- `index.html`: Application entrypoint template
- `package.json`: Dependencies and scripts
- `vite.config.ts`: Vite configuration; fails the build when a required variable is missing or invalid
- `env.config.ts`: Required environment variables and their check, shared by `vite.config.ts` and `src/lib/env.ts`

## Features

This section outlines the capabilities of the console UI.

- **Performance**: Bootstrapped with Vite and React 19 Compiler plugins for rendering performance.
- **Design**: Built using `@base-ui/react` and Tailwind CSS, with a dark-only theme. Tables stack into cards below 1280px.
- **Reactive data**: Uses TanStack Query to provide caching, background data synchronization, and invalidation after mutations.
- **Type-safe validation**: Forms validate on the client with `zod`; API responses are typed but not runtime-validated.
- **Project icons**: Any Lucide icon can be picked for a project through a searchable icon picker (keyboard navigable, names as tooltips). Icons load through `lucide-react/dynamic`, so each icon is its own lazy chunk and the picker itself loads only when the project form opens. Unknown icon keys fall back to the Box icon.

## Platform routing

The console maps strictly to the platform's security boundaries:

- `/login`: The secure root login page for all platform users. When a session expires, the console sends you here with `?next=<path>` and returns you to that page after login; only same-origin paths are accepted
- `/reset`: Password reset using a backup code
- `/welcome`: First-login flow to choose a new password and save backup codes
- `/`: A navigational hub linking to other secured platform modules (`/apps` redirects here)
- `/security`: Password change, backup codes, and active sessions
- `/api-key`: A dedicated interface to generate, view, rotate, and revoke API keys required by external portfolio frontends, and manage their allowed origins (`/secrets` redirects here)
- `/mcp`: MCP Access, shown when the session's `mcp_apps` isn't empty: the server URL of each MCP app the account can use, and personal access tokens with per-token permissions grouped by app, a folder limit when an app supports it, and an expiry. The apps, URLs and permissions come from the gateway (`GET /tokens/apps`), so a new MCP app needs no Console change. Apps connected through OAuth are listed, edited and disconnected here too
- `/connect`: Consent page for an MCP client signing in through OAuth. The gateway opens it with `?request=<id>`; it shows only the permissions of the MCP app that was asked for, plus folders if that app has them, and the user picks them and an expiry, or declines
- `/admin/users` and `/admin/projects`: Administrator-only user and project management, including per-tool permissions (for example Tools → Folio, Stencil, and Folio publishing nested under Folio) and per-user note quotas including the published-note limit. Deleting a user removes their data in every app first, and offers a retry if one app fails
- `/admin/published`: Administrator-only list of every published Folio note across users, with search, sorting, a user filter (`?user=<id>`, linked from the Users page and the note quota dialog), open and unpublish actions
- `/admin/orphans`: Administrator-only report of data an app still holds for user ids that no longer exist, with a purge per row

## Getting started

This section explains how to run the console UI locally.

### Prerequisites

- [Bun](https://bun.sh/) to manage dependencies and run scripts

### Configuration

Copy `.env.sample` to `.env` and fill in these variables. The build fails when a required one is missing or invalid.

| Variable             | Description                                                                 | Required |
| :------------------- | :-------------------------------------------------------------------------- | :------: |
| `VITE_AUTH_API_URL`  | Endpoint for the public auth API routes                                     | **Yes**  |
| `VITE_TOOLS_API_URL` | Endpoint for the Tools API (admin note quotas and the Published Notes page) | **Yes**  |

### Running locally

Install dependencies and start the development server:

```bash
bun install
bun run dev
```

### Lint and type-check

```bash
bun run lint
bunx --bun tsc -b
```

### Build for production

Compile the application into static HTML, CSS, and JS assets for deployment:

```bash
bun run build
```
