# Kafka City skill bundle

Demo presets contain no fixed service or dock locations. The layout worker finds space for their roads automatically and refines spacing around a valid solution. The first load recalculates layouts saved by earlier spacing-policy versions; subsequent loads reuse accepted geometry.

Version 0.3.6 preserves vehicle progress across measurement snapshots. Stand-up scooters represent 1 message and e-bikes 5; lower throughput produces less frequent departures at a consistent travel speed. Zero or unavailable traffic stops new departures while existing vehicles finish. Vehicle counts remain visually capped. Travel time is an animation setting, not measured Kafka latency.

Extract the ZIP. Install Node.js 20.19 or newer. From the extracted `kafka-city` folder:

```sh
node scripts/manage.mjs start --data /path/to/my-app/.kafka-city
```

Open the printed URL, normally http://localhost:8787/?live=1. This starts the map and ingestion API together. No npm install, Vite, Docker or Kafka client library is needed to run the map. Docker/Kafka/provider libraries may be needed for your chosen collector.

Tell your coding assistant:

> Use SKILL.md in this folder to connect Kafka City to my system using the data sources available here. Create and verify the collector in my workspace.

For Codex skill discovery, place this entire folder in your skills directory, normally `~/.codex/skills/kafka-city`, then start a session that can discover it and invoke `$kafka-city`. For another assistant, provide the folder and ask it to read SKILL.md.

Options: `--port 8788` changes the shared map/API port. Use `status --data <same-directory>` and `stop --data <same-directory>` to inspect/stop the helper's owned servers. The generated ingestion credential, saved snapshot and private runtime control file live in that data directory; never commit them. Run `--help` for details. `node scripts/run.mjs --data <directory>` remains available for a foreground terminal/service.

The map starts waiting for real observations. Read `references/operate.md` for startup/Vite/lifecycle instructions and `references/api-integration.md` for the HTTP snapshot interface. The extended contract is in `references/collector-setup.md`, also available through the product's setup-instructions link. Collector code/configuration belongs in your workspace, separate from these bundled runtime files. `scripts/publish.mjs` validates and uploads one prepared actual snapshot. Keep this server local; remote access needs a secured tunnel/gateway.

The ZIP ships built artwork/renderer and the Node API. It excludes installed packages, Git history, credentials, saved observations and project-specific collector code. Third-party licenses are included. Source-based maintenance and repackaging use `npm run package:skill` in the source repository.

Verified locally on Windows with Node 20.19 and Chromium. The runner uses portable Node APIs, but macOS/Linux execution and real Kafka/Prometheus/AWS integrations still need verification in the using environment. Source metrics used in local bundle checks are explicitly synthetic. Topology limits and large-map performance limitations still apply; see the collector contract.
