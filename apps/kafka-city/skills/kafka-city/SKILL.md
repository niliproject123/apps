---
name: kafka-city
description: Start Kafka City, operate its map/API servers, and connect a user's Kafka and microservices through a collector using their available monitoring or application sources.
---

# Kafka City

Use this skill when the user wants to visualize their Kafka system with the bundled isometric map. It contains a runnable product and a provider-independent ingestion contract. Do not replace the renderer or require direct broker access when another authorized source is available.

## Run the product

From this skill folder, run `node scripts/manage.mjs start --data <cluster-workspace>/.kafka-city`. Node.js 20.19+ is required. This starts the map/API in the background, confirms readiness, and prints URLs, owned process IDs, credential location and log paths without exposing tokens. Open the printed URL ending in `/?live=1`; it waits for actual observations.

The downloadable ZIP includes the compiled map: no npm install, Vite or Kafka library is needed. Use `--port <number>` for another standalone map/API port. In a source checkout, use `--mode dev` to start the current Vite application on 5173 and API on 8787; dependencies must already be installed with successful `npm ci`. Source standalone mode requires `npm run build`. See [operation commands](references/operate.md) for precise source/bundle paths, foreground mode, status/stop and startup errors.

Use `node scripts/manage.mjs status --data <same-directory>` and `stop --data <same-directory>` to inspect or stop only this helper's owned processes. An occupied port is an explicit error: identify the existing application before changing ports or stopping it. Keep one cluster and one writer per data directory. Never overwrite a saved snapshot or credential to make startup succeed.

## Adapt to the user's system

Read [the HTTP API and snapshot interface](references/api-integration.md) before implementing an adapter; use [the extended collector contract](references/collector-setup.md) for storage/view details. Inspect authorized sources such as Prometheus, CloudWatch/MSK, Kafka APIs, application instrumentation or existing configuration. Establish service/topic/group relationships from actual evidence or user-provided mapping. Ask only for access or mappings that are missing; don't infer complete producer relationships from topic names.

Create the collector in the user's workspace, outside this skill's runtime assets. Its job is to convert their sources to complete version-1 snapshots and PUT them to `/api/v1/map` with the ingestion token. Document sources, collection interval, units, configured versus observed instance counts and topology scope. Keep Kafka/cloud credentials in that environment; the map only needs its local ingestion token.

For a first actual snapshot, `node scripts/publish.mjs --url <printed-apiBaseUrl> --token-file <printed-tokenFile> --snapshot <collector-workspace>/snapshot.json` validates with the same implementation as the API and uploads once. Use startup/status `apiBaseUrl` (for example `http://127.0.0.1:8787`), not `apiUrl`, which is the complete `/api/v1/map` endpoint. It does not invent data, renumber snapshots or retry rejections. A sustained collector uses the same HTTP contract and continues after the assistant session ends; keep its source/configuration and run/stop instructions with the user's application.

Unavailable measurements must be null, not invented or retained under a fresh timestamp. Collection failures must send an explicit degraded/error status. Preserve stable IDs, increasing sequence numbers across restarts and true observation timestamps. The map retains strict topology/layout limits; scope oversized systems explicitly rather than silently truncating or weakening road constraints.

Broker metadata and partition replica/leader/ISR placement are optional factual inputs described in the collector contract. Supply them only from actual authorized evidence; metrics alone do not establish replica placement. Omitted placement stays unknown in live mode. Include disconnected brokers that still host configured replicas, and document ID mappings, placement sources and discovery failures. Verify the selected lane's Cluster View against the observed replica set; do not interpret followers or outside-ISR replicas as health recommendations.

## Verify the result

Check `/api/v1/health`, the accepted `/api/v1/map` snapshot, the live browser map and selected-item values. Verify updates and lag against actual observations; verify failure/stale behavior when practical within the user's authorization. Use [the Docker validation task](references/docker-kafka-handoff.md) only when the user asks to create a test cluster.

Report the startup command, map URL, data/token location, collector files, actual sources and unavailable fields. Distinguish real-source verification from synthetic checks. Report errors and unverified behavior; do not claim that a working HTTP upload proves a correct Kafka mapping.
