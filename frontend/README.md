# HabiTrack frontend

This directory contains the Next.js user interface for HabiTrack. It provides responsive Leaflet maps and workflows for feature discovery, service-area creation, location scoring, and property suggestions.

## Frontend services

- `/` — explore amenities and environmental features near an address.
- `/service-area` — select and merge administrative boundaries and display saved service areas.
- `/score` — calculate and visualize a location score.
- `/suggestions` — rank and inspect candidate properties.
- `/api/*` — server-side proxy routes that forward browser requests to FastAPI.

The UI uses Next.js 15, React 19, TypeScript, Leaflet/React Leaflet, Base Web with Styletron, Tailwind CSS, and TanStack Query.

## Start locally

The FastAPI backend should be running at the URL configured by `NEXT_PUBLIC_API_BASE_URL`. When running the frontend directly, create its local environment file and install dependencies:

```bash
cd frontend
printf 'NEXT_PUBLIC_API_BASE_URL=http://localhost:8100\n' > .env.local
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Start with Docker

From the repository root, start the complete production stack:

```bash
cp .env.example .env
docker compose --profile production up --build
```

The containerized frontend is available at [http://localhost:3100](http://localhost:3100). Its proxy routes communicate with FastAPI through the internal Compose hostname `backend:8000`.

## Commands

```bash
pnpm dev     # development server with hot reload
pnpm lint    # Oxlint checks
pnpm build   # optimized standalone production build
pnpm start   # serve an existing production build
```

## Important directories

```text
app/          Pages and API proxy routes
components/   Maps, drawers, controls, and feature-specific UI
hooks/        Shared query hooks
lib/          API clients, themes, basemaps, and helpers
types/        Shared TypeScript request and response types
```

For database setup, backend startup, data requirements, and the complete API list, see the [repository README](../README.md).
