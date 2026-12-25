# TraceLoom

**[Open the live dashboard](https://newlifestarted77-ship-it.github.io/TraceLoom/)** · [Download the project ZIP](https://github.com/newlifestarted77-ship-it/TraceLoom/archive/refs/heads/main.zip) · [Sample CSV](examples/demo.csv)

**Which apps keep asking for location while you aren't using them?** TraceLoom reviews a day of mobile permission events in your browser. A small, explainable machine learning model ranks unusual patterns. A simulator lets you see what would change if an app could use location only in the foreground.

![Glow Torch makes a background request every half hour. Removing background events drops its anomaly percentile from 100 to 41.](examples/preview.svg)

## Try it in a minute

1. Open the live dashboard, or extract the ZIP and open **index.html** for offline use. The first view has 181 synthetic events from seven fictional apps.
2. Select **Review** to find two fictional apps. **Glow Torch** requests location every 30 minutes, even overnight. **Snap Notes** has a cluster of early morning requests.
3. Turn on **Simulate foreground only**. For Glow Torch, 48 background events disappear from the preview. Four accesses remain and the percentile falls from 100 to 41. The original log and phone settings stay unchanged.
4. Select **View access log** to inspect the original events sorted by local time. Compare **Wayfinder**. Removing events can increase the percentile because a less typical pattern can involve fewer accesses.

Use the score to decide which permission to review. An unusual pattern may be legitimate, particularly for navigation, weather, accessibility, or safety apps.

## Bring a log

Choose **Import CSV**. Select a file or paste the example below and click **Analyze locally**. Use only authorized logs. The app does not read a phone directly. If a device log does not distinguish background from foreground, avoid guessing.

```csv
app,time,state
App A,09:15,foreground
App A,14:30,background
```

Use one local calendar day. Record at most one event per app per minute. Choose aliases of 1–32 ASCII letters, digits, spaces, dots, underscores or hyphens, starting with a letter or digit. Use 24-hour time and the exact header above. No quoted fields or extra columns. The dashboard limits files to 1 MB, 60 apps and 10,000 rows.

**Privacy.** GitHub Pages serves the app files when you open the live site. The dashboard processes logs in browser memory and makes no upload or analytics requests. For fully offline use, open the downloaded copy. Omit identifiers from aliases. Reload or reset to discard imported events from the dashboard. This leaves the original file intact. Exported JSON includes per-app counts and scores in table order, without app names or exact times. Even summaries can reveal behavior. Keep them private.

## Run locally

For a local web server, install Node.js 20 or later. There are no npm dependencies. Open a terminal in the extracted project folder and run

```sh
npm start
```

Open the address printed in the terminal, normally **http://127.0.0.1:4173/**. The server listens only on this computer and uses an available port if 4173 is busy. Press Ctrl+C to stop it.

| Command | Result |
| --- | --- |
| `npm test` | Test the model, CSV input, local server and offline build |
| `npm run build` | Create a self-contained `dist/TraceLoom.html` you can open directly or copy to another computer |
| `npm run evaluate` | Compare the detector with a count rule on 1,000 simulated app-days |
| `npm run preview` | Regenerate the README illustration |

The public repository and offline build contain readable source code. Never commit private logs, credentials or exported reports. Only the synthetic example belongs in version control.

## How the model works

- **Fit.** Generate 480 fictional app-days with seed 41. Simulate sporadic use, concentrated sessions and background-heavy apps. Standardize five features using the training set.
- **Represent.** Count total, background and overnight accesses (00:00–05:59) with a log(1 + count) transform. Count distinct active hours. For regularity, count the most common gap between background events, subtract one, clamp at zero and divide by the background count plus three.
- **Score.** For an app-day, find the seven nearest training examples in standardized feature space. Use the root mean square of their Euclidean distances. The top factor is the feature with the largest mean squared difference across those neighbors.
- **Calibrate.** Rank the distance against 240 separate examples from seed 73. The displayed integer is the percentage of strictly smaller calibration distances, rounded down. At 95 or above, the app enters the review list. A score of 100 means the distance exceeded all calibration examples. It gives no probability of malware.
- **Simulate.** Filter out the selected app’s background events and recompute all five features and the score. An empty result has no score. This replay cannot predict how a real app will respond to a permission change.

## Reproduce the experiment

With Node.js 20 or later, run these commands from the project folder. There are no packages to install.

```sh
node --test
node evaluate.js
node preview.js
```

The first command runs the test suite. The second compares the model with a rule that flags 20 or more background events in a day. The last regenerates the graphic above using only the built-in example.

| Held-out synthetic scenario | App-days | kNN flags | Count rule flags |
| --- | ---: | ---: | ---: |
| Routine reference-like activity | 400 | 17 | 18 |
| Periodic background activity | 200 | 200 | 200 |
| Overnight clusters | 200 | 172 | 12 |
| Routine activity plus one background event | 200 | 11 | 12 |

The overnight cases contain 7–20 accesses, which puts most below the count rule by construction. Timing helps here. Both methods flag roughly the same small share of single-event changes and routine examples. A single unexpected access can easily go unnoticed.

**Limits.** All evaluation data is simulated. These results measure behavior on the stated scenarios only. The model has no knowledge of user intent, device policy, shift schedules or app purpose. It cannot identify spyware, prove tracking, locate a device or enforce permissions. A useful next experiment would compare the scores against a consented, manually reviewed set of app-days from different routines.

## Code map

| File | Purpose |
| --- | --- |
| [model.js](model.js) | CSV validation, synthetic baseline, kNN, explanations and summary |
| [app.js](app.js) | Interactive charts, filters, replay, import and export |
| [server.js](server.js) | Loopback-only static server with a fixed file list |
| [build.js](build.js) | Self-contained offline HTML generator |
| [demo.js](demo.js) | Fictional one-day event log |
| [evaluate.js](evaluate.js) | Reproducible challenge scenarios and comparison rule |
| [tests/model.test.js](tests/model.test.js) | Tests for features, parsing, privacy and reproducibility |
| [tests/delivery.test.js](tests/delivery.test.js) | Startup, file access, offline packaging and input limits |

Developed with AI coding assistance. All demo app names and events are fictional.
