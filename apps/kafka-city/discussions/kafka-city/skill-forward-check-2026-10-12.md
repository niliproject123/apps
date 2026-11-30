# Installed Kafka City skill: fresh caller check

Date: 2026-10-12.

Request evaluated: “Use $kafka-city to start a map for my Kafka/microservices environment and show the integration interface. Deployment details and credentials are not available in this check.”

Read the installed `C:\Users\USER\.codex\skills\kafka-city\SKILL.md` and its operation, API-integration, and collector references. No source changes or package installation.

## Observable result

The installed skill starts independently from another workspace without Vite or npm installation. From a newly created temporary workspace, ran:

```powershell
node 'C:/Users/USER/.codex/skills/kafka-city/scripts/manage.mjs' start --data './cluster-data' --port 8893
```

Caller workspace: `C:\Users\USER\AppData\Local\Temp\kafka-city-forward-8e6f5a04ef024bd5b0d674241ad8f01e`.

- Start and status reported `running:true`, `ready:true`, mode `standalone`.
- Printed map: `http://localhost:8893/?live=1`; snapshot endpoint: `http://127.0.0.1:8893/api/v1/map`.
- Owned supervisor PID 31536 and product PID 22464.
- Data/token/log paths were printed; token contents were not read or disclosed.
- Actual health response: `{ok:true,hasSnapshot:false,receivedAt:null,subscribers:0}`.
- Actual map response: `{snapshot:null,receivedAt:null}`.
- `/api/v1/instructions` returned HTTP 200 and the complete version-1 contract (12,130 characters).
- The actual live-route HTML and its JavaScript entry asset returned HTTP 200; title was Kafka City.
- Runtime and product error logs were both zero bytes.
- Ran the helper's `stop --data ./cluster-data`, then `status`; status reported not running. Both owned processes and the port 8893 listener were gone. No snapshot was created, and ownership runtime.json was removed.
- The existing Vite/API servers on 5173/8787 were not changed or stopped.

## Integration interface understood from the instructions

The adapting session creates a sustained collector in its own application workspace. It may use authorized Kafka APIs, Prometheus/exporters, CloudWatch/MSK, application configuration/instrumentation, or a combination. Kafka City does not require direct broker access.

The collector sends full version-1 JSON replacements to `PUT /api/v1/map` with a bearer ingestion token and JSON content type. Required fields are `version`, increasing `sequence`, `cluster`, truthful `observedAt`, `topology`, per-topic/group `metrics`, and `status`. Stable service/topic/group/producer IDs and evidenced relationships are required. Rates use messages/events per second; lag uses integer offset distance. Unavailable measurements are null. Optional broker/replica/leader/ISR facts remain unknown when unavailable.

The instructions cover topology limits, timestamp/sequence rules, explicit collection failures, stale behavior, GET verification and SSE updates. Examples are clearly identified as synthetic. The publisher validates the same contract and performs one upload without inventing data or silently adjusting sequences.

## Information genuinely needed next

1. An authorized reachable source and access method: monitoring endpoint/queries, Kafka/admin access, cloud account/region/cluster, or application configuration/instrumentation. Credentials remain in the user's environment.
2. Actual service → produced-topic and consumer-group → service/subscription mapping, partition counts, and configured or observed producer/consumer counts. Metrics alone may not supply these relationships.
3. The scope of the map if the deployment exceeds the documented limits, and a host/tunnel route from the collector to this loopback API when it runs elsewhere.

Optional physical placement needs its own factual source. Without these details, starting an empty waiting map is valid; creating a faithful Kafka map or collector is not yet possible.

## Instruction gap

The startup/status output prints `apiUrl` including `/api/v1/map`, but SKILL.md tells the caller to use the “printed-api-base” for `publish.mjs --url`. The publisher help uses a bare origin, and its actual source explicitly rejects URL paths. There is no printed base-URL field. Add `apiBaseUrl` to output or explicitly say to use the origin (`http://127.0.0.1:8893` in this check). No upload was attempted.

## Errors and verification limits

Follow-up resolution: the skill agent added an explicit `apiBaseUrl` to startup/status while retaining the snapshot `apiUrl`, and updated the instructions to use that field. Actual synthetic uploader checks consumed the printed base/token path in both source and newly extracted portable runtimes and passed. Root refreshed the installed bundle after hash checks; the final archive SHA256 is `7b1d371487ee70b00966f0219f047b0f9dbf75a6a66d61a1de8152e27418f742`. This resolution does not add a rendered-browser or real-Kafka verification claim to the fresh check above.

The earlier UI-review browser was no longer available for this fresh check. Creating an IAB tab returned “Browser is not available: iab”, and browser discovery returned an empty list. This is a tool availability failure, not a verified app failure. The rendered waiting page was therefore **not** inspected in this fresh check; HTTP HTML/assets availability is not visual verification.

No Kafka deployment, credentials, topology, measurements, fixture uploads, mocked requests, or synthetic snapshots were used in this check. The API's empty state and generated local token were actual runtime outputs. No real-source Kafka mapping, sustained collector, PUT validation acceptance, live updates, or browser interaction was verified here.

Temporary data/logs remain in the caller workspace for review; its runtime is stopped. Existing development servers remain available.

Branch: `codex/kafka-city`. Discussion: `C:\dev\skills\kafka-city\discussions\kafka-city`. Task: `discussions/kafka-city/task.md`.
Environment: Windows, Node 20.19.0. Existing Vite 5173/API 8787; isolated standalone 8893 stopped. Credentials: generated temporary local ingestion token file; no Kafka/cloud credentials.
