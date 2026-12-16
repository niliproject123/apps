# apps

Small apps, one folder each.

| App | What it does |
|---|---|
| [Limud](apps/limud) | Photograph any page, circle a passage, ask AI about it. Bring your own Claude, ChatGPT or Gemini key. Hebrew edition: branch [`limud-he`](../../tree/limud-he), live at [limud.up.railway.app](https://limud.up.railway.app). |
| [Baby Monitor](apps/baby-monitor) | Listens on the phone by the crib and rings a loud alarm when crying goes on. Test mode alerts on screen only. Live at [hatraat-tinok.up.railway.app](https://hatraat-tinok.up.railway.app). |
| [Geonic Timeline](apps/geonic-timeline) | A scrolling, illustrated history of the Geonim era (Hebrew), with before-and-after map sliders. |
| [Kafka City](apps/kafka-city) | A Kafka cluster drawn as an isometric city: services, topics, partitions and lag. |

Each app has its own `package.json` and deploy config. A Railway or Vercel service points at the app's folder as its Root Directory.
