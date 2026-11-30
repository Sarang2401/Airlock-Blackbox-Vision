# EscrowHealth physical-phone and independent review

Test the [hosted dashboard](https://escrowhealth-hybrid-test.web.app/dashboard/) at source commit [`07558d4`](https://github.com/Sarang2401/Airlock-Blackbox-Vision/commit/07558d4) in a fresh browser session. Use the built-in fictional India case throughout.

## Physical-phone coverage

Use an Android phone with current Chrome for mobile reproduction of this demo. iPhone Safari coverage is deferred because the team has no test device. The hosted India case uses Firebase in Judge Mode and can be tested without an on-device model.

| Device | OS and browser version | Result | Evidence |
| --- | --- | --- | --- |
| Samsung Galaxy M13 5G | Android version pending, Chrome `157.0.8103.80` | Physical Chrome run passed on 22 November 2026 IST | [Live Firebase result](evidence/galaxy-m13-5g-2026-11-22/live-firebase-result.png) · [Receipt verification](evidence/galaxy-m13-5g-2026-11-22/receipt-chain.png) |
| iPhone with Safari | — | Deferred for this demo | |

The Galaxy tester reported that the Wi-Fi preview loaded, layout and theme controls worked, cancel created no receipt, offline blocked approval, reconnect required a preview refresh, and the appeal downloaded. The screenshots show a live Firebase cloud result in 13,590 ms and a verified two-event chain with matching request IDs for `INTENT` and `OUTCOME SUCCESS`. Opening the downloaded file and visiting Black Box were outside the submitted results.

1. Open the dashboard online and choose the India case. Run the local scan. In **Review what would be shared**, check that the protected excerpts and originals both fit the screen and that **Request details** shows a fingerprint.
2. Open the approval dialog and cancel it. Confirm no result appears, then use **Privacy Receipts** to check that no new analysis receipts were recorded. Return to Bill Decoder with the protected preview still available.
3. Enable airplane mode with Wi-Fi off. Check that the app says Offline and disables approval while keeping the reviewed excerpts readable.
4. Reconnect, verify nothing submits automatically, and select **Refresh protected preview**. Approve the refreshed request and verify the result is labeled **Live Firebase cloud route**.
5. Select **Download appeal** and confirm the text file opens. In **Privacy Receipts**, verify two linked events for the approved run, `INTENT` and `OUTCOME SUCCESS`. In **Black Box**, verify the cloud entry is in **Live Firebase**.

Record the phone model, OS version, browser version, each step's result, and a screenshot or receipt export from the fictional case. Keep screenshots free of unrelated notifications or account details.

## Independent reviewer

An independent reviewer should reproduce the dashboard procedure above without the implementer walking them through it. Use the [Firebase spike](https://escrowhealth-hybrid-test.web.app/) for the separate SDK checks.

- On Nano-ready Chrome, open DevTools **Network** after loading the spike. Run **Initialize and test locally** and verify two `ON_DEVICE` results. Export the Network capture and record how many requests were observed during the run.
- With the page online, choose **Prefer in cloud**, initialize the local model, and add a temporary DevTools blocked request rule for the Firebase AI Logic host. Confirm the test shows a blocked request and `PREFER_IN_CLOUD → ON_DEVICE`. Remove the temporary rule and restore the prior setting.
- On a browser without Nano, approve the fictional cloud request and confirm the returned route, the matching consent SHA-256, and the success receipt.

| Reviewer | Date and device/browser | Outcomes and evidence | Sign-off |
| --- | --- | --- | --- |
| Pending | | | |
