# Frontend Patterns (prep-boost-ui)

## Stack

- React 19 + TypeScript (strict mode)
- Create React App (react-scripts 5, not ejected)
- Tailwind CSS (via craco)
- npm for package management

## Directory structure

```
src/
├── components/    # Reusable UI components
├── pages/         # Page-level components
├── services/      # API call functions
├── types/         # TypeScript type definitions
├── App.tsx        # Root component with routing
├── App.css        # Global styles
└── index.tsx      # Entry point
```

## Commands

```bash
cd prep-boost-ui
npm start          # Dev server on port 3000
npm test           # Jest + RTL in watch mode
npm run build      # Production build
```

## Key files

- `craco.config.js` — CRA config override (Tailwind)
- `tailwind.config.js` — Tailwind config
- `src/App.tsx` — Main app component / router
- `src/services/` — API integration layer
- `src/types/` — Shared TypeScript interfaces

## Conventions

- TypeScript strict mode — do not use `any`, do not weaken checks
- Tests use React Testing Library (not Enzyme)
- API base URL: `http://localhost:8080` (backend dev server)
