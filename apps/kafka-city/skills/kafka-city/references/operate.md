# Start and operate Kafka City

Node.js 20.19+ is required. Choose one data directory per actual cluster, preferably in the collector/application workspace. All paths passed to `--data` are resolved from the calling working directory. Token values are never printed.

## Downloaded or installed skill

Run from the extracted/installed `kafka-city` skill folder, or use the full script path from another workspace:

```sh
node scripts/manage.mjs start --data /path/to/collector-workspace/.kafka-city
node scripts/manage.mjs status --data /path/to/collector-workspace/.kafka-city
node scripts/manage.mjs stop --data /path/to/collector-workspace/.kafka-city
```

Quote paths containing spaces. On Windows, a data path can be `C:\dev\my-app\.kafka-city`. Start detaches the owned process with hidden windows and checks the API health and map page before returning. The default map is `http://localhost:8787/?live=1`; startup/status prints `apiBaseUrl: http://127.0.0.1:8787` and `apiUrl: http://127.0.0.1:8787/api/v1/map`. Use `apiBaseUrl` for `scripts/publish.mjs --url`; `apiUrl` is the full ingestion endpoint for an HTTP client. `--port 8788` chooses another port at startup. No package installation or Vite is needed to run this bundle.

For an explicitly foreground terminal/service, use `node scripts/run.mjs --data <directory> --port 8787` and Ctrl+C to stop. Foreground instances are not managed by the background helper.

## Source checkout and Vite

From the source repository root:

```sh
npm ci
node skills/kafka-city/scripts/manage.mjs start --mode dev --data /path/to/collector-workspace/.kafka-city
node skills/kafka-city/scripts/manage.mjs status --data /path/to/collector-workspace/.kafka-city
node skills/kafka-city/scripts/manage.mjs stop --data /path/to/collector-workspace/.kafka-city
```

Report dependency installation errors and stop before starting an incomplete installation. Development mode starts Vite on **5173** and API on **8787**, matching the source proxy/browser-origin contract. It deliberately rejects alternate ports; use standalone mode for a custom map/API port. Open `http://localhost:5173/?live=1` for actual data, or `/` for the explicitly simulated demo.

Source standalone: run `npm run build`, then the same helper without `--mode dev`. Its map/API share one port and use the compiled `dist`; rebuild after visual source changes. Source development renders the current files and needs no bundle extraction.

## Ownership, data and errors

`start` prints owned child/supervisor PIDs, map/API URLs and these paths:

- `access-token.txt`: generated ingestion bearer token, reused on restart. If `KAFKA_CITY_INGEST_TOKEN` is set, use that secret instead; no token file is generated.
- `snapshot.json`: last accepted complete snapshot and receipt time.
- `runtime.json`: private supervisor control credential/port and identity. Never print, copy into a bundle or commit this file.
- `runtime.log`, `runtime-error.log`, and `product.log`/`product-error.log` or `api.log`/`api-error.log`, `vite.log`/`vite-error.log`: startup and service diagnostics.

`status` queries the authenticated supervisor; `stop` only requests shutdown from that same supervisor and its recorded child processes. It never stops a process based solely on a reused PID or port. It does not adopt servers started by other tools. A duplicate start or occupied port reports an error; check existing servers before deciding whether to reuse or stop them.

The readiness wait is bounded to 20 seconds. A failed startup stops its owned children and reports log paths. If an owned service exits unexpectedly, its supervisor stops the other owned service and records the failure. Saved-data corruption is an explicit startup error: inspect the data rather than deleting it or switching to demo. A dead/unreachable supervisor makes status/stop fail explicitly. Inspect its logs and confirm the recorded processes are no longer running before manually moving the stale `runtime.json` aside; the helper will not kill an uncertain process or silently clear ownership.

The helper is for local/session operation, not an auto-restarting OS service. For long-term operation, use the user's process manager with the foreground command, explicit data directory, secret handling and logs. The collector is a separate sustained process with its own lifecycle. Never expose this local API directly to the internet; use an authorized secured tunnel/gateway for remote sources. Kafka/cloud credentials stay with the collector.
