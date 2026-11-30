# Start Kafka City

Project: `C:\dev\skills\kafka-city`  
Repository: https://github.com/niliproject123/skills  
Branch: `codex/kafka-city`

## Development: current source code

Use Node.js **20.19 or newer** and npm. Open PowerShell:

```powershell
Set-Location C:\dev\skills\kafka-city
npm ci
```

The moved checkout already includes dependencies. Run `npm ci` for a fresh checkout or when dependencies change. If installation fails, report the error and stop; do not skip it.

Run these in two terminals and leave both running:

For a session-managed background startup instead of two terminals:

```powershell
node skills/kafka-city/scripts/manage.mjs start --mode dev --data C:\dev\kafka-city-data
node skills/kafka-city/scripts/manage.mjs status --data C:\dev\kafka-city-data
node skills/kafka-city/scripts/manage.mjs stop --data C:\dev\kafka-city-data
```

The helper starts **Vite5173 + API8787**, verifies map/API readiness, and prints owned process IDs and logs. It reports occupied ports and does not stop existing servers. Choose a data directory for the connecting environment; keep that same path for status/stop. If the current servers already work, identify and use their actual data/token directory instead of starting a second instance. Manual foreground commands remain available:

```powershell
# Terminal 1: ingestion API
Set-Location C:\dev\skills\kafka-city
npm run server
```

```powershell
# Terminal 2: application
Set-Location C:\dev\skills\kafka-city
npm run dev
```

- Demo: http://localhost:5173/
- Real Kafka data: http://localhost:5173/?live=1
- API: http://127.0.0.1:8787/api/v1/map
- Server readiness: http://127.0.0.1:8787/api/v1/health

Vite proxies `/api` to port **8787**. `npm run server` serves the API, not the application page. Live mode stays empty until a collector supplies a snapshot; demo traffic is not real Kafka data.

Both processes listen on loopback only. Stop them with Ctrl+C. If 5173 or 8787 is occupied, identify the existing process before stopping it. Vite uses `strictPort` and will report the conflict rather than silently choosing another port.

## Standalone: application and API on one port

```powershell
Set-Location C:\dev\skills\kafka-city
npm run build
npm start
```

Open http://localhost:8787/?live=1. A build is required after source changes; an existing `dist` folder can contain older visuals. Vite is unnecessary in this mode.

The downloadable/installed skill starts the built map/API in the background with `node scripts/manage.mjs start --data <cluster-workspace>/.kafka-city`; it needs no npm install. See [the portable operation guide](skills/kafka-city/references/operate.md). Skill discovery requires the complete extracted runtime, not only SKILL.md; copy it to `~/.codex/skills/kafka-city` for Codex or give its folder to a Claude session.

Use `npm start -- --port 8788 --data C:\dev\kafka-city-data` to select another port/data directory. For the development API, use `KAFKA_CITY_PORT` and `KAFKA_CITY_DATA_DIRECTORY`; if changing its port, update the Vite proxy in `vite.config.ts` too.

## State and credentials

By default, running from this project stores data in `C:\dev\skills\kafka-city\.kafka-city`:

- `access-token.txt`: ingestion bearer token, generated on first startup and reused.
- `snapshot.json`: last accepted cluster snapshot and receipt time.

Both are ignored by Git. Never print or commit the token. To provide your own token, set `KAFKA_CITY_INGEST_TOKEN` to a secret of at least 24 characters before starting the API. Keep one collector/cluster per server and data directory.

Managed startup also creates private `runtime.json` and service logs in the chosen data directory. Its ownership credential is not an ingestion credential; never print or commit it. `stop` only controls that supervisor's children. Keep custom data directories outside tracked files; the existing `.kafka-city` directory is ignored.

Kafka/cloud credentials belong to the collector's environment; this app does not need them. Startup and corrupt-data errors must be reported, not bypassed by deleting state.

For the connecting session, read [API-INTEGRATION.md](API-INTEGRATION.md). For TypeScript checking only, run `npx tsc --noEmit`.
