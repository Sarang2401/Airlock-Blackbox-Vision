# EscrowHealth Firebase hybrid inference spike

This standalone workspace runs Firebase AI Logic hybrid inference (Firebase JS SDK 13.4.0) on two built-in fictional fixtures. It proves Gemini Nano on-device in Chrome, cloud Gemini behind App Check, and fallback between them, and records the route the SDK reports for each call. The EscrowHealth dashboard in the repository root uses the same SDK for its live cloud route and labeled simulation for everything else. The spike has no arbitrary input field. Its cloud route stays disabled until a test app and App Check are configured.

- **Hosted spike:** [escrowhealth-hybrid-test.web.app](https://escrowhealth-hybrid-test.web.app/)
- **SDK calls:** [`src/firebase/sdk.ts`](src/firebase/sdk.ts) uses `getAI`, `getGenerativeModel` with `ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD` and `ONLY_IN_CLOUD`, `initializeDeviceModel`, and `response.inferenceSource`.

## Run locally

Requires Node.js 24 and npm. From the repository root:

```powershell
cd spike
npm ci
npm test
npm run build
npm run dev
```

Open [the local spike](http://localhost:4301/). The tests use injected responses to check the dispatcher. Chrome runs the SDK independently from those tests.

### Prove the local route

On supported desktop Chrome, choose **Check model availability**, then **Initialize and test locally**. Chrome can download the model on the explicit action. The harness waits for initialization, calls `generateContent` twice with `ONLY_ON_DEVICE`, validates each response, and requires the returned source to be `ON_DEVICE`. Check request metadata in DevTools or use a controlled app-level network trace. A browser model download is separate from document-content generation. [Firebase web setup](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) · [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api)

### Prove the hosted cloud route

Use an isolated project with an authorized Web App, Firebase AI Logic and enforced App Check. Populate this folder’s `.env.local` from `.env.example` with the public Web App settings, a registered reCAPTCHA Enterprise site key and an explicit enabled model. Restart Vite after changes. `gemini-3.5-flash-lite` is the candidate. Verify project availability, quotas, and cost before running. [Firebase model configuration](https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options) · [App Check](https://firebase.google.com/docs/ai-logic/app-check)

For localhost development with enforced App Check, `VITE_P01_APPCHECK_DEBUG=true` uses the SDK’s local debug flow. Register the generated token privately in the console. Hosted runs require the registered reCAPTCHA Enterprise provider and correct host domain. The debug switch is restricted to a development build on loopback.

Build with the test configuration. From an authorized Firebase CLI session, deploy only Hosting for the isolated test project using the included `firebase.json`. Open the HTTPS URL in a browser without Nano, prepare the exact request, approve, and confirm `IN_CLOUD` was returned. Download the linked intent/outcome receipts. The dispatcher requires exact approval and a committed receipt before it checks App Check and starts the SDK attempt.

The mode selector also prepares protected tests for `PREFER_ON_DEVICE` and `PREFER_IN_CLOUD`. For a supported local path, use the explicit model initialization action before preparing a request. Record observed source per run and mark unsupported or unobserved fallbacks separately. Verify accepted and rejected attestation on the isolated project. [Structured output](https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output)

See [the local results and open gates](EVIDENCE.md).
