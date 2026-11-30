# Kafka City skill setup — 2026-10-12

Prepared the portable v0.3.0 skill for a Codex/Claude session working with an unknown microservices/Kafka deployment. Existing visual source changes were preserved. No Kafka, Docker or cloud resources were created; no real environment credentials were used and no observations were uploaded to the user's running map.

## Implemented

- `skills/kafka-city/scripts/manage.mjs`: detached start, authenticated owned-process status/stop, fixed source development mode (Vite5173/API8787), custom-port standalone mode, readiness checks and explicit failures. It never adopts/stops an unrelated port/PID.
- `supervise.mjs`: local private control interface, process/log paths, paired-service cleanup, unexpected-child-exit diagnostics, and ownership-state cleanup without removing token/snapshot data.
- `runtime-paths.mjs`: actual source/bundle runtime discovery and dependency/build validation; no provider SDK or package installation in a downloaded bundle.
- `publish.mjs`: one actual prepared JSON snapshot, shared API validation, one HTTP PUT, checked sequence acceptance. No generated metrics/mappings, renumbering, silent retry or printed credentials.
- Skill operation and collector-interface references: source-independent access through authorized Kafka APIs, Prometheus, AWS MSK/CloudWatch, app instrumentation/configuration or combinations. Missing data remains explicit; sustained collectors belong to the user's workspace and have their own lifecycle.
- Updated root START-APP.md, API-INTEGRATION.md and README.md; version metadata0.3.0, package allowlist rejects runtime ownership state.

The downloadable runtime is map/API on one port with no npm install or Vite. Source dev mode starts the actual current Vite application and API with the correct fixed proxy/origin ports. The skill is automatically discoverable after installing the complete extracted `kafka-city` folder into the user's Codex skills directory; other assistants can read its SKILL.md directly. Source SKILL.md alone is not the portable application.

## Validation

Passed `npm run package:skill` (TypeScript and Vite build), skill-creator `quick_validate.py`, syntax checks, and `node tools/check-skill-runtime.mjs`. Detailed output is in `skill-runtime-check-2026-10-12.json`.

Real operations checked: ZIP extraction/hash/private-file exclusion, source and extracted standalone startup/status/stop, actual HTTP health/map/instructions, shared validator/uploader, token/snapshot persistence across restart, ownership/output secrecy, unrelated-port preservation, corrupt-snapshot preservation with owned cleanup, unexpected-child-exit diagnostics, and source dev port constraints. The existing user Vite5173/API8787 remained running and returned200 during this pass. Root owns the final positive managed dev handoff and independent installed-skill check.

**Synthetic inputs:** two-service/one-topic/one-group topology and rates/lag from `tools/live-fixture.mjs`, synthetic cluster display name. Processes, filesystem, extracted application, shared validation and HTTP API were real. No HTTP/process/filesystem mocks. No real Kafka/Prometheus/AWS integration was verified. macOS/Linux and long-term OS-service deployment remain unverified.

**Errors/rejections:** one documentation patch was rejected due to single-line package.json context; corrected with exact context and no partial changes. First lifecycle test passed the runtime checks then failed because its regex expected `API8787` while the actual error said `API 8787`; corrected the assertion and reran successfully. Internal review corrected signaled-child liveness (`signalCode` as well as `exitCode`) and atomic supervisor-state updates before the passing test. Expected runtime rejection tests were duplicate startup, repeated snapshot sequence, negative measurement, corrupt saved JSON, occupied unrelated port, alternate dev ports and occupied user dev ports. These failures were explicit, asserted and are recorded in the JSON report. Git reported LF→CRLF conversion warnings for the edited skill Markdown files. No package installation occurred.

## Artifact

`releases/kafka-city-skill-v0.3.0.zip` — 340112 bytes,32 entries (including manifest), SHA256 `7b1d371487ee70b00966f0219f047b0f9dbf75a6a66d61a1de8152e27418f742`. Local artifact until committed/pushed; README preserves the previously published v0.2.0 download separately. No commits/pushes were requested or made for this task.

## Independent check correction — 2026-10-13

The independent installed-skill pass found an actual interface mismatch: startup printed only the full `/api/v1/map` `apiUrl`, but the uploader requires a base URL without a path. Added explicit `apiBaseUrl` to start/status summaries, preserved endpoint `apiUrl`, and updated SKILL.md/operation/API references to use that exact printed field and `tokenFile`.

Rebuilt v0.3.0 and reran the source/extracted lifecycle checks. Both upload tests now consume the **actual printed** `apiBaseUrl` and `tokenFile`; accepted snapshots were compared with the exact synthetic inputs through real HTTP. Build, skill validation and all lifecycle checks passed. One rerun initially failed because the check began before packaging completed and read the prior ZIP; corrected the sequencing, waited for successful build completion and reran. No current user services or UI were changed. Root will refresh the installed bundle and its managed dev supervisor so the live status exposes the new field.

Short handoff: **Use $kafka-city (or read its SKILL.md). Start the map, connect my microservices/Kafka through the available monitoring/configuration sources, and verify the live data. Keep a sustained collector in my workspace; report missing mappings/metrics without inventing them.**

Branch `codex/kafka-city`; discussion `discussions/kafka-city`; task `discussions/kafka-city/task.md`. Windows/Node20.19; source Vite5173/API8787. Local ingestion token is read from the selected data directory or KAFKA_CITY_INGEST_TOKEN; Kafka/cloud credentials are not stored in this product.
