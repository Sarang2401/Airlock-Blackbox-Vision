# EscrowHealth

EscrowHealth helps patients and caregivers make sense of medical bills and insurance decisions while protecting the original paperwork in their browser. It was built for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/) (Web/Chrome).

- **Live demo:** [escrowhealth.onrender.com](https://escrowhealth.onrender.com). No sign-in, free to use.
- **Hybrid inference spike (Gemini Nano on-device and cloud fallback):** [escrowhealth-hybrid-test.web.app](https://escrowhealth-hybrid-test.web.app/), source in [`spike/`](spike/)
- **Demo video:** [youtu.be/3T9fK0nBVWQ](https://youtu.be/3T9fK0nBVWQ) (2:44, English subtitles)
- **License:** [Apache-2.0](LICENSE)

## Why it matters

People increasingly paste hospital bills, denial letters and policy wording into AI assistants to understand them. Those documents carry names, insurer IDs, Aadhaar, PAN, SSN, phone numbers, bank accounts and dates of care. EscrowHealth puts a privacy gateway, called Airlock, between the paperwork and the model. Detection and redaction run in the browser. The user sees the exact protected request and its hash before approving it. Only that approved request can reach the cloud. Every approval and outcome is recorded in a verifiable local receipt chain. Identifiers are restored on-device afterwards, so the user still gets a usable, personalised appeal draft.

## What runs today

- **Bill Decoder** scans curated fictional cases locally. Review the protected copy alongside the original, inspect the canonical request and hash, and approve an analysis and draft appeal.
- **Safe Paste** detects and replaces recognized identifiers in text inside the browser. Review the result before copying it to another assistant, then restore recognized placeholders locally.
- **Privacy Receipts** verifies the local SHA-256 chain for approvals, outcomes, and clipboard exports.
- **Black Box** shows live and simulated route and latency telemetry in separate views and generates a suggested Remote Config policy.
- **EscrowHealth Benchmark** evaluates 105 labeled fictional documents using a simulated recall pass.

All documents in the app are fictional. Real-document intake is outside the current demo.

## How EscrowHealth uses Firebase AI Logic

| Piece | Where | What it does |
| --- | --- | --- |
| Firebase AI Logic SDK | [`src/firebase/liveJudgeAdapter.ts`](src/firebase/liveJudgeAdapter.ts) | Calls `getAI` and `getGenerativeModel` from `firebase/ai` with the Gemini Developer API backend and `gemini-3.5-flash-lite`. A JSON response schema limits output to known issue identifiers. Reads `response.inferenceSource` to record the route actually used. |
| App Check | [`src/firebase/config.ts`](src/firebase/config.ts) | Initializes App Check with reCAPTCHA Enterprise and obtains a token before any generation request. |
| Guarded dispatch | [`src/dispatch/dispatcher.ts`](src/dispatch/dispatcher.ts) | The only path to the model. Validates the prepared request, checks the approved hash and revision, appends an `INTENT` receipt, and loads the adapter on demand. |
| Output firewall | [`src/airlock/firewall.ts`](src/airlock/firewall.ts) | Buffers and validates the model response, blocks unknown tokens and hostile markup, then restores protected details on-device. |
| Hybrid inference (real) | [`spike/src/firebase/sdk.ts`](spike/src/firebase/sdk.ts) | Runs Gemini Nano on-device in Chrome with `InferenceMode.ONLY_ON_DEVICE` after `initializeDeviceModel`. Runs the protected bill fixture with `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD` or `ONLY_IN_CLOUD`. Structured output is enforced on both routes (`responseConstraint` on-device, `responseJsonSchema` in the cloud). Every result records the `inferenceSource` the SDK returned. |
| Hybrid routing model | [`src/firebase/aiAdapter.ts`](src/firebase/aiAdapter.ts), [`packages/black-box/`](packages/black-box/) | Mirrors the four inference modes, capability gating, and fallback reasons inside the dashboard walkthrough. Feeds content-free route telemetry to Black Box. |

**Live vs. simulated.** In the hosted Judge Mode build, the India sample sends three fixed, protected excerpts to Gemini through Firebase AI Logic after explicit approval. Gemini returns issue identifiers, and Airlock checks them before building and restoring the appeal in the browser. In the dashboard, the US sample, the on-device route, and the default local build use labeled simulation. Each result and receipt is labeled **Live Firebase** or **Simulated**. The real on-device Gemini Nano and fallback routes run in the [hybrid spike](spike/). Its [evidence log](spike/EVIDENCE.md) records `ON_DEVICE` results with zero network requests, `PREFER_ON_DEVICE` falling back to `IN_CLOUD` on Chrome without Nano, and `PREFER_IN_CLOUD` falling back to `ON_DEVICE` when the cloud endpoint was blocked.

## Try it as a judge

1. Open the [live demo](https://escrowhealth.onrender.com) in desktop Chrome.
2. In **Bill Decoder**, choose **India · Bill and denied claim** and select **Run local privacy scan**.
3. Compare the protected copy with the original. Open **Request details** to see the exact payload and its hash.
4. Select **Approve sample analysis**, then **Confirm approval**. Read the findings and download the draft appeal.
5. Open **Privacy Receipts** and verify the linked `INTENT` and `OUTCOME` events.
6. Use **Preview settings** to see how Offline mode and a paused cloud route change approval.

**Hybrid inference.** Open the [hybrid spike](https://escrowhealth-hybrid-test.web.app/) in desktop Chrome with on-device Gemini Nano available ([Chrome built-in AI requirements](https://developer.chrome.com/docs/ai/get-started)).

1. Select **Check model availability**, then **Initialize and test locally**. Chrome may download the model first. The result should read `PASS · 2 validated SDK responses · ON_DEVICE`.
2. Under **Protected bill reasoning**, choose **Prefer on device**, select **Initialize the preferred local model**, then **Prepare exact request** and **Approve SDK attempt**. The result shows the requested route and the route that actually ran, for example `PREFER_ON_DEVICE → ON_DEVICE`.
3. Choose **Only in cloud** and repeat the request. The result shows `ONLY_IN_CLOUD → IN_CLOUD` after App Check succeeds. A browser without Nano shows `PREFER_ON_DEVICE → IN_CLOUD`.

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [the local dashboard](http://localhost:3000). Without Firebase settings the app runs fully in simulation mode, which needs no keys.

To use the live Firebase route locally, copy `.env.example` to `.env.local` and fill in the values below. Then add `localhost` to the reCAPTCHA key's allowed domains, or register an App Check debug token. Never commit `.env.local`.

| Variable | Dashboard (root) | Spike (`spike/`) | Value |
| --- | --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | ✓ | ✓ | `apiKey` from the Firebase Web app config |
| `VITE_FIREBASE_PROJECT_ID` | ✓ | ✓ | `projectId` from the same config |
| `VITE_FIREBASE_APP_ID` | ✓ | ✓ | `appId` from the same config |
| `VITE_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY` | ✓ | ✓ | Site key registered for the Web app in App Check |
| `VITE_ENABLE_LIVE_JUDGE` | ✓ | | `true` to enable the live Judge Mode route |
| `VITE_FIREBASE_CLOUD_MODEL` | | ✓ | `gemini-3.5-flash-lite` |
| `VITE_P01_APPCHECK_DEBUG` | | ✓ | `true` only for a localhost App Check debug token |

The on-device test in the spike needs no Firebase settings. To run the spike, see [`spike/README.md`](spike/README.md). For hosting on Firebase Hosting, Render, or Vercel, follow the [deployment guide](docs/DEPLOYMENT.md). The production build caches its application shell after an online visit, so local review keeps working after an offline reload.

```sh
npm run build
npm test
npm run bench:validate
npm run bench:fast
```

## Architecture

| Layer | Responsibility |
| --- | --- |
| Airlock | Deterministic detection, placeholder replacement, date shifting, capability gating, and response firewall |
| Approval and dispatcher | Canonical request hashing, consent validation, intent commitment, response validation and rehydration, and outcome recording |
| Black Box | Content-free inference metadata, route summaries, and policy suggestions |
| React workspace | Bill review, Safe Paste, receipt inspection, route analytics, and the benchmark explorer |

Read [the user stories and design system](docs/USER_STORIES_AND_UX.md) and [the repo rules](AGENTS.md) for design and privacy requirements.

## Built during #BuildHybridAI 2026

This project was created during the submission period. The first commit is dated 21 November 2026. Everything in this repository was built for the hackathon by the team, with help from AI coding assistants. Third-party code is limited to the open-source dependencies listed in `package.json`.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
