# Connect a Kafka environment to Kafka City

Instructions for the Codex/Claude session that can access the actual environment. Start the app using [START-APP.md](START-APP.md), then open http://localhost:5173/?live=1 (development) or http://localhost:8787/?live=1 (standalone).

For the downloadable or installed `$kafka-city` skill, read its SKILL.md and use `node scripts/manage.mjs start --data <your-application-workspace>/.kafka-city`. It starts the built map/API without Vite; source development uses the explicit `--mode dev` helper described in START-APP.md. Use the printed map/API URLs and token-file path, not another session's assumptions about directories. `status` and `stop` with the same data directory manage only its owned processes. `GET /api/v1/instructions` supplies this interface's extended contract in either runtime.

Kafka City accepts observations through HTTP. It does not directly connect to Kafka and does not require any particular provider SDK. Create a collector in your environment using authorized Kafka metadata, Prometheus/exporters, AWS MSK/CloudWatch, application instrumentation, configuration, or a combination. Do not change the renderer or send raw message contents.

## Short instruction to another session

> Use $kafka-city (or read its SKILL.md). Start the map, connect my microservices/Kafka through the available monitoring/configuration sources, and verify the live data. Keep a sustained collector in my workspace; report missing mappings/metrics without inventing them.

## Endpoints

| Method/path | Result | Authentication |
| --- | --- | --- |
| `GET /api/v1/health` | `{ok, hasSnapshot, receivedAt, subscribers}` | None on local server |
| `GET /api/v1/map` | `{snapshot, receivedAt}`; initially both null | None on local server |
| `PUT /api/v1/map` | Accepts a complete snapshot; returns `{accepted, sequence, receivedAt}` | Bearer token |
| `GET /api/v1/events` | SSE `snapshot` events containing the same envelope; heartbeat every 15 seconds | None on local server |
| `GET /api/v1/instructions` | Extended collector contract as text | None on local server |

API base URL: `http://127.0.0.1:8787`. Read the token from `C:\dev\skills\kafka-city\.kafka-city\access-token.txt`, or obtain the explicitly configured ingestion token. Keep it outside source control and logs. Sending a snapshot requires `Content-Type: application/json` and `Authorization: Bearer <token>`.

That token path applies to the current manually started source servers. Managed/portable startup prints the selected data directory and token path, which may differ. The same complete snapshot format works in both modes; credentials and real observations never belong inside the skill bundle.

The server binds to `127.0.0.1`. For a collector on another machine, use an authorized secured tunnel/gateway; do not change it to a public listener. Inside Docker, `localhost` refers to the container: use an explicitly configured host connection such as `host.docker.internal` on Docker Desktop, or run the collector on the host. Browser access should use the application's `/api` proxy/same origin.

## Establish the mapping first

Measurement updates preserve active vehicles and pending fractional message batches. At low throughput the map uses stand-up scooters (1 message) and e-bikes (5 messages). Rate changes affect subsequent departures; zero/null stops new traffic and lets active vehicles finish. Vehicle speed is a readability setting, not measured message latency. Existing vehicle caps compress high throughput.

1. Discover actual topic names and partition counts. Assign stable letter-prefixed IDs; preserve actual names in `name`.
2. Establish service → produced-topic relationships from application configuration/instrumentation or an explicit user mapping. Kafka/Prometheus metadata alone may not identify producer services. Do not infer relationships from names.
3. Map each consumer group to its service and subscribed topics from actual evidence/configuration. Record the meaning and source of producer/consumer instance counts; these fields cannot be null. If counts/mappings are unknown, obtain explicit configuration rather than guessing.
4. Collect topic production rates, group consumption rates, and offset lag. Send `null` for unavailable measurements, and `0` only for an observed zero.
5. If available, collect actual broker IDs, racks/AZs, partition leaders, replica sets, and ISR sets. These fields are optional; omitted placement stays Unknown. Metrics alone do not establish physical placement.

Keep Kafka, Prometheus and cloud credentials in the source environment. Document the mapping, units, provenance and scope alongside the collector. Use one active writer per map server/data directory.

## Complete version-1 snapshot

This is a **synthetic documentation example**, not real Kafka observations. Replace every name, mapping, measurement, timestamp and broker placement with actual evidence before sending.

```json
{
  "version": 1,
  "sequence": 1,
  "cluster": {
    "id": "my-cluster",
    "name": "My Kafka cluster",
    "brokers": [
      {"id": "broker-1", "name": "Broker 1", "rack": "rack-a", "zone": "az-a"},
      {"id": "broker-2", "name": "Broker 2", "rack": "rack-b", "zone": "az-b"}
    ]
  },
  "observedAt": "2026-10-11T12:00:00.000Z",
  "topology": {
    "services": [{"id": "checkout", "name": "Checkout"}, {"id": "billing", "name": "Billing"}],
    "topics": [{
      "id": "orders", "name": "orders", "partitionCount": 1,
      "replicationFactor": 2,
      "partitions": [{
        "partitionId": 0,
        "leaderBrokerId": "broker-1",
        "replicaBrokerIds": ["broker-1", "broker-2"],
        "inSyncReplicaBrokerIds": ["broker-1", "broker-2"]
      }]
    }],
    "producers": [{"id": "checkout-orders", "serviceId": "checkout", "topicId": "orders", "producerCount": 1}],
    "consumerGroups": [{"id": "billing-orders", "name": "billing-orders", "serviceId": "billing", "topicIds": ["orders"], "consumerCount": 1}]
  },
  "metrics": {
    "topics": {"orders": {"messagesPerSecond": 180, "averageMessageBytes": 512, "source": "application-metrics"}},
    "consumerGroups": {"billing-orders": {"consumptionRate": 160, "lag": 120, "source": "consumer-monitoring"}}
  },
  "status": {"state": "ok", "message": ""}
}
```

If broker metadata is unavailable, omit `cluster.brokers` and each topic's `partitions`; `replicationFactor` is optional configuration metadata. Never supply demo-generated placement as real state.

## Collection and validation rules

- Send a **complete replacement snapshot**, not a patch, every 5–10 seconds. Every topic/group needs its corresponding metrics record and a truthful `source` string.
- Use the actual observation time in UTC ISO format. It must be within the last 24 hours, no more than 30 seconds in the future, and never move backward. Do not refresh old data by changing its timestamp.
- Read the latest snapshot on startup and resume with `sequence = last sequence + 1`, or 1 for an empty server. Sequence is a positive integer, strictly increasing for that cluster across restarts. The server will not accept switching cluster IDs; use a separate data directory/server.
- `messagesPerSecond` is total topic production rate; `consumptionRate` is total group rate across its subscriptions. Both are nonnegative finite rates or null. `averageMessageBytes` is optional and nullable.
- `lag` is summed nonnegative integer **offset distance**, or null. Do not substitute lag seconds or bytes/sec for these fields. Document offset-delta rate approximations and resets; send null if the calculation is invalid.
- Optional `lagByPartition` gives each consumer group's lag per lane (partition): `{"<topicId>":[lagOfP0, lagOfP1, ...]}`. When sent, it lists every subscribed topic, has exactly `partitionCount` whole numbers per topic, and adds up to `lag`; `lag` must not be null. Any mismatch rejects the snapshot. The map then queues each lane's backlog on that lane and shows the lag of a clicked lane; without it the backlog is spread evenly and panels say "Not reported per partition".
- IDs start with a letter and use letters, digits, dot, underscore or hyphen, up to 80 characters. References must match declared IDs; names/source strings are nonempty and at most 80 characters.
- Producer/consumer counts are integers 0–32. Partition counts are 1–32. Group topic IDs are distinct and reference declared topics. Combine duplicate service/topic producer entries.
- Broker IDs referenced by replicas must be declared, including disconnected brokers that still host configured copies. Preserve numeric Kafka partition IDs; normalize numeric broker IDs to stable strings and document that mapping.
- Each supplied partition has a nonempty, distinct replica set; `leaderBrokerId` belongs to it or is null. ISR is a replica subset or null. Empty ISR means a reported empty set; null means unavailable. Partial placement coverage is allowed and remains explicit.
- On collection failures, send null for failed measurements and omit unavailable placement. Use `status.state: degraded` or `error`, with a specific message up to 500 characters. Retain only the last verified topology if discovery fails, and report that failure. Never claim freshness for stale observations.
- Limits: 16 services, 64 topics, 64 producers, 64 consumer groups, 64 brokers, 16 topics/group, 32 replicas/partition, 128 rendered connections, and 1 MiB per request. Scope oversized topologies explicitly; do not silently truncate them. API acceptance does not guarantee the browser can fit/render every topology.

## Upload an actual prepared snapshot

The skill includes a one-shot validator/uploader. From its folder, use startup/status `apiBaseUrl` for `--url` and `tokenFile` for `--token-file`. Do not pass `apiUrl`, which includes the `/api/v1/map` endpoint path:

```sh
node scripts/publish.mjs --url <printed-apiBaseUrl> --token-file <printed-tokenFile> --snapshot <collector-workspace>/snapshot.json
```

It uses the actual shared API validator, uploads once, checks acceptance, and prints no token values. It does not gather measurements, modify sequences or retry rejections. If `KAFKA_CITY_INGEST_TOKEN` is set, omit `--token-file` and use that secret. For sustained operation, implement this HTTP contract in your collector and document how to start/stop it independently of the assistant session.

Run from a collector workspace containing `snapshot.json` with real observations:

```powershell
$ingestionToken = (Get-Content -LiteralPath 'C:\dev\skills\kafka-city\.kafka-city\access-token.txt' -Raw).Trim()
Invoke-RestMethod -Method Put -Uri 'http://127.0.0.1:8787/api/v1/map' `
  -Headers @{Authorization="Bearer $ingestionToken"} `
  -ContentType 'application/json' -InFile '.\snapshot.json'
Invoke-RestMethod -Uri 'http://127.0.0.1:8787/api/v1/map'
```

Inspect the PUT response. `200` means accepted/persisted, `400` identifies a payload validation error, `401` means an invalid/missing token, `403` rejects a browser origin, `413` exceeds the payload limit, and `415` means the content type is wrong. `409` reports a cluster/sequence/timestamp conflict or concurrent save; retry a concurrent save explicitly, but investigate other conflicts before resuming. `500` is a server/persistence failure and must be reported.

## Confirm the result

Compare the accepted GET snapshot with the actual source and inspect the live map. Select a topic/partition and compare its values; in Cluster View compare actual broker copies, leader and ISR. Verify repeated collection updates with increasing sequences. No update for 30 seconds becomes Stale; failures and unknown fields remain visible.

Vehicles summarize topic throughput, not individual messages or producer-attributed traffic. `averageMessageBytes` is shown in details and does not determine vehicle silhouettes. Report the collector files, startup command, source systems, collection interval, missing fields and unverified behavior. A successful upload alone does not prove the source mapping is correct.

Implementation reference: `server/mapServer.mjs`, `shared/mapProtocol.mjs`, `shared/clusterProtocol.mjs`. The app already implements this contract; the integrating session should implement the collector, not change the API.
