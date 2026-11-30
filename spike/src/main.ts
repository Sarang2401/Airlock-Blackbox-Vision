import './index.css';
import { guardedModes, type GuardedMode } from './contracts/spike';
import { dispatchApprovedPreview, preparePreview, type Preview } from './dispatch/dispatcher';
import { candidateModel, cloudConfigured, inferProtectedBill, initializePreferredRoute, probeLocalModel, runLocalModel } from './firebase/sdk';
import { receiptLedger } from './receipts/ledger';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error('UI element missing');
  return found as T;
}

const localStatus = element<HTMLOutputElement>('local-status');
const cloudStatus = element<HTMLOutputElement>('cloud-status');
const probe = element<HTMLButtonElement>('probe');
const local = element<HTMLButtonElement>('local');
const prepare = element<HTMLButtonElement>('prepare');
const initPreferred = element<HTMLButtonElement>('init-preferred');
const modeSelect = element<HTMLSelectElement>('mode');
const dialog = element<HTMLDialogElement>('preview');
let preview: Preview | null = null;
let cloudBusy = false;

function safeCode(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  if (typeof code === 'string' && /^(?:(?:ai|app-check)\/)?[a-z][a-z-]{1,64}$/.test(code)) return code;
  if (error instanceof Error && /^(?:FRESH_APPROVAL_REQUIRED|REQUEST_UNAVAILABLE|INVALID_ENVELOPE|UNEXPECTED_ROUTE|UNEXPECTED_MODEL)$/.test(error.message)) return error.message;
  return 'VALIDATION_OR_RUNTIME_ERROR';
}

function selectedMode(): GuardedMode {
  return guardedModes.find((mode) => mode === modeSelect.value) ?? 'ONLY_IN_CLOUD';
}

function canSend() {
  return cloudConfigured && navigator.onLine;
}

function updateControls() {
  prepare.disabled = !canSend() || cloudBusy;
  modeSelect.disabled = cloudBusy;
  initPreferred.disabled = !cloudConfigured || cloudBusy || selectedMode() === 'ONLY_IN_CLOUD';
  element('cloud-config').textContent = cloudConfigured
    ? navigator.onLine ? 'Project configuration loaded. App Check will be verified before generation.' : 'Offline. New cloud attempts are unavailable.'
    : 'Cloud test is blocked until a test project and App Check are configured.';
}

probe.onclick = async () => {
  probe.disabled = true;
  try {
    localStatus.textContent = `Chrome Prompt API availability: ${await probeLocalModel()}.`;
  } catch {
    localStatus.textContent = 'Chrome Prompt API availability check failed.';
  } finally {
    probe.disabled = false;
  }
};

local.onclick = async () => {
  local.disabled = true;
  localStatus.textContent = 'Initializing the Firebase SDK local-only model…';
  try {
    const result = await runLocalModel((fraction) => {
      if (Number.isFinite(fraction)) {
        localStatus.textContent = `Initializing the local model · ${Math.round(fraction * 100)}%`;
      }
    });
    localStatus.textContent = `PASS · ${result.calls} validated SDK responses · ${result.source}`;
  } catch (error) {
    localStatus.textContent = `Local SDK test blocked · ${safeCode(error)}`;
  } finally {
    local.disabled = false;
  }
};

modeSelect.onchange = updateControls;
window.addEventListener('online', updateControls);
window.addEventListener('offline', updateControls);
initPreferred.onclick = async () => {
  cloudBusy = true;
  updateControls();
  cloudStatus.textContent = 'Initializing the selected local route…';
  try {
    await initializePreferredRoute(selectedMode());
    cloudStatus.textContent = 'Selected local route initialized.';
  } catch (error) {
    cloudStatus.textContent = `Selected local route unavailable · ${safeCode(error)}`;
  } finally {
    cloudBusy = false;
    updateControls();
  }
};
prepare.onclick = async () => {
  if (cloudBusy || !canSend()) return;
  cloudBusy = true;
  updateControls();
  try {
    preview = await preparePreview(selectedMode(), candidateModel);
    element('request').textContent = preview.bytes;
    element('hash').textContent = preview.hash;
    dialog.returnValue = '';
    dialog.showModal();
  } catch (error) {
    preview = null;
    cloudBusy = false;
    updateControls();
    cloudStatus.textContent = `Preview unavailable · ${safeCode(error)}`;
  }
};
dialog.addEventListener('close', async () => {
  const request = preview;
  preview = null;
  try {
    if (dialog.returnValue !== 'approve' || !request) return;
    cloudStatus.textContent = 'Recording intent and checking App Check…';
    const result = await dispatchApprovedPreview(request, request.hash, canSend, inferProtectedBill);
    cloudStatus.textContent = `SDK response validated · ${request.request.requestedMode} → ${result.source} · ${result.finding} · ${result.elapsedMs} ms`;
  } catch (error) {
    cloudStatus.textContent = `SDK test blocked · ${safeCode(error)}`;
  } finally {
    cloudBusy = false;
    updateControls();
  }
});

element<HTMLButtonElement>('export').onclick = () => {
  const events = receiptLedger.getEvents();
  const url = URL.createObjectURL(new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'escrowhealth-p01-receipts.json';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

updateControls();
