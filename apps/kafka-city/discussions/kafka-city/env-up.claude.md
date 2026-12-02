# Env up (2026-11-30)

- Started with: `node skills/kafka-city/scripts/manage.mjs start --mode dev --data C:\dev\kafka-city-data`
- Map (Vite dev): http://127.0.0.1:5173/ · lane lag example: http://127.0.0.1:5173/?preset=stuck-partition
- Ingestion API: http://127.0.0.1:8787 (token in C:\dev\kafka-city-data)
- Logs: C:\dev\kafka-city-data\{api,vite}.log and *-error.log
- Stop: `node skills/kafka-city/scripts/manage.mjs stop --data C:\dev\kafka-city-data`
- Credentials: none for the map.
