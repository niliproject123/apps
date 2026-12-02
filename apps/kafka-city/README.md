# Kafka City

A local isometric Kafka map with a small ingestion API and instructions for a coding assistant to adapt it to your monitoring environment.

All demo presets leave service and dock positions automatic. Startup prepares roads in a worker, expands spacing when clearance conflicts occur, and refines the successful spacing interval for a compact valid layout. Accepted geometry is cached; explicit manual placements remain available in configuration.

Application View shows services and traffic. Cluster View smoothly focuses on a broker district with rack/AZ groups and topic-colored partition cartridges. Selection carries across views; leader flags and ISR dimming show physical placement without cross-city connection lines. Demo tools include a guided Cluster editor. Live collectors can omit physical metadata, which stays unknown rather than receiving demo placements.

Local checkout: `C:\dev\skills\kafka-city`. Read [app startup](START-APP.md) and [API integration instructions for a connecting session](API-INTEGRATION.md).

[Prepared runnable skill bundle, v0.3.6](releases/kafka-city-skill-v0.3.6.zip) (local until committed/pushed). [Previously published v0.2.0](https://github.com/niliproject123/skills/raw/refs/heads/codex/kafka-city/releases/kafka-city-skill-v0.2.0.zip).

Extract it, install Node.js 20.19+ and run this from the extracted `kafka-city` folder:

```sh
node scripts/manage.mjs start --data /path/to/my-app/.kafka-city
```

Open http://localhost:8787/?live=1. No npm install or Vite is required for the download. Tell your Codex/Claude session to read the included SKILL.md and connect the map to your system using available data sources. The session creates a collector in your workspace; Kafka City accepts a common snapshot format instead of requiring any particular Kafka/cloud SDK.

Use `--port 8788` for another shared map/API port. `status --data <same-directory>` and `stop --data <same-directory>` inspect/stop only the helper's owned servers; startup prints URLs, PIDs and logs. Keep ingestion/control credentials and observations out of Git. The service listens locally; remote access requires a secured tunnel/gateway. The ZIP includes operation instructions, collector API interface, one-shot snapshot uploader, runtime, licenses and a file manifest. Its SHA-256 is in [the checksum file](releases/kafka-city-skill-v0.3.6.zip.sha256).

For Codex discovery, copy the complete extracted folder into `~/.codex/skills/kafka-city`, start a session that discovers it, and invoke `$kafka-city`. Other assistants can read its SKILL.md directly.

For source development: `npm ci`, then `node skills/kafka-city/scripts/manage.mjs start --mode dev --data <cluster-data-directory>` (Vite5173+API8787). Foreground `npm run server` and `npm run dev` remain available. For a standalone source build: `npm run build`, then `npm start` or the helper's standalone mode. For release packaging: `npm run package:skill`. Build/runtime errors are explicit; missing data displays as unknown rather than simulated values in live mode.

The Windows/Node/Chromium bundle was checked using synthetic observations through the actual extracted runtime. Real Kafka/Prometheus/AWS integration and other operating systems remain to be verified by the using session. Current limits include 16 services, 64 topics, 128 rendered connections and strict layout constraints. Large overview rendering currently does not reliably reach 60 fps.

See [collector setup](discussions/kafka-city/collector-setup.md) and [Docker Kafka validation](discussions/kafka-city/docker-kafka-handoff.md).
