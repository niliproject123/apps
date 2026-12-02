# Kafka City prototype

## Automatic demo placement and compact startup layout — 2026-10-29

Removed all fixed service coordinates from the default Demo. Every demo preset now has empty placement/routing overrides and describes topology, measurements and visual encoding; the layout algorithm supplies the actual campus, dock and road positions. Vehicle mix also explicitly requests automatic layout when adding Returns/Support and their subscriptions. Explicit manual placement remains available in configuration.

The reported inventory-returns startup failure arose while Vehicle mix inherited the fixed seven-service demo coordinates and added two services. That selected the strict manual-routing path and threw during scenarioRuntime module import, before worker preparation could run. Startup now prepares the selected scenario in the layout worker, publishes its accepted model before loading the renderer, and displays calculation progress. The runtime consumes that model and remembers accepted coordinates for configuration/map interactions. Direct module consumers can still construct the explicit default model. Invalid scenarios continue to display the startup error; no other scenario is substituted.

Automatic layout starts at measured base clearances, increases spacing by 25% until all roads fit (bounded at 4x), then performs up to six refinements between the last rejected and accepted spacing, with a 0.01 scale stopping threshold. It retains a fully routed successful candidate and keeps all road-width, driveway, bend and crossing checks. This finds a compact valid layout within the search family, not a proven global distance minimum. Worker cache policy version is now 2, so old spacing results are recalculated once. The older bundled large-city geometry is not selected by the new policy; its first load computes/caches a new layout in the worker.

Verification: final TypeScript and production skill packaging passed. No runtime/browser/unit tests, mocks or synthetic traffic used for verification, following the TypeScript-only restriction; actual Vehicle mix routing remains runtime-unverified. No packages installed or upgraded. Initial filename lookups referenced absent index/bootstrap/bridge files; actual startup.ts, scenarioRuntime.ts, mapLayout.ts and bridgePlanning.ts were inspected. All changed files remain under 600 lines. Built skill v0.3.6 (347480 bytes, 32 ZIP entries); verified ZIP integrity and all bundled hashes, then refreshed the installed Codex skill and verified all 31 installed manifest files. Archive SHA-256: 637dcc98f17d5415acc77c6762455a49647f2d4d27670f888266c57e7bc3ee11. The other session's separate copied bundle remains untouched and needs v0.3.6/reload. The previously reported Vite 6.4.3 dependency vulnerability remains outstanding. Changes are uncommitted.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / locked Vite 6.4.3; configured Vite port 5173; credentials unchanged, no Kafka/cloud credentials supplied.

## Missing e-bike sprite cache — 2026-10-29

Fixed a cache coverage gap: initial artwork generation depended on capped moving/queue allocations, while the simulation could allocate vehicles to other topics later. Measurement-only/demo edits could also introduce a new vehicle class without rebuilding the map. The renderer previously requested that uncached class and stopped with Missing cached vehicle ebike.

Initial preparation and memory preflight now share one request list covering every active partition, including topics initially hidden by density caps. A persistent vehicle sprite store prepares later classes on demand, deduplicates sheets by class/topic paint, serializes worker generation and decoding, and registers every orientation and waiting state. Actual in-flight vehicles supply subsequent requests, including tractor/trailer parts. Existing sheets remain available while earlier trips finish. Pending sheets reserve bytes against the existing 160 MiB active asset budget; actual decoded allocations are checked and reported through assetBytes.

The Canvas renderer waits for required vehicle artwork and shows Preparing vehicle sprites while it loads. Simulation time/positions continue without a reset. Paused maps keep repainting until loading completes. Worker, decoding and allocation failures still surface as explicit render errors. Static roads, tiles and buildings are reused rather than rebuilt after traffic class changes; live mode no longer preloads every class for every topic.

Verification: TypeScript and production skill build passed. No runtime/browser/unit tests, mock data or synthetic traffic used, following the TypeScript-only restriction. No packages installed or upgraded. All changed source files remain under 600 lines. Built skill v0.3.5 (346525 bytes, 32 ZIP entries); refreshed the installed Codex skill after verifying the existing manifest, then verified all 31 installed file hashes. Archive SHA-256: cf0652a70da1ba241d80c82d6567700820f21b22dd8459ddec80c125fd488258. The other session's separate copied bundle remains untouched and needs the new bundle/reload. The previously reported Vite 6.4.3 vulnerability remains outstanding. Changes are uncommitted.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / locked Vite 6.4.3; configured Vite port 5173; credentials unchanged, no Kafka/cloud credentials supplied.

## Zoom alignment and dock lane direction — 2026-10-25

Traffic is temporarily hidden while wheel zoom is active (160 ms settling period), during animated camera movement, or until the complete static ground is painted with the current camera transform and viewport size. Camera stamps prevent current-position vehicles being drawn over an older cached ground image during tile loading or panning. The simulation continues normally while hidden; paused views still repaint until traffic can reappear. Broker rendering and existing map controls retain their foreground layer. data-traffic-hidden exposes the current rendering state without changing observations.

Replaced quadratic bend sampling with circular arcs so inner lane offsets do not inherit the quadratic's tighter midpoint curvature. Collinear graph split points are removed before rounding, and first/last approaches use their actual available straight length rather than reserving half for a nonexistent adjacent bend. The existing width and clearance settings remain in place.

Added shared trafficLanePaths for simulation, linked trailers, partition picking, elevated hover lines and direction arrows. Dock lane-to-bay order reverses appropriately for front-wall departures and side-wall arrivals. Multi-topic terminal lanes select their nearest physical bays. Vehicles remain straight through the 28-unit apron and taper laterally only in the 32-unit driveway, with tangent-aligned entry/exit, instead of joining gate points with a diagonal segment. Cached bridge travel now uses that same complete lane path in simulation and hover rendering.

Verification: final standalone TypeScript check passed after the driveway taper edit; production skill packaging passed. Built v0.3.4 (345920 bytes, 32 ZIP entries), verified its ZIP/file hashes and refreshed the installed Codex skill; all 31 manifest files verified. Archive SHA-256: 0552f32dec76a66836d59f2a3021217438af44adb7a7266fcd84325543a2e67f. The other session's separate copied bundle remains untouched and must be updated/reloaded. Changes remain uncommitted. No runtime/browser/unit tests, mocks or synthetic traffic were used in this iteration, following the TypeScript-only restriction. Initial source lookups referenced absent routing/terminal filenames and literal Windows glob paths; the actual implementations were located and inspected in laneGeometry.ts, shortestRoad.ts, roadPathSearch.ts, topicNetwork.ts and terminalConnection.ts. No dependencies installed or upgraded in this iteration; the previously reported high-severity Vite 6.4.3 dependency issue remains outstanding.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / locked Vite 6.4.3; configured Vite port 5173; credentials unchanged, no Kafka/cloud credentials supplied.

## Scooter ordering and angle-correct wheels — 2026-10-25

Corrected low-traffic order: stand-up scooter = 1 message, up to 1 msg/s per partition; e-bike = 5 messages, above 1 and up to 10 msg/s, within the car threshold. Scooter artwork scales to 78% so its silhouette is smaller than the bicycle. Updated legend/gallery order, class lengths, visual settings, collector documentation and existing test expectations together. Existing departure accumulation and travel speed are retained.

The angle bug came from drawing wheels at a fixed positive side offset and placing wheel faces over the body for every rotation. Added a shared projected wheel with physical tire thickness and a wheel face in the vehicle's rotated vertical plane. The visible side is selected from the camera direction: far wheels render before the body, near wheels after it, with offsets based on each vehicle's actual width and axle positions. Two-wheelers use the same projected wheel. This removes the fixed screen-facing pale wheel circles on the hidden body side. Artwork remains worker-rasterized into the existing 32-direction atlas.

Verification: TypeScript and production skill packaging passed. Built v0.3.3 (345440 bytes, 32 ZIP entries) and refreshed the installed Codex skill; all 31 manifest files passed hash checks. Archive SHA-256: 668bb6dccc5c2782d3290bf3437be543d995100c4d3f739e64604f693a9d0a9d. The other session's separate copied bundle remains untouched and must be updated to use this version. Changes are uncommitted. No browser/runtime tests or synthetic data used for this iteration, following the TypeScript-only restriction. Existing focused traffic test expectations were updated for the swapped classes, not executed. Initial packaging failed because node_modules/typescript/bin/tsc was missing; npm ci restored the lockfile dependencies. npm audit reports one high-severity vulnerable dependency, Vite 6.4.3, covering five advisories including GHSA-587h-7wmj-h5pm. Its update remains outstanding; dependency versions were not changed. Existing installed skill v0.3.2 passed verification of all 31 manifest file hashes before refresh.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / locked Vite 6.4.3; configured Vite port 5173; credentials unchanged, no Kafka/cloud credentials supplied.

## Standing electric scooter — 2026-10-18

Changed the scooter artwork to a street-style stand-up electric scooter: thin low deck, small wheels, tall steering stem and crossbar, and an upright rider with both feet on the deck. Removed the scooter's seated pose and rear cargo box; retained topic paint, neutral trim and waiting markers. The bicycle keeps its existing seated rider. Shared artwork updates map sprites and legend/config previews together, across all 32 cached directions.

Verification: TypeScript and the production skill build passed. No browser/runtime tests, mocks, synthetic observations or package installations were used for this visual change. Built skill v0.3.2 and refreshed the installed Codex copy after checking existing manifest hashes; all new installed files were hash-verified. The other session's private copied bundle remains untouched and needs the new version. Changes remain uncommitted. Bundle SHA-256: f0580d484796eef272289196ea6842877d5bb2dcb2f2c83f861dbd6765e42b65. A compiler-process diagnostic ran after TypeScript had exited and reported that PID absent; the completed build then confirmed success.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / Vite 6.4.3; Vite 5173; ingestion credentials unchanged, no Kafka/cloud credentials supplied.

## Low-rate traffic and live-snapshot continuity — 2026-10-18

Measurement snapshots update the existing simulation rather than recreating it. Each departing vehicle retains its identity, class and distance along its cached lane, including linked trailers and bridge elevation. Travel speed is 72 map units per simulated second; throughput controls future departures and message batches. E-bikes carry 1 message at up to 1 msg/s per partition; scooters carry 5 at up to 10 msg/s, within the existing car threshold. Larger configured classes remain unchanged. Fractional messages accumulate between snapshots. Zero or unavailable rates stop new departures, while active trips finish at their receiving bays. Existing total/topic/partition caps and spacing apply; saturated traffic keeps a bounded pending batch rather than an unbounded vehicle backlog. Multiple producers split the topic rate per receiving group; fan-out groups each receive the topic traffic.

Added reusable rounded two-wheel artwork with topic paint, neutral details, riders and waiting markers, using the existing worker-generated 32-orientation raster atlas. Live maps prepare all classes so a rate change can display a new type while old types finish. The asset-memory estimate includes both new sprites. Legend and visual settings explain the smaller vehicles; the existing scenario JSON schema remains compatible.

Verification: TypeScript and production packaging passed. tools/check-low-traffic.mjs executes actual encoding, applyMeasurements, accepted road/bridge geometry and CitySimulation. Checks cover 0.1 msg/s departures after 10 seconds across a measurement update, 3 msg/s scooters, persistent IDs/distance/classes, rate-zero completion at physical receiving gates, articulated chain spacing, queue updates and global/topic/partition caps under 10,000,000 msg/s per partition. Maximum moving population in that high-rate fixture was 118. tools/check-traffic-browser.mjs runs the actual built application, workers, Node API, HTTP/SSE and Chromium on an isolated temporary server: three five-second snapshots preserve the Canvas instance and monotonic simulation time, smaller sprites render, changed rates introduce cars, and null measurements remain accepted. Final browser errors/warnings: zero. Evidence: low-traffic-browser.json and low-traffic.png.

Test data was explicitly synthetic: built-in seven-service topology with rates 0, 0.1, 3 and 10,000,000 msg/s per partition and edited lag; browser fixture with two services/two topics at 0.1, 3 and 20 msg/s per partition, then null, with zero lag. No modules, geometry, HTTP or browser behavior were mocked; no real Kafka was accessed and no packages installed. Initial browser verification failed on an exact-text legend locator that included nested range text; corrected it to the actual item title and reran successfully. Source lookups for vehicleAtlas.ts, useLiveMap.ts and LivePanel.tsx failed; the actual atlas is vehicleAtlas.tsx and live updates are in main.tsx/useLiveConnection.ts. Two documentation/package patch contexts failed without changing files and were corrected. Git reported LF-to-CRLF conversion warnings for edited text.

Built releases/kafka-city-skill-v0.3.1.zip (344429 bytes, 32 ZIP entries). SHA-256: 1e9ed638da7c516a13d695e2f27c93a6bb68c23faa30bea346f953621f0a7c02. Verified every previous installed manifest file before replacement, then verified all 31 new manifest files at C:\Users\USER\.codex\skills\kafka-city. This includes the prior source-only inspector navigation, broker hover and node ground changes. Another session's private copied bundle at C:\dev\kafka-city-demo\skill-bundle remains untouched; that session must update its copy/reload to use v0.3.1. Changes remain uncommitted.

The old source supervisor status failed with an unreachable control endpoint. Vite was not listening; API port 8787 belonged to the other session's Kafka demo (PID 28692), so no API or real observations were changed. Started source Vite separately, hidden, PID 21004; HTTP on 5173 returns 200 and its startup error log is empty. Source Vite uses the existing 8787 API proxy. Stale source runtime.json was preserved; managed status for that old ownership record still needs operator reconciliation before managed source startup can replace it.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / Vite 6.4.3; Vite 5173, existing other-session API 8787; ingestion credentials unchanged and never printed; Kafka/cloud credentials none supplied.

## Inspector history, broker hover and node ground — 2026-10-13

Added shared Back/Forward controls to item and Cluster inspectors. Visits include service/topic/terminal/gate/broker/partition identity and originating Application/Cluster view. Going back then selecting another item replaces forward history; repeated visits to the same item do not duplicate entries. History is bounded to 80 visits, prunes removed topology items, and clears for a replaced map. Closing an inspector hides it without reopening old application tabs. Legacy SelectionPanel passes the same required navigation interface.

Broker bodies, replica yards and signs smoothly enlarge to 135% while hovered. Picking applies the inverse of the same transform, including physical cartridge outlines; enlarged brokers draw last and retain their original ground hit area to keep hover stable. Leaving the node restores its size, and switching world views clears stale hover state. Magnification reuses cached rasters and does not generate new application-map tile variants. Every broker now has its own rounded 2:1 isometric grass island, visible soil sides, an edge path and small shrubs under the existing paved storage yard. Sprite bounds/budget accounting include this extra ground.

Verification: final npx tsc --noEmit passed. Initial TypeScript check found the legacy SelectionPanel missing the new navigation prop; its interface/call were updated before the passing check. No browser/runtime tests, test fixtures, mocks or package installations were used for this iteration. Current Vite source is updated; the portable ZIP/installed compiled skill was not rebuilt. All changed files remain under 600 lines; changes are uncommitted.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / Vite 6.4.3; Vite 5173, API 8787; local ingestion .kafka-city/access-token.txt and private runtime ownership .kafka-city/runtime.json; Kafka/cloud credentials none.

## Vite startup, usability review and usable skill — 2026-10-12

Started Vite/API at 5173/8787 from C:\dev\skills\kafka-city. The user explicitly authorized two agents: ux_review examined the actual UI; skill_setup created and validated the portable skill/lifecycle interface. Prior TypeScript-only restriction was superseded for the requested UI review and skill startup checks; no real Kafka/Docker/cloud system was provisioned.

Usability report: ux-review-2026-10-12.md plus six screenshots. Actual Chromium/IAB interactions at 1280×720 confirmed filters, sign/gauge modes, service and replica selection, bridge lane highlights, pan/zoom, pause/reset, large preset and live-empty instructions. Findings: searchable topic/service selection is needed for 50-checkbox large presets; Escape does not dismiss overlays; the fixed legend obscures map content; Application partition clicks prioritize placement metadata over traffic values; map objects lack keyboard navigation/zoom controls. These findings were reviewed, not silently implemented as an unrelated UI redesign. Browser warnings/errors were absent in the recorded app checks. Data was built-in synthetic demo/large-city topology, traffic, lag and placement; actual UI/API requests were not mocked.

Skill v0.3.0: own-process background start/status/stop, bounded readiness, preserved token/snapshot state, fixed source dev ports matching Vite proxy/origin rules, portable single-server map/API with selectable port, explicit errors and logs, and a shared-validator snapshot publisher. SKILL.md routes to operation commands and provider-independent collector interfaces for Kafka APIs, Prometheus, AWS and application configuration/instrumentation. No invented service relationships, measurements, leaders or ISR; the using session establishes actual evidence and implements a sustained collector in its own workspace. The skill was installed at C:\Users\USER\.codex\skills\kafka-city for discovery by new sessions. All 31 manifest files were hash-verified; no existing installed skill was overwritten initially, and the correction refresh rejected any locally changed manifest files before updating.

Final artifact: releases/kafka-city-skill-v0.3.0.zip, 340112 bytes, 32 ZIP entries, SHA256 7b1d371487ee70b00966f0219f047b0f9dbf75a6a66d61a1de8152e27418f742. Package TypeScript/Vite build, skill validation, source/extracted runtime lifecycle and actual validator/HTTP/persistence tests passed. Synthetic test data: two-service/one-topic/one-group topology, production/consumption rates and offset lag from tools/live-fixture.mjs; no process/HTTP/filesystem mocks and no real-source integration. Rejection checks covered duplicate startup, sequence conflicts, negative measurements, corrupt saved state, unrelated occupied ports, unsupported dev ports and unexpected child exit. No packages were installed. Details: skill-setup-2026-10-12.md and skill-runtime-check-2026-10-12.json.

Independent installed-skill check: ux_review used an isolated temporary caller workspace and port 8893, with no topology/metric uploads. Actual start/status, empty health/map, instructions, HTML/assets and owned shutdown passed. Its browser surface was unavailable, so no second rendered-page claim is made. It found that the printed snapshot URL was unsuitable for publisher --url; skill_setup added apiBaseUrl and verified synthetic uploads using that actual printed field in source and extracted runtimes. Report: skill-forward-check-2026-10-12.md. Temporary runtime was stopped; its empty data/log directory remains for inspection.

Errors disclosed/resolved: UI review setup had no existing tab, rejected a visible subagent tab and then used a hidden tab; two guessed source filenames were corrected. Skill authoring had a rejected single-line package patch, a test regex spacing mismatch and a lifecycle check started against the previous ZIP before packaging finished; corrected and rerun in dependency order. The independent second browser check remained unavailable and was documented. Git emitted LF/CRLF warnings. Root's first install refresh count output showed per-property counts; corrected final count was 31. No source/app error was dismissed as acceptable.

Final running dev instance is managed via node skills/kafka-city/scripts/manage.mjs status|stop --data C:\dev\skills\kafka-city\.kafka-city. Supervisor PID 7740, API PID 7904 on 8787, Vite PID 19140 on 5173. Startup/status are ready and expose apiBaseUrl=http://127.0.0.1:8787 and apiUrl=http://127.0.0.1:8787/api/v1/map. Existing token and snapshot existence/content hashes were checked and preserved across the two managed handoffs. Runtime/API/Vite error logs were empty in final checks. Source, guides and ZIP remain uncommitted/unpushed; previously published v0.2.0 remains separate.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; Vite 5173, API 8787; ingestion credential .kafka-city/access-token.txt and private supervisor .kafka-city/runtime.json; Kafka/cloud credentials none.

## Relocation and connecting-session instructions — 2026-10-11

Moved the project contents from C:\Users\USER\OneDrive\Documents\ChatGPT\code to C:\dev\skills\kafka-city. C:\dev\skills already contains the separate feat/scenario-video skills checkout; its tracked files and branch were preserved. Its local .git/info/exclude now excludes /kafka-city/ to prevent accidental addition of the nested standalone checkout. Kafka City's Git history/origin/codex/kafka-city branch, all uncommitted edits, node_modules, dist, released bundles, local ingestion token and saved-state directory were preserved. The old location contains only an empty root and empty .git directory; Windows holds that location open.

Added START-APP.md (development and standalone startup, ports, local data/token locations, installation/startup failures) and API-INTEGRATION.md (short session handoff, endpoint/auth contract, complete illustrative snapshot, available-provider collection, service/group mapping, unknown measurements/placement, sequence/time/failure rules, limits, upload and actual-source verification). Updated README links and stale Cluster View descriptions in README and the extended API-served collector contract. No Kafka/cloud credentials were printed or transferred into source files. The JSON in the guide is explicitly synthetic documentation, not test data or an observed cluster.

Relocation errors: Windows refused to move the open root directory. Moving contents then reported a hidden-directory error after transferring Git metadata. An attempted empty-destination cleanup command was rejected by automatic approval review with 'blocked by policy' and did not execute. A subsequent safety check refused to touch the nonempty destination .git. Inspection confirmed that Git metadata was complete at the destination and empty at the source, so remaining project contents were moved with native PowerShell, checked absolute paths, collision rejection and hidden-file handling, without deleting any Git data. The obsolete empty directories were retained.

Restarted the existing product/API and Vite from the new directory, hidden in background: API PID 5148 on 127.0.0.1:8787; Vite PID 37508 on 127.0.0.1:5173. Logs: .vite-logs/relocated-api.log, relocated-api-error.log, relocated-vite.log, relocated-vite-error.log. Both error logs were empty; Vite explicitly re-optimized dependencies for its moved configuration. The product still serves the previously built dist; development on 5173 uses current source, and START-APP.md requires rebuilding for updated standalone visuals.

Verification: npx tsc --noEmit passed from the new checkout. Confirmed Git root/branch/origin/status, instruction file sizes (64/111 lines), listening process ownership and startup logs. No browser/end-to-end tests, mocked data or package installations. An earlier source lookup for nonexistent server/snapshotStore.mjs failed; persistence was read from actual server/mapServer.mjs. Changes remain uncommitted; no push or release rebuild requested.

Branch codex/kafka-city; discussion C:\dev\skills\kafka-city\discussions\kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; Vite 5173, product/API 8787; ingestion credential C:\dev\skills\kafka-city\.kafka-city\access-token.txt; Kafka/cloud credentials none.

## Distant arrow size adjustment — 2026-10-11

Increased distant topic/partition arrow size and stroke by up to 25%, using a 0.48 sizing floor instead of 0.6. Arrows still shrink with zoom; close-view sizes and arrow counts are unchanged. Verification: npx tsc --noEmit; no runtime tests or mocked data.

## Cluster View: physical partition placement — 2026-10-11

Supersedes the physical-flow iteration below. Removed the cross-city producer/leader/consumer cables, all relationship links, floating role/ISR detail labels, write/read inspector rows and Fit partition flow control. Cluster View now emphasizes broker storage yards and actual partition copies. Every replica has a larger rounded 40×42 cartridge with shell ribs, latch, topic color and physical partition stamp. Leader flags remain factual; outside-ISR cartridges remain visible and neutral/desaturated. All actual copies remain visible in overview instead of collapsing into topic counters. Topic/partition selection dims unrelated copies without changing module positions. Picking uses each cartridge's projected physical outline; clicked broker/role/ISR remains inspectable.

Rack/AZ groups retain paths and shrubs with staggered buildings and roomier yards. Each broker's yard and cached image fit its actual contents; total sprite allocation is checked against the existing 64 MiB guard. Entering Cluster View smoothly frames the Broker District over 650 ms with a margin of application context. Returning to Application View smoothly restores its previous camera; selection is retained. Pointer/zoom input interrupts the move. Selected background topic/partition lines are faint and topic-colored, without traffic arrows in Cluster View. Application hover arrow counts and zoom sizing remain unchanged. The placement inspector is narrower with a bounded scroll area; controls retain only broker picking, centering, coverage and the small flag/ISR key.

Verification: npx tsc --noEmit passed after final edits. No mocked data, browser/runtime/build tests, or package installations. Live leader/replica/ISR state continues to come solely from ScenarioConfig; missing state remains Unknown. Source edits are uncommitted and the published ZIP is unchanged. Git emits LF-to-CRLF conversion warnings for changed text files.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / Vite 6.4.3; Vite 5173, product/API 8787; ingestion credential .kafka-city/access-token.txt; Kafka/cloud credentials none.

## Topic arrow size at distant zoom — 2026-10-11

Topic and selected-partition direction markers now cap their world-space footprint below 0.6 screen pixels per world unit, making their length, width and stroke shrink with roads when zooming out. Close-view sizes, arrow counts and lane/bridge highlights retain their existing behavior. Verification: npx tsc --noEmit; no runtime tests or mocked data.

## Selected physical partition flow — 2026-10-11

Replaced equal lane-to-every-replica cables with selected-state, directed write paths from producer bays/partition lane entrances to the reported leader, read paths from that leader to each receiving lane/consumer-group bay, and thinner dashed leader-to-follower replication links. Endpoints reuse the actual lane, bridge and terminal geometry; connections are cached by scenario/physical-state revision and selection, with duplicate producer/group links removed. No detailed links appear in overview, whole-topic or broker selection. Missing leaders remain Unknown and suppress physical paths; no placement is inferred from positions. Existing orders/P2 remains leader Broker 2, replicas/ISR Brokers 1, 2 and 5.

Broker infrastructure now occupies a dedicated area beyond the application's northern road/campus extent. Rack/AZ pads have staggered broker positions, walking paths and small shrubs. Unrelated brokers/modules are subdued; the selected leader has a topic-colored border. Replica clicks retain the specific broker and show its role/ISR; broker inspection lists selectable stored partitions. Cluster picking also reaches underlying topic roads/partition lanes and service terminals. Application saturation/opacity is reduced only slightly; relevant vehicles stay prominent. First Cluster entry frames the application and infrastructure together; Center brokers and Fit partition flow are explicit camera controls, and pan bounds include the district.

Verification: npx tsc --noEmit passed after final source edits. No browser/runtime/build tests performed, no mocked data, and no packages installed. Existing demo data is illustrative, not collected Kafka state. Source lookup errors from unsupported Windows wildcard paths and incorrect filenames were corrected; no source changes were made by those failed reads. Git reports LF-to-CRLF conversion warnings for changed text files. Existing hover-arrow restoration is retained. These changes are in the source working tree; the previously published ZIP is unchanged.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / Vite 6.4.3; Vite 5173, product/API 8787; ingestion credential .kafka-city/access-token.txt; Kafka/cloud credentials none.

## Topic hover arrow density — 2026-10-11

Restored topic hover to the previous topic-level direction generator, which deduplicates markers on shared road sections. Clicking still selects individual partition lanes. Verification: npx tsc --noEmit passed; no mocked data or runtime tests used.

## Broker and replica layer — 2026-10-10

Added APPLICATION / CLUSTER modes without changing the application road layout or resetting its camera/selection on mode switches. Cluster overlays a subdued map with a separate isometric Broker District, neutral data-center buildings, rack/AZ grouping, dedicated sign anchors and cached topic-colored replica modules. Flags indicate leaders; followers retain normal topic colors; existing replicas outside ISR are neutrally dimmed. Unknown ISR uses a question mark. Dense brokers use explicit topic-count modules, resolving partition selection to exact copies. Only selected partitions draw restrained lane-to-replica links. Center brokers is an explicit camera action for large maps.

Physical lane picking, highlights and directional arrows use the same directed paths and ramp/deck heights as vehicle travel. Straight sections retain endpoints instead of dense uniform sampling. Broker hit areas follow projected building geometry; the selected campus outline follows the same isometric projection. Small factual inspectors show broker/rack/AZ, known replica/leader counts, or a partition's actual leader/replica/ISR sets and RF. No replication-health judgments or recommendations were added. Demo tools have a guided CLUSTER editor for brokers and partition placement; normal live mode remains read-only.

ScenarioConfig supports optional cluster brokers and topic RF/partition placement records. Shared strict validation checks identities, references, bounds, leader membership and ISR subsets. Explicit placements are preserved exactly, including partial coverage and unknown leader/ISR. Missing live placement never receives generated copies. Demo-only automatic placement is deterministic, topic-dependent and rack/AZ-aware; the exact orders P0–P3 example is retained, and payments/P0 has an existing outside-ISR replica. Physical state is excluded from application geometry keys. Live placement and storage-only demo edits reuse accepted roads, canvas, camera and vehicle sprites. Broker sprites have a separate explicit 64 MiB budget; failures are visible.

Updated the collector contract and reusable skill instructions, packaged releases/kafka-city-skill-v0.2.0.zip (26 archive entries, 326226 bytes), and retained the earlier release. The archive includes the shared broker validator and requires only Node 20.19+. No packages were installed. The local product/API was restarted on 8787 using the existing data/token directory; health reports no stored snapshot. Vite remains on 5173.

Verification: TypeScript and production build passed. Existing ingestion checks passed. tools/check-cluster.mjs verifies exact explicit/demo state, deterministic rack-aware placement, distribution across all five brokers for single-partition topics, missing/partial live state, layout-key independence, strict reference/ISR validation, unknown fields and actual authenticated ingestion/restart persistence. Chromium checks verify a physical P2 click, three exact replica links/leader/ISR, a panned camera retained through view switches, whole-topic selection without links, physical broker clicking, neutral outside-ISR presence, guided editing, in-place live leader/ISR updates, absent placement and explicit centering. All eight actual presets derived successfully. The large-city browser check passed 15 services, 35 topics, 47 bridges, 105 replicas, all five brokers populated, pan/zoom, cache budgets, repeated load, saved-layout reuse and cancellation. The extracted final ZIP passed integrity/hash/private-file exclusion, portable startup, HTTP/static delivery, compiled workers, live ingestion and broker UI checks. Final browser/server errors and warnings: zero. Skill validation passed; changed text files remain below 600 lines.

Mocked data: explicitly synthetic collector topology, measurements and physical placements; built-in simulated demo/preset configurations and edited copies. Tests use actual application modules, workers, Chromium, Canvas, HTTP/SSE, filesystem persistence and the extracted standalone runtime. The source browser test redirects its HTTP/SSE destination to an isolated real server; no observations were uploaded to the user's local data directory. No real Kafka/Prometheus/AWS deployment or other operating system was tested. Artifacts: cluster-check.json, cluster-browser.json, cluster-overview.png, cluster-partition.png, cluster-isr.png, large-city-cluster.png, large-city-browser.json, skill-bundle-check.json and skill-cluster.png.

Resolved iteration errors: one atomic patch failed to match a compact line and made no changes; a Windows wildcard search failed; AGENTS.md was absent, so the user-supplied instructions were followed. TypeScript exposed nullable-placement inference and legacy selection narrowing. A full scene reload could clear a new broker selection during a demo storage edit; these edits now update in place. Test status text and an encoding-sensitive selector edit caused timeouts; corrected and verified. The older large-hover check expected topic rather than partition hits; updated for the new behavior. A new broker-distribution report record lacked the expected data wrapper and caused a test TypeError; corrected and rerun successfully. Visual inspection exposed identical placements for single-partition topics; topic-dependent generation now populates all five brokers. Git reports LF-to-CRLF warnings for text files.

Final measured large run: cold application 6.29 seconds, repeated application 690 ms, steady overview draw mean 6.06 ms/frame interval 16.67 ms, centered Cluster draw mean 1.97 ms; broker sprite allocation 8.66 MB. These are local observations, not hardware-independent performance guarantees; cold preparation still has brief stalls. Application tile/asset budgets remain 96/160 MiB plus the separate broker budget and viewport staging canvas.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; Vite 5173, standalone/API 8787; local ingestion credential .kafka-city/access-token.txt; Kafka/cloud credentials none.

## Downloadable skill bundle — 2026-10-09

Packaged Kafka City as a reusable downloadable skill/product. Source instructions are in skills/kafka-city/SKILL.md with Codex UI metadata, install/run README and a portable launcher. npm run package:skill checks TypeScript, builds the frontend and emits releases/kafka-city-skill-v0.1.0.zip plus a SHA-256 file. The artifact contains the complete skill, collector contract, Docker handoff, compiled map/workers, dependency-free Node server, React/react-dom/scheduler licenses and a per-file SHA-256 manifest. It excludes node_modules, Git history, credentials, saved observations and machine-specific collectors. The source skill folder is a packaging input; users install the complete extracted ZIP, not the source-only folder.

Users need Node 20.19+, then run node scripts/run.mjs from the extracted folder. No npm install, Vite or Kafka SDK is needed for the downloaded runtime. Map and API share one loopback port (8787 default); --port and --data customize port/storage. Environment settings remain supported. npm start runs the same standalone product from a built source checkout. Static serving preserves exact application files/MIME types, denies traversal and never substitutes the HTML page for a missing file. The API accepts its actual same-origin loopback URLs as well as development Vite origins. Collector instructions are served at /api/v1/instructions so the built product's setup link works without Vite/project directories.

The skill tells the using session to choose available authorized sources, establish evidence-based topology, create the collector in the user's workspace, preserve measurement units/provenance/unknown values and verify real observations. It does not claim a direct Kafka API requirement or automatically create infrastructure. Installing into this user's skill directory was not requested and was not performed. No agents or external sessions were started or messaged.

Verification: npm run package:skill passed TypeScript and Vite production build; the skill-creator quick_validate.py reports Skill is valid. tools/check-skill-bundle.mjs checked ZIP integrity, normalized safe paths, manifest hashes/private-file exclusion, CLI help/invalid-port rejection, launcher startup from a separate user workspace with custom port/data and no npm installation, static/MIME delivery, same-origin contract access, traversal denial, live waiting mode, all three compiled workers, actual map generation and live collector updates. Final browser and server errors/warnings: zero. Artifacts: skill-bundle-check.json and skill-bundle.png. The first archive path builder inserted redundant leading separators; corrected before the extracted-artifact checks and regenerated the bundle.

Mocked data: explicitly synthetic topology/metrics from tools/live-fixture.mjs; real extracted ZIP, child Node process, local files, HTTP server, Chromium, compiled frontend and workers. No real Kafka/Prometheus/AWS connection or macOS/Linux runtime test was performed. No packages were installed; existing Node dependencies and Python/Playwright were used for packaging validation. Large-map performance/topology limits are retained and documented. Git may report LF-to-CRLF conversions for edited/new text files.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; development Vite 5173, default product/API 8787, bundle check used an isolated temporary port/data directory; ingestion token in chosen data directory; Kafka/cloud credentials none.

## Live ingestion and view controls — 2026-10-08

The user requested a minimal provider-independent ingestion API and setup instructions for a session with access to real Kafka, plus filters, sign/gauge visibility and current-value inspection. The baseline was clean at 1d6dc03 and git push reported everything up to date before implementation. No agents were spawned and no packages were installed. Existing files were patched rather than completely rewritten; source, tools and documentation remain under 600 lines.

Added a dependency-free Node HTTP server on 127.0.0.1:8787, shared version-1 snapshot validation, authenticated PUT /api/v1/map, local GET map/health and SSE updates. Snapshot writes are serialized, atomically persisted, scoped to one cluster, limited to 1 MiB and checked for references, measurement units/types, monotonic sequence and observation times. Null means unknown. Authentication, malformed payload, unsupported topology, sequence conflicts, corrupt persistence and internal failures are explicit errors. The generated token is retained in ignored .kafka-city/access-token.txt; Kafka/cloud credentials are not stored in the map. Read access is local, without viewer authentication; production deployment needs a secured same-origin gateway. Vite now proxies /api and uses strict port 5173.

Live mode is opt-in through Connect live or /?live=1. It never substitutes demo data when the collector fails. Connection/collection failures, unknown values and a 30-second freshness threshold are visible. The collector sends complete topology and metric snapshots; browser layout errors remain distinct from API acceptance. Measurement-only updates retain accepted geometry, sprite caches and camera, while traffic and gauges update. All supported vehicle silhouettes are prepared in live mode so rate changes cannot request missing sprites. Live topic colors remain stable as topics are added, choosing unused palette colors when possible. Vehicle size remains a throughput visualization; measured average bytes appear in the inspector, not vehicle encoding.

View controls independently filter topics/services and choose Automatic/Always/Hidden service signs, topic signs and lag gauges. Filters retain layout and dim unrelated infrastructure; selected topic/service criteria intersect and include connected participants. Gauges now render as anchored HTML boards with matching inner fill and status-colored outer boards, outside static building sprites. Hover/selection can reveal automatic gauges at overview zoom. Cached filter transitions keep the last complete frame visible with an explicit preparation message until the new sections are ready. The inspector shows current values, sources where applicable, timestamp and sequence. Demo test configuration is collapsed; it is absent in live mode. General demo configuration is tucked under Demo tools.

Documentation: collector-setup.md defines the contract, sources, provenance, auth, scope, missing data, limits and startup commands. docker-kafka-handoff.md is the task for the next session to create a real cluster/apps/collector and verify it. No new session was created or messaged. Real Kafka, Prometheus and AWS integration remains unverified. Current topology limits remain 16 services, 64 topics and 128 rendered connections, with all strict layout/road constraints retained.

Verification: npx tsc --noEmit passed; npm run test:ingestion passed actual HTTP/SSE, auth, origin restrictions, null values, rejected invalid/future/stale/oversized/cross-cluster inputs, ordering, serialized writes, restart persistence, corrupt saved-data failure and token reuse. tools/check-live-browser.mjs passed actual Playwright Chromium, Vite proxy, demo filters/signs/gauges, collapsed configuration, live topology, clicked values, automatic focus gauges, vehicle-class changes, canvas/camera identity retention, null suppressing traffic, collection failure, topology expansion, zero consumers, 30-second staleness, disconnection and demo return. Final browser errors/warnings: zero. Evidence: live-browser.json, live-map.png and live-inspector.png.

Mocked data: source topology and measurements in tools/live-fixture.mjs are explicitly synthetic; no external Kafka/Prometheus/AWS was used. The HTTP server, validation, persistence, SSE, Chromium, React application, worker layout and Canvas renderer are real. Large regression uses the actual built-in simulated 15-service/35-topic preset, without mocked implementation modules. No broad legacy unit suite or production build was run.

Large-city regression passed: 15 services, 35 topics, 47 bridges, 140 visible overview units; pan/zoom, hover, pause, reset, reload, saved geometry and cancellation, with zero browser errors/warnings. Tile backing stayed below 96 MiB, active sprites below 160 MiB. This run measured cold application 31.78 seconds, repeat 2.33 seconds, steady overview draw mean 33.22 ms and frame mean 44.72 ms; close draw mean 4.57 ms. Overview performance was below 60 fps in this run and is a remaining limitation; no claim that the prior 60 fps result still applies. A viewport-sized staging canvas adds backing memory outside the tile budget, and GPU/browser copies are not part of those allocation counters.

Iteration errors were resolved/reported: initial lookup for CanvasLabels.tsx failed (actual component CityLabels.tsx); browser test initially matched nested details rather than the outer configuration section; a browser HTTP test used a relative URL without baseURL; the previously running Vite process did not load the newly created proxy configuration, causing a 404 for SSE, and was restarted; a large regression was interrupted by source hot reload and its Configure control was hidden under Demo tools, then rerun after fixing the selector and finishing source edits. Final corresponding checks passed. Git reports LF-to-CRLF conversion warnings. Failure screenshots remain diagnostic artifacts from those failed iterations, not final evidence.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; Vite 5173, ingestion API 8787; ingestion credential in ignored .kafka-city/access-token.txt; Kafka/cloud credentials none.

## Canvas performance renderer

The default world now uses two Canvas 2D elements and no live SVG/world-object DOM nodes. Existing vector artwork is serialized only during startup, decoded to raster sprites, and cached once. The complete static scene is pre-rendered to an offscreen canvas. Camera changes redraw this image once; traffic and highlights draw on the transparent foreground. Ground-depth sorting and destination-out scenery sprites occlude vehicles without per-vehicle scratch canvases. HTML retains HUD, native hover descriptions, and selection panels.

Camera position lives in a ref, with no React render per drag event. Pan is bounded; zoom is limited to 0.65–1.8. Offscreen traffic is culled. Default traffic is capped at 50 orders vehicles and 23 payments vehicles, including queues. Explicit /?stress=200 runs the actual simulation with 200 vehicles for performance checks; the absolute cap is 200.

Chromium in-app preview at 1280×720, 200 visible vehicles: final saved sample averaged 3.24 ms draw time, 6.20 ms p95, 3.95 ms draw time on camera-change frames, and 16.65 ms requestAnimationFrame intervals (~60 fps). These are local preview measurements, not a guarantee for every device. Evidence: canvas-performance.json. The first per-vehicle masking attempt missed the frame budget and was replaced. The sprite generation syntax error and React title serialization errors were fixed; subsequent browser checks captured no warnings/errors.

Browser verified road and gate selection, pause retaining simulation time, pan, zoom to 1.8, culling from 200 to 173 visible vehicles, reset, and playback. Tests execute actual projection, layout, simulation, and canvas hit-testing modules; mocked data: none. The demo data remains intentionally simulated. Screenshot: kafka-city-canvas.jpg. No packages were installed for this change.

Build a React + TypeScript SVG city using deterministic simulated Kafka traffic. Four services, shared four-lane orders infrastructure, two-lane payments infrastructure, physical producer/consumer gates, moving vehicles, and distinct consumer queues. Support selection, pause, speed, pan, and zoom.

No Kafka connection or credentials required. Start: npm run dev -- --port 5173. Validate: npm run build.

Simulation data is intentionally synthetic, as requested. Numeric lag is a fixed illustrative metric; vehicles represent message batches. Queue positions advance on consumption intervals. Logical topology, layout coordinates, simulation, and visual components are separate modules.

Validation: npm install completed with zero vulnerabilities; npm run build passed. Browser verified orders selection, pause/play, animated vehicle transforms, 87 total vehicles, 19 queued vehicles, and no captured console warnings/errors. No test mocks were introduced. Browser viewport inspection used the narrow in-app preview; full desktop performance and pan/zoom have not been measured automatically.

Environment: Windows PowerShell, Node 20.19.0, npm 10.8.2; Vite bound to 127.0.0.1:5173 with strict port selection. Branch: codex/kafka-city. Credentials: none.

## Isometric rework

### Rounded kids-game artwork

Rounded building footprints are created in ground coordinates and then projected, including curved wall shading and roof trims. Loading bays have arched openings. Vehicle bodies and cabins use the same rounded geometry. Trees now have full shaded leaf canopies, rounded trunks, and 2:1 ground shadows; shrubs and building signs are softer. No new packages or changes to the simulated topology. Screenshot: kafka-city-rounded.jpg.

Built and visually inspected the isolated style area before implementing the full scene. Available at /?style-test; screenshot: style-test.jpg.

The active renderer is CityWorld. All geometry uses project(u,v,height) = (u-v, (u+v)/2-height). Ground coordinates are separate from logical service/topic information. IsoBuilding, IsoGate, IsoRoad, IsoCar, IsoVan, IsoTruck, IsoSemi, IsoTree, and IsoRoadSign share this projection. Vehicles use four directional sprite variants without screen-space rotation. Ground-depth sorting includes moving vehicles, buildings, and trees. Roads have physically separate 4/2 lanes. Embedded bays include dark recesses, frames, lintels, aprons, and short drives. Rooftop details distinguish dispatch, payment, analytics, and notification buildings.

Reworked simulation: 74 total vehicles, five Analytics queue vehicles, fourteen Notification queue vehicles, no persistent Payment queue. Queue units advance to gates and recycle to the tail on deterministic consumption intervals. Simulated batches and illustrative metrics remain deliberately simplified; this is not a Kafka execution model.

Validation: npm test executes actual application modules with no mocked data. It checks the exact 2:1 projection, road axis/lane invariants, shared branch, receiving-wall endpoints, 60 simulated seconds with finite positions, and continuous queue advancement across consumption intervals. Browser checks confirm 13 gates, 74 vehicles, 19 waiting vehicles, pause retaining positions, gate and physical-road selection, pan, and zoom. No new packages installed. The TypeScript depth-sort inference error was corrected with an explicit Element|null type. Screenshot: kafka-city-isometric.jpg.


## Canvas renderer and physical Kafka terminals � October 5, 2026

Retained rounded 2:1 artwork and implemented two Canvas 2D layers. Static terrain, roads, campuses, buildings, terminals and trees are rasterized and cached once; moving vehicles use cached directional sprites. Camera transforms, viewport culling, requestAnimationFrame and reused draw records replace world DOM updates. Default traffic is capped; ?stress=200 runs an explicit stress scenario.

Kafka producer depots and consumer groups are separate physical terminals. Receiving yards include paved approaches, low curbs, intake markings and receiving booths; depots have loading bays and yellow departure markings. Campus grass, connecting paths and curb corners group each service property. Payment has zero waiting heads, Analytics five, Notification fourteen. Partition-specific vehicle classes include four-trailer semi batches; trailers follow road bends independently. Payments rises across an actual bridge above orders, including supports and shadow, with no intersection connection.

Default world text is limited to four compact service names and two lowercase topic labels. Group names and partitions appear only at close zoom or through hover/selection. Roads have subtle orange orders and lavender payments edge strips. Consumer-yard selection exposes actual simulated topology metrics.

Validation: npm test and npm run build passed. Mocked data: none; tests execute actual application modules using the intentionally simulated demo topology. Browser verified six visible default labels, receiving-yard selection, and no captured console warnings/errors. At 1280x720 with 200 visible vehicle heads, sampled draw mean 4.35ms, p95 6.20ms and frame interval 16.80ms; measured pan draw mean 5.37ms across nine frames. Evidence: receiving-yards-performance.json and kafka-city-physical-yards.jpg. No packages installed.

The demo now demonstrates two separate Analytics consumer-group yards and two distinct Orders depots producing orders and payments. Main buildings remain in place. Additional terminal routes merge into the existing topic trunks. Stress traffic allocation scales across all routes without changing the total head cap.

Branch: codex/kafka-city. Discussion folder: discussions/kafka-city. Task file: discussions/kafka-city/task.md. Environment: Windows PowerShell, Node 20.19.0, npm 10.8.2. Vite: 127.0.0.1:5173. Credentials: none.

Final validation also selected analytics-audit from its physical receiving booth. Default simulation has 72 vehicle heads. Fixed the TypeScript unreachable truck-kind comparison identified during the final build; subsequent build passed. Removed the decorative SERVICE HOUSE text from default building sprites.


## Anchored signs and road/dock clearance � October 5, 2026

Kept neutral asphalt, adding subtle orange/lavender topic edge stripes, repeating small road markers, matching terminal trim and sign accents. Compact screen-horizontal sign plates have thin poles ending at projected rooftop or roadside origins. Group signs are hidden by default and revealed for hovered/selected yards or close zoom.

Road rectangles now stop at their endpoints; rounded joins exist only at interior bends. This removes asphalt extending beneath dock walls. Receiving approaches finish against bay faces. Shifted the realtime Analytics yard 35 ground units to clear the neighboring audit approach. Payments turns at v=850, leaving 70 ground units after the bridge ramp ends at v=780. Ramp/deck/ramp geometry and asphalt match the continuous neutral topic road. Extended the terrain and cache bounds to contain the new turn.

Tests execute actual road geometry, layouts and simulation, without mocked data. New checks prove paved footprints and bend bounds do not intersect solid buildings and verify straight bridge landing clearance and the four ramp/deck heights. Browser verified six default anchored signs and a seventh consumer-group sign on selection, with the correct consumer-group metrics. No new packages installed. Screenshot: kafka-city-anchored-signs.jpg.


## Terminal apron/driveway sequence and topic vehicle families � October 5, 2026

Every producer/consumer terminal now has a warm concrete loading/receiving apron and a separate gray driveway. Driveways taper into neutral asphalt through flared curb cuts and merge markings. Asphalt starts/ends 60 ground units from bay walls, preserving 28 units of apron plus 32 units of driveway. Shifted the orders trunk from v=365 to v=400 to preserve straight clearance before the Payment approach. Producers depart from individual bay positions; receivers converge across the connection toward their actual bay positions.

Orders vehicles use orange/red cabs and roof bands; payments vehicles use blue/purple equivalents. Body panels stay cream/neutral. Cars, vans, trucks, semis and all articulated trailers retain their distinct silhouettes. Waiting batches retain their topic colors and use a small amber marker. A shared topic theme supplies vehicle, road, bridge and terminal accents. Both topic families are pre-rasterized for each orientation and waiting state; no extra per-frame vector drawing.

Validation: npm test and production build passed. Mocked data: none. Tests execute actual geometry/layout/simulation, prove apron/driveway separation from asphalt, and sample trailer turning over actual simulated movement. Corrected an initially missing sprite-cache parenthesis and replaced the former fixed-initial-position bend assertion after the longer source approach changed the vehicle's initial position. Browser inspected every terminal connection and neutral topic-colored vehicle bodies, with no captured warnings/errors. Files remain under 600 lines. No packages installed. Evidence: kafka-city-topic-traffic.jpg and topic-traffic-performance.json. Pan timing records pointer-driven camera changes separately from initial cache painting.

## Snapshot scenario configuration — October 5, 2026

Added ScenarioConfig topology/state/layout/visualization sections, centralized validation and derived render model, configurable partition distribution and absolute vehicle encoding, capped traffic, automatic/manual layout, and a closed-by-default four-tab editor. Apply/Reset preserves Canvas rendering and snapshot values without page reload. Added six scenario presets plus Demo and validated JSON import/export.

Tests pass using actual application configuration, layout, encoding and simulation modules. Mocked data: none. Browser verified 8 partitions, 12 physical producer bays, hot-P6 editing, Apply/Reset and visible invalid-rate rejection preserving the world. Default Demo restored; no captured browser console errors/warnings. No packages installed. Configuration documentation: scenario-configuration.md. Screenshot: kafka-city-configuration.png.

Corrected TypeScript errors, a UTF-8 file-reading error and an oversized bundle warning during implementation. The drawer now loads as a separate chunk. No silent replacement of invalid configurations is used.

Branch: codex/kafka-city. Discussion folder: discussions/kafka-city. Task file: discussions/kafka-city/task.md. Environment: Windows PowerShell, Node 20.19.0, npm 10.8.2. Vite: 127.0.0.1:5173. Credentials: none.

## Continuous roads, linked articulated traffic and campus signs — October 5, 2026

Added reusable curved centerlines, offset road ribbons and shared T/cross-branch polygons. Asphalt, accents and partition markings follow continuous curves; picking and highlights use the same curved road geometry. Straight-piece/circular bend assembly is no longer used by the active renderer.

Precomputed partition lane paths include physical bay approaches. Articulated traffic uses a tractor plus linked trailers: each axle is constrained against the previous axle along the same lane. First separation is 29 ground units; subsequent separations are 35. Tractors/trailers use 32 rasterized isometric orientations, and visible couplers join their attachment positions. Chain computation is sequential, avoiding repeated independent trailer positioning.

Service signs use dedicated campus-edge ground anchors, screen-facing plates and one thin neutral pole. Anchors lie outside the campus/building silhouette, and plates are raised above the service roofline without attaching to art or roof props.

Validation: npm test and npm run build pass. Mocked data: none. Actual High throughput preset exercises multi-trailer linkage over 60 simulated seconds; checks cover axle separation, curved road ribbons, shared branches, arbitrary configurations and sign clearance. Fixed duplicate trimmed waypoints and a tight-turn linkage assertion failure. Removed the initial 500KB bundle warning by dynamically importing the sprite rasterizer. Build main chunk: 296.54KB; rasterizer chunk: 204.38KB. No packages installed; files remain under 600 lines.

Browser: inspected default and High throughput traffic with no captured console errors/warnings. High throughput sample draw mean 7.56ms, p95 12.80ms; frame interval 24.77ms on this machine. Evidence: kafka-city-linked-trailers.png and kafka-city-continuous-roads.png. Restored Demo before completion.

Branch: codex/kafka-city. Discussion folder: discussions/kafka-city. Task file: discussions/kafka-city/task.md. Environment: Windows PowerShell, Node 20.19.0, npm 10.8.2. Vite: 127.0.0.1:5173. Credentials: none.

## 2026-10-05 guided editor and visual-system iteration

Implemented the supplied 40-section continuation specification: dedicated campus signs with rooftop clearance, shared playful vehicle previews, path-linked trailers, guided services/topics/groups forms, map selection, whole-campus dragging, automatic connected-district layout and shared-trunk routing, and unified JSON/scenario actions. Existing Canvas rendering and building artwork retained.

Verification uses actual application modules and explicitly simulated product scenarios; mocked data: none. Browser checks created Orders/Payment, a four-partition orders topic, four producer bays and a three-consumer group with configured throughput, consumption and lag without JSON. Browser campus movement updated the service and both owned terminals together and removed affected manual route overrides. Automatic reset and shared Visuals gallery verified. Browser selector mismatch and a focus timeout were reported, inspected and resolved; Browser automatic reset exposed a real sign-placement error: a viewport clamp placed the pole origin inside rooftop geometry. Removed the clamp and expanded the dedicated perimeter-anchor search; automatic reset then rendered successfully. Added automatic-campus pole checks. File lookups for cameraTransform.ts and scenarioFiles.ts used nonexistent names and were reported; no file mutation resulted. Export succeeded to Downloads/kafka-city-demo.json; the automation download-event waiter timed out despite the completed file.

Environment: branch codex/kafka-city; Node 20.19.0; npm 10.8.2; Vite 6.4.3; localhost port 5173; credentials none; no packages installed.

Final verification: npm test and npm run build passed after the viewport-clamp correction. Mocked data: none. JSON export file was parsed successfully (four services, two topics). Live preview changed configured maximum from four to five trailers immediately, then was restored to four. Screenshots: kafka-city-guided-editor.png and kafka-city-campus-signs.png. Preview left on Demo at port 5173.

## 2026-10-05 requested visual changes and publication

Ground now encloses all campuses and road geometry. Default road detours replaced by shortest orthogonal obstacle-avoiding paths between paved driveways. Topic vehicle paint covers body panels with grey streaks; both road edges and dashed partition markings use topic color. Signs use long straight vertical poles anchored at object centers. Partition labels removed. Consumer terminals have roof-mounted lag gauges colored green, amber or red from the configured snapshot.

User requested code only: no tests, build, browser inspection or runtime execution performed for these changes. Remote supplied by the user is the same as C:/dev/skills: https://github.com/niliproject123/skills.git. Publication branch: codex/kafka-city. Environment: Windows; Node 20.19.0; npm 10.8.2; Vite 6.4.3 port 5173; application credentials none.

## 2026-10-05 seven-service terrain, crossings and cache corrections

Added Inventory, Shipping and Fraud with physical receiving terminals and lag snapshots. Terrain uses a beveled infrastructure hull, with tree clusters and paths around the expanded campuses. Automatic routing reserves separate corridors for parallel roads of different topics; crossing routes can receive route-specific elevated decks with ramps. Sprite loading is configuration-revision aware and stale builds are cancelled; failed cache loads are discarded for subsequent explicit retries. Moving traffic is limited by physical lane length to avoid compressed overlapping vehicle groups on short routes.

No tests or build run, following the user's code-only instruction. Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3, port 5173; application credentials none.

## 2026-10-05 dock setbacks, bridge ground spans and four-topic presets

Added one 96-unit straight cell between dock approaches and road corner clearance. Shared road stretches now form one deduplicated road graph before corners are rounded. Bridge ground-level spans are removed from the elevated route while the perpendicular lower road remains drawn; vehicles sharing an elevated physical segment receive matching elevation. Crossing landing corners can move outward into available space before bridge creation.

The seven-service demo now includes four connected topics: orders, payments, inventory and fulfilments. Presets change subscriptions, partition counts and producer/consumer bay counts as well as rates and lag. Added inventory and fulfilment producers and receiving groups.

No tests or build run, following the user's code-only instruction. Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-05 startup repair

The requested startup check found two TypeScript errors (road-piece join typing and missing TerminalLayout.name) and real route initialization errors from expanded driveway ports, hard parallel-road reservations, overlapping manual/automatic terminal placement and tightly packed receiving rows. Fixed the types and gauge label; parallel spacing is a routing cost rather than an impossible exclusion; automatic bays reserve existing manual placements and receiving rows allow the complete driveway setback. Non-demo example campuses were repositioned to clear their wider producer bays. Raster cache quality is 1 and the memory estimate includes all retained full-world layers.

Added tools/check-startup.mjs, which transpiles actual application modules and initializes Demo, Normal, Hot partition, Consumer lag, Recovering consumer, High throughput and Many groups. All seven passed, each with seven services and four topics. Mocked data: none. Production build passed and Vite returned HTTP 200 on port 5173. Browser verification could not run because the browser-control tool failed with a missing kernel-assets path.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 junctions, multi-pass bridges and vehicle turns

Bridge planning groups all perpendicular road passes along each straight elevated run into one deck, using full lower-road widths and curb clearance. Adjacent bridge spans on the same topic corridor merge. Landing corners move outward where available; deck clearance is preserved when ramps are fitted. Supports and shadows are rasterized beneath ground roads; decks remain in the elevated depth layer. Ground-level elevated-road spans remain removed.

Added reusable junction geometry, neutral junction pavement and marking masks; actual perpendicular intersections become shared graph nodes. Free road ends receive explicit turnaround surfaces instead of square stubs. Receiving yards render turning-loop geometry also used by vehicle paths. Queued delivery heads unload then turn through the yard; moving arrivals continue through the loop. All vehicle classes now use 32 cached orientation variants sampled from their lane tangents, and shared previews use the same sprites.

Verification: npx tsc --noEmit passed. Only TypeScript errors were checked, as requested; no build, runtime, browser or unit tests were run. Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 sprite preparation and dock approach corrections

Replaced individual vehicle raster images with cached per-paint/per-kind sprite sheets. Each sheet contains all 32 orientations and both waiting states in one decoded image and one canvas; Canvas draws source rectangles directly. Only configured vehicle types on connected topics are prepared. Paint-keyed sheets and size-keyed trees survive configuration rebuilds, with bounded caches and failed entries discarded while errors continue to reach the rendering alert. Preparation yields between uncached sheets. Road marking masks now use scene geometry bounds instead of a 40,000 by 40,000 area.

Removed circular road caps, receiving-yard circulation loops and circular selection highlights. Vehicles terminate at receiving gates rather than following a return loop. Shortest-path routing rejects first/last edges that reverse the dock direction. Bridge landing extensions cannot introduce a collinear reversal or independently shift shared topic waypoints into duplicate parallel roads.

A separate logical route is currently generated for each producer/consumer-group connection. Multiple routes of the same topic represent fan-out to independent consumer groups, not opposing traffic directions; coincident stretches share their physical pavement.

Verification: only npx tsc --noEmit; no runtime, performance, browser, build or unit tests. CPU improvement is architectural and has not been benchmarked under the user's verification restriction. Mocked data: none.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 route search and bridge mutation correction

The spacing preference previously charged five times the distance alongside another topic, causing large detours. Reduced that factor to 1.15. Same-topic centerlines now participate in the visibility grid and receive a modest reuse discount so related connections prefer shared pavement. Added a direction-aware search with separate arrival headings, a meaningful corner cost, prohibited immediate reversals and explicit dock direction constraints. The prior cell-only search could discard paths arriving with a more suitable heading.

Bridge planning no longer changes route waypoints after the routing pass. This removes the post-routing corner movement that produced long extensions and inconsistent shared branches. Same-topic intersections remain ground-level junctions; bridge detection considers different-topic crossings, retaining full lower-road-width spans and fitted ramps on the existing straight geometry.

Verification: npx tsc --noEmit passed; no build, runtime, browser, unit or performance tests were run, following the user's restriction. Mocked data: none. Visual output has not been verified in the browser.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 shared topic trees, campus spacing and both bridge axes

Automatic topic routing now creates one connected physical tree per topic. Producer and receiving driveway ports attach once to the nearest existing network; attachments stop at first contact to avoid redundant reconnections and cycles. Logical producer/group vehicle paths are recovered from that shared tree, so fan-out uses a common trunk and actual branches instead of separately routed parallel roads. Explicit route/trunk overrides remain authoritative.

Spread the seven default service coordinates and removed old absolute dock coordinates so docks follow their campuses. Presets inherit the same spacing. Automatic districts calculate campus envelopes from building sizes, producer/group counts, receiving rows, topic partition widths and driveway setbacks, with collision errors surfaced when placement cannot be resolved. Producer bays accumulate the depths of preceding bays rather than multiplying their own size by their index, fixing unequal-bay overlap.

Added an optional bridge axis (u or v, preserving existing v-axis configurations). Both orientations share point, height and span geometry across deck rendering, supports, ground-road removal, vehicle elevation/depth, picking, sprite bounds, validation and the layout editor. Crossing detection can select either orientation when there is room for a deck and ramps; same-topic junctions stay at ground level. Bridge planning preserves completed route coordinates.

Verification: only npx tsc --noEmit. An invalid comparison in the bridge-direction editor was reported and corrected; the final TypeScript check passed. No build, runtime, browser, performance or unit tests were run. Mocked data: none. A source read for src/App.tsx failed; the actual entry src/main.tsx was then read. Visual output is unverified under the requested check restriction.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 hard road-width and corner clearance

Different-topic parallel road segments are now hard routing exclusions rather than a spacing penalty. Minimum centerline separation includes both road half-widths plus a 28-world-unit gap, with extended endpoint bounds and rounded-corner envelopes. Turns and branch attachment points reserve the turning ribbon and bridge-ramp space; perpendicular straight passes remain available for bridge planning. Same-topic road sharing remains allowed.

Road reservations trim terminal approaches to their actual paved connection and reserve every other topic's fixed driveway before the first network is planned. Reservations use configured partition counts and deduplicate repeated physical edges. The visibility grid includes clearance-boundary coordinates so blocked corridors can be bypassed. Direction-aware search now uses an admissible distance priority to reduce grid exploration. Unrouteable terminals and unsafe first-contact branch joins produce explicit placement errors; constraints are never silently relaxed.

Verification: npx tsc --noEmit passed before the final explicit branch guard; the final TypeScript check is recorded by the completion response. No build, browser, runtime, unit or performance tests were run, following the user's restriction. Mocked data: none.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 physical junction classification and bridge lane membership

Root causes: bridge planning used individual logical producer/group route segments, hiding intermediate shared-topic junctions; vehicle height depended only on topic and proximity to a bridge rectangle. A turning route could therefore leave the deck sideways and abruptly lose elevation.

Added physicalRoadRuns: paved terminal approaches are normalized, coincident topic edges are deduplicated and split at shared nodes, and straight runs stop at all physical corners and junctions. Bridges are planned against those runs, so no deck or ramp can cover a same-topic branch. Automatic bridge spans preserve corner and landing clearance; merging cannot join separate physical runs through a junction. Invalid manual bridges and diagonal dock connections produce explicit geometry errors.

Vehicle bridge travel is now precomputed per route and partition from the actual sampled lane path. A carriage is elevated only while traversing the full straight span from one ramp to the other, using lane-distance entry/exit intervals. Each trailer receives its own continuous ramp elevation. Road highlights retain a separate display-only elevation lookup.

Verification: final npx tsc --noEmit only, following the user's restriction. No build, browser, runtime, unit or performance tests were run. Mocked data: none. Visual behavior has not been verified in the browser.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-06 startup recovery

Started one Vite server on port 5173 after stopping the two verified duplicate project Vite processes. The default scene previously failed during module initialization because road-width restrictions trapped dock approaches and the branch search could choose an unreachable nearest attachment.

Reserved full future driveways, widened automatic dock spacing, gave multi-topic receiving yards separate topic approach positions, and made the road search consider all safe attachment candidates. Nearby terminal ports attach before distant branches. Added a bootstrap that displays the actual startup exception and a Reload button instead of leaving a blank page.

Reduced Canvas memory use: bridge structures and decorative props use bounded sprites, and only two composed focus worlds remain cached. Normal now stays within the existing memory budget.

Verification: npx tsc --noEmit passed. The user explicitly requested starting Vite and checking startup; the actual default and Normal models initialize successfully, and localhost page/bootstrap/main requests return HTTP 200. Mocked data: none. The startup diagnostic still fails for Hot partition at analytics-fulfilments; later presets remain unverified. Routing spacing/order experiments also produced payment-orders and notification-delivery errors and were reverted. These errors are unresolved for larger preset layouts; no constraints are silently relaxed.

Browser inspection failed because the browser tool could not write its kernel assets (missing path, error 3), so rendered output is unverified. One source read used the incorrect CityCanvas.tsx filename; the correct CanvasCity.tsx was subsequently read. No packages were installed and no build, unit or performance tests were run.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; port 5173; application credentials none.

## 2026-10-07 toy vehicles, lag sign colors and dock approaches

Previous work was already committed as 7b30ad4; the working tree was clean when this request began.

Vehicle bodies now use larger rounded corners. Cached moving sprites share the ground-coordinate rounded-box geometry, including all orientation frames and articulated tractor/trailer units. Moving sprites use four arc subdivisions per corner to limit sprite-generation geometry. Neutral roof streaks and topic colors remain visible.

Consumer lag changes the gauge housing color (green/amber/red). The inner gauge fill is the same cream color everywhere, with a fixed dark label color; its length still represents lag.

Added one shared dock approach length calculation: apron/driveway plus two 48-unit straight sections and the road corner radius. Topic routing, future driveway reservations and automatic campus footprints use this same calculation. Dock ports are exempt from the additional trunk/bridge turn setback that forced tight entrance detours; physical road-width and building collisions remain enforced. Ordinary trunk branch spacing stays enforced.

Verification: npx tsc --noEmit passed. No runtime, browser, build, unit or performance tests were run, following the user's TypeScript-only instruction. Mocked data: none. Visual removal of every dock loop is unverified. The previously reported Hot partition routing failure and unverified later presets have not been runtime-checked in this iteration. Git reported an LF-to-CRLF warning for IsoRoundedBox.tsx.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-07 direct dock joins and bridge hover highlights

The prior change relaxed turn clearance but retained a fixed remote dock port. A nearby trunk could cross the driveway before that point, forcing the resulting branch to run outward and return to the receiving bay. Receiving ports now attach at the first clear existing-network contact along the driveway. When connecting to a network at a nearer approach coordinate, the port can align to that coordinate instead of overshooting it. Direct joins retain the apron/driveway plus an 8-unit transition; they do not require the long straight setback intended for remote bends. Collision checks still reject blocked approaches.

Hover highlights previously used topicRoadGeometry, whose ground mesh intentionally removes bridge spans. Added explicit bridge centerlines through ramp foot, ramp crest, deck end and landing using the shared bridge position and height functions. Both bridge axes are supported. Ground highlights now stay at ground level.

Verification: final npx tsc --noEmit passed; no runtime, browser, build, unit or performance tests. Mocked data: none. Visual behavior and previously reported larger preset routing errors remain unverified. A source read of roadRibbon.ts failed; the implementation was found in roadMesh.ts.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-07 campus borders, flow arrows and dock roles

Added a rectangular isometric outline around each microservice campus footprint, including its building and terminal yards. A cream edge and service-colored inner stroke keep boundaries readable against the terrain.

Hover highlights now include screen-sized direction chevrons derived from actual producer-to-consumer route order. Arrow geometry is cached per scenario revision, deduplicated on shared paths and elevated using route-specific bridge travel spans. Opposite message directions can be indicated on shared roads.

Output docks use thicker orange frames, a hexagonal header and a large filled outward arrow. Input docks use thicker turquoise frames, a rounded header and a large filled inward arrow. Bollards match the role color. Dock interiors retain their dark recessed appearance.

Verification: npx tsc --noEmit passed. No runtime, browser, build, unit or performance tests were run. Mocked data: none. Visual results and previously reported larger preset routing errors remain unverified. A read of IsoGate.tsx failed because IsoGate is defined in IsoBuilding.tsx; that implementation was read and edited. No packages were installed.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-07 vehicle legend, item tabs, large preset and outgoing dock joins

The bottom legend uses VehiclePreview drawings for car, van, truck, semi and multi-trailer. Ranges update from configured thresholds and are labeled messages/s per partition because that is the actual vehicle-class selection input. The waiting marker is explained separately. Single-trailer-only configurations omit the multi-trailer entry.

Clicking a service, topic, output dock or receiving yard opens a focused item configuration tab. Multiple clicked items remain available as closable tabs. Existing service/topic/group forms support focused mode, and output docks have their own producer settings. The Configure button retains the general editor in the right sidebar and does not change sections when map items are clicked. Draft errors appear inside the item panel.

Added Large city (15 services, 35 topics): a connected 5-by-3 grid of services, 22 neighbor links plus 13 additional event streams, 35 producer docks, receiving groups with multiple topic approaches, sample Kafka rates and lag, and a 200-vehicle cap. The topic validation limit is now 64; the service limit remains 16. Topic road sprites are cropped to their route/yard bounds, generated sequentially and composited at their own coordinates. The existing total memory budget is retained and estimates cropped road areas instead of 35 full-map layers.

Direct approach selection is shared by incoming and outgoing docks. It also applies to the first producer/root before the shared network is constructed, which was excluded from the earlier consumer-only fix. Collision checks remain enforced.

Verification: final npx tsc --noEmit passed. No runtime, browser, build, unit or performance tests were run under the user's TypeScript-only restriction. Mocked data: none. Updated the existing startup diagnostic's expected service/topic counts for the new preset but did not run it. The preset contains intentionally simulated example state. Large-preset routing/rendering, outgoing loop removal and UI layout remain unverified; previously reported preset routing failures were not rechecked.

Source lookup errors: rg rejected wildcard paths supplied as literal Windows paths; the search was corrected to use glob flags. vehicleAtlas.ts did not exist; discovery located vehicleAtlas.tsx, which was then read. No packages were installed. Git reported LF-to-CRLF warnings for edited/new text files.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-07 preset load applies the city

Root cause: Load preset only replaced the editor draft and required a separate Apply action, so the city remained on Demo. Load preset now validates and applies the selected configuration immediately. Its reset baseline updates only after successful application. The scenario section displays the active city's name and service/topic counts; success reports the applied counts. Routing/validation exceptions are displayed and logged, with an explicit message that the existing city remains active.

Verification: npx tsc --noEmit passed. No runtime, browser, build, unit or performance tests were run, following the TypeScript-only instruction. Mocked data: none. Large-city route derivation remains unverified.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-07 large-city driveway turn clearance

The user reported that orders-customers-events could not connect customers-receiving. Source inspection found that roadTurnBlocked expanded every reserved segment by road width, the full corner radius and an additional 64-unit bridge ramp allowance. Closely spaced independent topic driveways therefore blocked turns beyond their actual paved footprint.

Turn rejection now uses the same rounded-road envelope as roadEdgeBlocked. Physical road-width separation, the 28-unit inter-topic gap, driveway crossing exclusions, building obstacles and bridge ramp-fit validation remain in place. Future driveway reservations include their outer corner radius, so earlier routes leave room for later dock turns instead of only reserving straight driveway asphalt.

Verification: npx tsc --noEmit passed. No runtime, browser, build, unit or performance tests were run under the user's TypeScript-only instruction. Mocked data: none. Successful application of the large preset remains unverified. No packages were installed.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-07 restore routing rules and expand large-city layout

User correction: the routing constraints should remain intact; the services needed more space. Restored the original turn-clearance and future-driveway reservation rules, reversing the previous clearance change. Expanded the 15-service / 35-topic preset campus grid from 560 by 780 to 1000 by 1750, producer dock spacing from 128 to 320, and receiving-yard setback from 500 to 1200.

The larger logical world uses reduced-resolution terrain and road caches within the existing Canvas memory budget, with a minimum supported static resolution of 50%. Building and vehicle sprites retain full resolution. Logical world limits now accommodate the expanded map, while oversized cache allocations still produce explicit errors.

Verification: npx tsc --noEmit passed after the final source change. Only TypeScript was checked; no runtime, browser, build, unit or performance tests were run. Mocked data: none. Successful routing of the large preset remains runtime-unverified. No packages were installed. Git reported LF-to-CRLF warnings for largeCityPreset.ts and roadCacheBounds.ts.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-10-08 calculate spatial layout from road requirements

Replaced the large preset's manual service/dock coordinates with automatic spatial allocation. The new planner measures actual terminal dimensions, reserves complete dock approaches and the existing turn/ramp clearance, places receiving yards beyond producer approaches, and packs measured campuses into a proportion-aware grid. Inter-campus corridor widths sum the widths and gaps of topics crossing each grid boundary. A bounded placement search expands campus/corridor reservations when the actual road search reports a geometry conflict; no road clearance rule is weakened and no incomplete candidate is rendered. Exhausted search produces a visible configuration error. Unexpected exceptions propagate immediately.

Adjacent topic bands at shared receiving terminals now reserve full turn clearance rather than only asphalt separation. The accepted automatic placement is retained for layout-editor coordinates; manually moving a campus first materializes its accepted layout so other campuses and docks stay in place. Existing explicit layouts retain their manual positions. The preset still contains 15 services and 35 topics.

Verification: npx tsc --noEmit passed after all source edits. No runtime, browser, build, unit or performance tests were run, following the TypeScript-only instruction. Mocked data: none. Successful large-city loading, routing speed and visual layout remain runtime-unverified. No packages installed. Git reported LF-to-CRLF warnings for largeCityPreset.ts and scenarioActions.ts.

## 2026-10-08 large-map failure review and strategy

User reported a cache-budget error and an unresponsive page. Confirmed the previous implementation was committed as a679ed3 and pushed; the working tree was clean. Reviewed synchronous layout/road searches, cache allocation, sprite creation, camera bounds and scenario persistence. Recorded findings and a staged strategy in large-map-strategy.md, comparing preservation of current artwork with optional visual simplifications. Proposed worker calculation, complete saved/versioned layouts, sparse road search, viewport tiles, asset reuse, byte-based budgets and independent state updates. The reported freeze is consistent with synchronous derivation before cache validation but was not profiled. Application behavior remains unchanged; the reported bug is not fixed by this documentation.

No tests or runtime checks run for this documentation-only change. Mocked data: none. No packages installed. Initial searches of canvasRenderer.ts and scenarioStorage.ts reported missing-file errors; inspected the actual renderer/runtime/editor modules instead. Browser API references checked against MDN. Git line-ending warnings, if emitted when committing, must be reported.

## 2026-10-08 implement and verify large maps without reducing artwork

The user requested iteration until the large map works locally. Runtime and browser verification were performed for this request, following the stated plan to verify actual loading and interaction beyond the earlier TypeScript-only checks.

Layout calculation now runs in a cancellable Web Worker. The worker persists complete accepted campus, terminal, road and bridge geometry in IndexedDB, keyed by topology, layout and an algorithm version. Kafka state and paint changes reuse geometry. The built-in large preset includes a precomputed layout produced by the strict planner; custom inputs calculate normally. Saved geometry is checked before reuse; storage, worker and geometry failures are surfaced explicitly. Automatic coordinates are synchronized back to the campus editor after applying worker results. Configuration panels await asynchronous application.

The renderer replaces full-world and per-topic raster rectangles with 512-pixel viewport tiles, a byte-based 96 MiB LRU limit, two concurrent tile jobs and zoom-dependent backing resolution. Original road/terrain artwork is compiled once to drawing commands and painted with Canvas 2D in another worker; masks, opacity, stroke details and projection are retained. Images are transferred and released. Scenery and bridge decks retain depth ordering. Bridge decks use sparse 128-pixel sprites rather than huge bounding rectangles. A 160 MiB active-asset preflight prevents oversized allocations. Repeated identical scenarios reuse completed sprites and tiles. Camera pan bounds derive from world extent and zoom now reaches detailed campus views.

Road-search collision, heading and remaining-distance results are memoized, with coordinate indexes that retain the existing physical constraints. Actual large-map derivation dropped from the initially long-running calculation to about 5.8 seconds in the final all-preset diagnostic; the bundled preset avoids that calculation at load. Presets that increase bays/subscriptions now request automatic campus spacing; the Consumer lag routing failure was resolved without relaxing clearance.

Occlusion now indexes visible moving objects and erases scenery only in intersecting vehicle/link regions. Source pixels and projected geometry are unchanged. Vehicle sprite markup is generated in a worker using the original components, all 32 orientations and both waiting states. Building serialization and road-command transfer yield between objects. Old scene animation stops before mutable runtime data changes can combine old traffic with a new cache. Hover selection clears on pointer exit. Progress and errors are displayed, and layout preparation can be cancelled.

Verification: npx tsc --noEmit passed. tools/check-startup.mjs passed all eight actual presets. Real Playwright Chromium at 1440 by 1000 checked Demo, large preset application, zoom/pan, pause/play, reset, identical reload, saved-layout reuse after a state edit and worker cancellation. Final browser artifacts: large-city-browser.json, large-city-overview.png, large-city-close.png and large-city-hover.png. Mocked data: none; built-in simulated Kafka data and an edited copy were used through actual application modules, IndexedDB and workers. No packages installed. No broad legacy unit suite or production build was run.

Final measured run at http://localhost:5173/: 15 services, 35 topics, 47 bridges, 140 visible overview vehicles; steady overview draw mean 7.30 ms, p95 11.00 ms, frame interval 16.67 ms; close draw mean 1.68 ms, p95 2.30 ms; pan mean 3.19 ms. Tile backing allocation was 24.8 MiB in overview, 60.9 MiB after zoom/pan and 91.8 MiB with a hovered-topic cache; active asset backing allocation was 110.4 MiB. Cold graphics preparation and application took 11.29 seconds; identical reload took 1.37 seconds. The cold-load timer observed a maximum UI delay of 562 ms, so initial asset preparation still has brief stalls. These are local measurements, not a guarantee for all hardware, zoom levels or larger topologies. No visual simplification mode was needed.

Resolved iteration failures: Consumer lag could not route with its fixed demo positions; scene switching produced null DOM-reference and missing-trailer errors; a direct diagnostic import initially created a separate default runtime instance and gave an incorrect seven-service count; TypeScript rejected the JSON geometry cast and worker bitmap-transfer signature; a new asset guard exposed oversized bridge sprites; batched React serialization initially emitted key warnings, resolved with Children.toArray. These were corrected and the final browser checks reported zero application errors and warnings. The in-app browser tool failed with kernel-assets OS error 3; installed Chrome exited at launch, so the existing Playwright Chromium installation was used. vite.config.ts and roadReservations.ts were absent during initial lookups; inspected the actual roadClearance.ts implementation. The existing Vite server was listening on 127.0.0.1:5173 and the final browser check successfully used localhost. Two initial patch attempts failed to match main.tsx and were reapplied with corrected contexts. Polling a completed diagnostic process reported an unknown process ID; its successful output was recovered from the current result artifact. Git reported LF-to-CRLF warnings for edited/new text files.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; running Vite port 5173; application credentials none.

Branch codex/kafka-city; discussion discussions/kafka-city; task task.md; Windows / Node 20.19.0 / npm 10.8.2 / Vite 6.4.3; configured Vite port 5173; application credentials none.

## 2026-11-30 · Lag per lane (partition)

Consumer groups can carry `lagByPartition` ({topicId: [lag of P0, P1, ...]}, every subscribed topic, whole numbers, sum = `lag`) in stored scenarios and live snapshots (shared/lagProtocol.mjs validates both; a mismatch rejects the scenario/snapshot). The map queues each lane's backlog on that lane (src/laneLag.ts: a lane with lag shows at least one vehicle; group queue scaled to maxQueueVehicles; the shared maxVehiclesPerLane cap still applies). Without per-lane data the old even spread is kept and panels say "Not reported per partition". Inspect item shows "Lag per partition · <topic>" for groups and topics; the Cluster partition inspector shows each group's lag on that partition. Editor: "Set lag per partition" checkbox with one input per partition; subscription, partition-count and delete edits keep it consistent. New preset Stuck partition (/?preset=stuck-partition): shipping-orders behind only on orders P2 (20,000), analytics-orders behind evenly (2,500 per lane). Demo collector (C:\dev\kafka-city-demo\collector\observe.mjs) now sends lagByPartition; total lag is now the sum of per-partition lags each clamped at zero (was the clamp of the overall difference); when end offsets do not cover the reported partition count it sends the total only and states why in the snapshot status.

Verification: npx tsc --noEmit passed. tools/check-ingestion.mjs passed (incl. 3 new per-lane rejections; mocked data: synthetic fixture topology/metrics, no real Kafka). Scenario lane-lag checks passed (tools/scenario-checks.mjs lines 29-38; mocked data: none, simulated preset data). Browser: Stuck partition preset, shipping-orders panel showed "P0 0 · P1 0 · P2 20,000 · P3 0", editor showed per-partition inputs, no console errors.

Pre-existing test failures (not from this change, still open): tools/verify-city.mjs compiled a fixed module list that no longer covered new imports (fixed: now compiles every src/*.ts and resolves ../shared). It then fails on an old pick-coordinate assertion (the point expected on payment-orders now hits orders P3). tools/scenario-checks.mjs line 27 expected 500 msg/s per Hot partition lane although that preset now has 6 partitions (fixed to 300); line 41 still fails because the default scenario no longer stores layout.services.Payment.
