# Console UI

The root administrative dashboard for managing the platform.

[![React Version](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Build-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4.3-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)

## Overview

The console UI acts as the secure entry point and primary access dashboard for the platform. It interfaces with the `gateway` API to provide login mechanisms, manage generated API keys, and act as a central hub to navigate to other internal applications.

## Architecture

This section explains the technologies and physical layout of the console UI.

- **Framework**: Built with React 19 and compiled using Vite for hot-module replacement
- **Package manager**: Managed and executed using `bun`
- **Styling**: Styled with Tailwind CSS v4, utilizing `shadcn` tooling and `@base-ui/react` primitives
- **State**: Uses `@tanstack/react-query` for asynchronous state management and `@tanstack/react-form` for complex form handling
- **Data Grids**: The admin Users table uses `@tanstack/react-table` with email, role, and status filters
- **Routing**: Client-side navigation handled by React Router v8

### Project structure

- `public/`: Static assets
- `src/`: React component source code
- `index.html`: Application entrypoint template
- `package.json`: Dependencies and scripts
- `vite.config.ts`: Vite configuration

## Features

This section outlines the capabilities of the console UI.

- **Performance**: Bootstrapped with Vite and React 19 Compiler plugins for rendering performance.
- **Design**: Built using `@base-ui/react` and Tailwind CSS, with a dark-only theme. Tables stack into cards below 1280px.
- **Reactive data**: Uses TanStack Query to provide caching, background data synchronization, and invalidation after mutations.
- **Type-safe validation**: Forms validate on the client with `zod`; API responses are typed but not runtime-validated.

## Platform routing

The console maps strictly to the platform's security boundaries:

- `/login`: The secure root login page for all platform users. When a session expires, the console sends you here with `?next=<path>` and returns you to that page after login; only same-origin paths are accepted
- `/reset`: Password reset using a backup code
- `/welcome`: First-login flow to choose a new password and save backup codes
- `/`: A navigational hub linking to other secured platform modules (`/apps` redirects here)
- `/security`: Password change, backup codes, and active sessions
- `/api-key`: A dedicated interface to generate, view, rotate, and revoke API keys required by external portfolio frontends, and manage their allowed origins (`/secrets` redirects here)
- `/admin/users` and `/admin/projects`: Administrator-only user and project management, including per-tool permissions (for example Tools → Folio, Stencil) and per-user note quotas. Deleting a user removes their data in every app first, and offers a retry if one app fails
- `/admin/orphans`: Administrator-only report of data an app still holds for user ids that no longer exist, with a purge per row

## Getting started

This section explains how to run the console UI locally.

### Prerequisites

- [Bun](https://bun.sh/) to manage dependencies and run scripts

### Configuration

Export these variables directly in your shell environment (see `.env.sample`):

| Variable             | Description                                                      | Required |
| :------------------- | :--------------------------------------------------------------- | :------: |
| `VITE_AUTH_API_URL`  | Endpoint for the public auth API routes                          | **Yes**  |
| `VITE_TOOLS_API_URL` | Endpoint for the Tools API (admin note quotas in the Users page) | **Yes**  |

### Running locally

Install dependencies and start the development server:

```bash
bun install
bun run dev
```

### Build for production

Compile the application into static HTML, CSS, and JS assets for deployment:

```bash
bun run build
```
