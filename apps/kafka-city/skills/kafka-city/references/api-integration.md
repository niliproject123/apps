# Kafka City collector interface

The collector runs in the user's microservices/Kafka workspace, separate from this skill. Start Kafka City using [operate.md](operate.md), then use the printed `apiBaseUrl`, data directory and `tokenFile` location. Open the printed map URL ending in `/?live=1`. The standalone bundle serves map/API together; the source development helper starts Vite5173 and API8787. For `scripts/publish.mjs --url`, pass `apiBaseUrl` without an endpoint path; `apiUrl` separately reports the full `/api/v1/map` endpoint for direct HTTP uploads.

Read `GET /api/v1/instructions` before implementing the collector. It serves the complete maintained version-1 schema, units, topology/replica limits, sequence/timestamp constraints and failure behavior. This endpoint works in both source and portable runtime, so the session does not need to rediscover the server code. In the source repository, the same detailed interface is also in `API-INTEGRATION.md`.

| Request | Interface |
| --- | --- |
| `GET /api/v1/health` | `{ok,hasSnapshot,receivedAt,subscribers}` |
| `GET /api/v1/map` | `{snapshot,receivedAt}`; both null before any upload |
| `PUT /api/v1/map` | Complete version-1 replacement snapshot; `Content-Type: application/json`, `Authorization: Bearer <local-ingestion-token>`; returns `{accepted,sequence,receivedAt}` |
| `GET /api/v1/events` | SSE `snapshot` events with the same envelope; heartbeat every15seconds |
| `GET /api/v1/instructions` | Full collector contract, plain text |

GET endpoints are local reads without credentials. PUT requires the local ingestion token. Keep token values out of prompts, logs, source control and URLs. Node `fetch`, curl, Python or any HTTP client can implement the collector. The supplied `scripts/publish.mjs` validates/uploads one prepared JSON file using the actual server validator; a sustained collector uses the same HTTP interface.

## Discover actual evidence

Use whatever authorized sources exist: Kafka APIs, Prometheus/exporters, AWS MSK/CloudWatch, application metrics/configuration or a combination. Kafka City does not require a provider API, cloud SDK or broker modifications. Do not create infrastructure merely because an example mentions Docker. Only create a test cluster if the user requests it.

Establish service → produced-topic and consumer-group → service/subscriptions from actual application evidence or explicit user mapping. Broker/monitoring metrics may not identify producer services. If required mappings/counts are missing, ask for those values rather than guessing relationships from names. Document each source, units, scope, configured versus observed counts and missing fields alongside the collector.

Send complete snapshots every5–10seconds. Use stable IDs, truthful observation timestamps and increasing sequence numbers across restarts. Read the latest GET snapshot to resume at its sequence+1; start at1 only for an empty server. One data directory belongs to one cluster and one active writer.

Measurement-only updates retain in-flight vehicles and accumulated message counts; topology changes rebuild the map. Low traffic uses stand-up scooters (1 message, up to 1 msg/s per partition) and e-bikes (5 messages, up to 10 msg/s). Fractional rates accumulate between departures. Zero/null rates stop new departures; active trips finish. Speed is constant for readability, not Kafka latency; high throughput is compressed by the existing visible-vehicle caps. Keep the collector cadence appropriate to the source rather than changing it to control the animation.

## Shape of an observation

The top-level fields are `version:1`, `sequence`, `cluster:{id,name,brokers?}`, `observedAt`, `topology`, `metrics` and `status:{state,message}`. Topology contains services, topics with partition counts, producers and consumer groups. Metrics contains a record for every declared topic/group, with `source`, production or consumption rates, and group lag. The complete synthetic example and validation rules are in the endpoint contract; examples are not observations from the user's system.

Unavailable measurements are **null**, never zero or fabricated. Production/consumption rates are events per second; lag is summed nonnegative integer offset distance, not lag seconds or bytes. Average message bytes is optional. Producer/consumer counts require evidenced current or explicitly configured instance counts. Broker metadata and actual leader/replica/ISR placement are optional; omitted placement remains Unknown. Do not infer physical placement or ISR from traffic/lag.

Optional `lagByPartition` gives each consumer group's lag per lane (partition): `{"<topicId>":[lagOfP0, lagOfP1, ...]}`. When sent, it lists every subscribed topic, has exactly `partitionCount` whole numbers per topic, and adds up to `lag`; `lag` must not be null. Any mismatch rejects the snapshot. The map then queues each lane's backlog on that lane and shows the lag of a clicked lane; without it the backlog is spread evenly and panels say "Not reported per partition".

On collection failure, null the failed measurements, omit unavailable placement and send `status.state: degraded` or `error` with a specific explanation. Keep only previously verified topology if discovery failed and report that failure. Do not renew stale observations by replacing their timestamps. No fresh observation for30seconds makes the map Stale.

## Check and operate

Inspect every PUT response. Validation/authorization/conflict failures are explicit:400 invalid payload,401 token,403 origin,409 sequence/cluster/timestamp or concurrent save,413 oversized body,415 content type,500 persistence/server failure. Correct the stated cause; do not silently retry arbitrary conflicts, overwrite saved state or weaken map spacing rules. API acceptance does not prove a correct source mapping or that a particular large topology can render.

Compare the accepted GET snapshot and selected-item values in the live map against actual source observations. Verify repeated updates, topic/service filters and optional Cluster View placement. Report startup/collector commands, map/API URLs, data/token **paths**, actual sources and unknown/unverified fields. Create collector run/stop instructions in the user's workspace so it continues independently after the assistant session ends.

Kafka/cloud credentials stay in the collector environment. The app remains loopback-only; remote production access needs an authorized secured tunnel/gateway. Docker's localhost is inside the container: run the collector on the host or configure an explicit host/tunnel route. Never describe synthetic fixture uploads as verification of real Kafka.
