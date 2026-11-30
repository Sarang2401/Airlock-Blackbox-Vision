# P01 local evidence and open gates

**Date:** 22 November 2026, IST. **Product reference:** `07558d4`. **P01 disposition:** four route modes, observed preference fallback, accepted/rejected App Check, and physical Android Chrome verified. Independent reproduction remains open. **Hosted spike:** [EscrowHealth Hybrid Test](https://escrowhealth-hybrid-test.web.app/).

| Check | Result | Evidence |
| --- | --- | --- |
| Test configuration | Verified | The hosted test project uses the registered reCAPTCHA Enterprise key and enforces baseline App Check for Firebase AI Logic. The site key matches the Web app configuration. |
| SDK and build | Pass | The isolated workspace locks Firebase JS 13.4.0. TypeScript and the production bundle compile using the public hybrid, initialization and route APIs. |
| Automated tests | Pass, simulated responses | Four dispatcher tests verify exact payload binding, single-use approval, linked receipts, and output rejection. A fifth test verifies normalization of Firebase SDK route values. |
| Chrome without Nano | Pass, fail closed | Windows, Chrome 157.0.8103.79. An isolated profile reported unavailability and the `ONLY_ON_DEVICE` initialization returned `api-not-enabled`. |
| Local failure egress | Pass for this run | The headed Chrome harness observed zero off-origin app requests during the failed local-only attempt. No cloud intent was created. |
| UI without test configuration | Pass | Cloud preparation is disabled. The interface fits a 360px emulated viewport. |
| Hosted `ONLY_ON_DEVICE` on Nano-ready Chrome | Pass | The existing Chrome profile reported `available` on the top-level Hosting origin. Two structured SDK results validated as `ON_DEVICE`. The unfiltered DevTools Network capture started before initialization and the exported HAR contains zero entries. The HAR SHA-256 is `ae5c3e20b6e73b053e617898ab37f9995f68e7b1df91fcb05a5bb9ceab51d060`. |
| Hosted `ONLY_IN_CLOUD` without Nano | Pass | App Check and AI Logic both returned HTTP 200. The one generation request contained exactly the approved fictional envelope, returned `IN_CLOUD` and `duplicate`, and recorded matching intent and success receipts. Canceling made zero off-origin requests. |
| `PREFER_ON_DEVICE` | Pass on both tested profiles | The Nano-ready profile returned `ON_DEVICE` after explicit initialization. The no-Nano profile returned `IN_CLOUD`, with one protected generation request and accepted App Check. |
| `PREFER_IN_CLOUD` | Pass on cloud and controlled fallback paths | A no-Nano profile returned `IN_CLOUD` with accepted App Check. On Nano-ready Chrome, the browser blocked one request to the Firebase AI Logic host, transferred zero bytes for that request, and the SDK returned `ON_DEVICE` with the expected duplicate finding in 4,460 ms. The test rule was removed and the original request-blocking setting restored. This is an endpoint failure test with the page still online. |
| Rejected App Check | Pass, real backend response | The app exercised an invalid synthetic reCAPTCHA test token. Firebase returned HTTP 403, the SDK made zero generation requests, and the intent and error outcome were recorded. An injected rejection reproduced the same application behavior. |
| Independent reproduction and device matrix | Partial | The physical Galaxy M13 5G run passed. iPhone Safari is deferred for this demo. Independent reviewer sign-off remains open. |

The checks used built-in fictional data. This record contains no tokens, project keys, or request bodies. Formal P00 scope acceptance and the P01 independent review are still open.

## Hosted dashboard integration

The [dashboard test build](https://escrowhealth-hybrid-test.web.app/dashboard/) has one opt-in live case. The live India case sent three reviewed excerpts to Firebase AI Logic. App Check and Gemini returned HTTP 200. Gemini flagged a possible duplicate and a waiting-period conflict. The dashboard validated the issue identifiers, restored the fictional name and claim locally, exported a draft and verified the linked receipt hashes. Black Box recorded a live `IN_CLOUD` event separately from simulated events.

Browser QA confirmed zero off-origin requests on cancel and on the simulated US case, offline approval blocking, a required refresh after reconnect, pause blocking, and no generation when attestation was rejected in the test. The app-level 360px check uses an emulated viewport. The build, 30 dashboard tests, and the existing 105-fixture benchmark validation passed.

### Physical Android run

On 22 November 2026 IST, a Samsung Galaxy M13 5G with Chrome `157.0.8103.80` completed the hosted Judge Mode flow. Screenshots show the live Firebase result in 13,590 ms and the verified receipt chain with `INTENT` and `OUTCOME SUCCESS` sharing the same request ID. The tester also reported Wi-Fi preview access, working layout/menu/themes, no receipt on cancel, offline blocking, a required refresh after reconnect, and a successful appeal download. The Android version and opening the downloaded file were outside the submitted results. [Live result](evidence/galaxy-m13-5g-2026-11-22/live-firebase-result.png) · [Receipt verification](evidence/galaxy-m13-5g-2026-11-22/receipt-chain.png)

## Real-model holdout pilot

The Gemini 3.5 Flash-Lite pilot at `07558d4` evaluated 20 held-out fictional cases for duplicate charges and waiting-period conflicts. All 20 returned validated `IN_CLOUD` output and matched their frozen expected issue sets. The median end-to-end time was 4,760 ms. All 20 model requests carried exactly the approved non-identifying excerpts and an App Check token. The frozen labeled manifest SHA-256 is `6b1b7778df83b9ecb444f5a532ec73829d63812c51cadf18c0b67f3309862173`.

This pilot covers only the live dashboard's two issue types. The extract-and-transform model lane, full release corpus, independent label checks, and reviewer sign-off still need evidence. Use [the independent review handoff](REVIEW-HANDOFF.md) to reproduce the hosted dashboard workflow.
