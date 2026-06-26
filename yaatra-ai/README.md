# Yaatra AI 🧭

**Your proactive AI travel companion.** Type one line — get a complete trip plan.

## Quick Start

```bash
cp .env.example .env   # fill in your API keys
npm install
npm run dev            # opens at http://localhost:5173
```

Try typing: `Ooty, ₹5000, solo, bike`

## API Keys needed

| Variable | Where to get |
|----------|-------------|
| `VITE_GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) → Get API key |
| `VITE_GOOGLE_MAPS_API_KEY` | [console.cloud.google.com](https://console.cloud.google.com) → Enable Directions + Places + Geocoding APIs → Credentials |
| `VITE_OPENWEATHER_API_KEY` | [openweathermap.org/api](https://openweathermap.org/api) → My API Keys |

## Stack

React 18 + Vite · Tailwind CSS v4 · Google Gemini 1.5 Flash · Google Maps Platform · OpenWeatherMap

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
