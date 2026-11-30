import { initializeApp } from 'firebase/app';
import { getToken, initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, InferenceSource as FirebaseInferenceSource } from 'firebase/ai';
import { localInput, localResult, type GuardedMode, type PreparedRequest } from '../contracts/spike';
import type { InferenceSource } from '../contracts/types';

const env = import.meta.env;
const options = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
  appId: env.VITE_FIREBASE_APP_ID?.trim(),
};
const recaptcha = env.VITE_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY?.trim() ?? '';
const loopback = typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname);
const debug = Boolean(import.meta.env.DEV && loopback && env.VITE_P01_APPCHECK_DEBUG === 'true');
export const candidateModel = String(env.VITE_FIREBASE_CLOUD_MODEL ?? '').trim();
export const cloudConfigured = /^AIza[A-Za-z0-9_-]{35}$/.test(options.apiKey ?? '')
  && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(options.projectId ?? '')
  && /^1:\d+:web:[0-9a-f]+$/i.test(options.appId ?? '')
  && /^gemini-[a-z0-9.-]+$/.test(candidateModel)
  && /^[A-Za-z0-9_-]{20,}$/.test(recaptcha);

const englishText = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
};

type Probe = { availability(options?: typeof englishText): Promise<string> };
export async function probeLocalModel(): Promise<string> {
  const api = (globalThis as typeof globalThis & { LanguageModel?: Probe }).LanguageModel;
  return api?.availability ? api.availability(englishText) : 'unavailable';
}

const localSchema = { type: 'object', properties: { reference: { type: 'string' } }, required: ['reference'] };
const billSchema = { type: 'object', properties: { finding: { type: 'string', enum: ['duplicate', 'no_duplicate'] } }, required: ['finding'] };

export function normalizeInferenceSource(value: unknown): InferenceSource {
  if (value === FirebaseInferenceSource.ON_DEVICE) return 'ON_DEVICE';
  if (value === FirebaseInferenceSource.IN_CLOUD) return 'IN_CLOUD';
  return 'UNKNOWN';
}

export async function runLocalModel(onProgress?: (fraction: number) => void): Promise<{ source: InferenceSource; calls: number }> {
  // ONLY_ON_DEVICE uses a synthetic, invalid cloud identity when no app is configured.
  const app = initializeApp({
    projectId: 'escrowhealth-local-spike',
    apiKey: 'local-only-ineligible-for-cloud',
    appId: '1:000000000000:web:0000000000000000000000',
  }, 'local');
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: { createOptions: englishText, promptOptions: { responseConstraint: localSchema } },
  }, { timeout: 20_000 });
  await model.initializeDeviceModel(onProgress);
  for (let call = 0; call < 2; call += 1) {
    const response = (await model.generateContent(localInput)).response;
    if (normalizeInferenceSource(response.inferenceSource) !== 'ON_DEVICE') throw new Error('UNEXPECTED_ROUTE');
    localResult.parse(JSON.parse(response.text()));
  }
  return { source: 'ON_DEVICE', calls: 2 };
}

let cloudContext: { ai: ReturnType<typeof getAI>; appCheck: ReturnType<typeof initializeAppCheck> } | undefined;
const routedModels = new Map<GuardedMode, ReturnType<typeof getGenerativeModel>>();

function getCloudContext() {
  if (!cloudConfigured) throw new Error('CLOUD_CONFIGURATION_MISSING');
  if (!cloudContext) {
    if (debug) {
      (globalThis as typeof globalThis & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    const app = initializeApp(options, 'attested');
    const appCheck = initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptcha) });
    cloudContext = { ai: getAI(app, { backend: new GoogleAIBackend() }), appCheck };
  }
  return cloudContext;
}

function modelFor(mode: GuardedMode) {
  const existing = routedModels.get(mode);
  if (existing) return existing;
  const { ai } = getCloudContext();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode[mode],
    inCloudParams: { model: candidateModel, generationConfig: { responseMimeType: 'application/json', responseJsonSchema: billSchema, maxOutputTokens: 128 } },
    onDeviceParams: { createOptions: englishText, promptOptions: { responseConstraint: billSchema } },
  }, { timeout: 20_000 });
  routedModels.set(mode, model);
  return model;
}

export async function initializePreferredRoute(mode: GuardedMode) {
  if (mode === 'ONLY_IN_CLOUD') throw new Error('LOCAL_ROUTE_NOT_SELECTED');
  await modelFor(mode).initializeDeviceModel();
}

export async function inferProtectedBill(request: PreparedRequest, bytes: string) {
  if (request.model !== candidateModel) throw new Error('UNEXPECTED_MODEL');
  const { appCheck } = getCloudContext();
  // Fail before generation if App Check cannot attest the configured app.
  await getToken(appCheck);
  if (!navigator.onLine) throw new Error('REQUEST_UNAVAILABLE');
  const response = (await modelFor(request.requestedMode).generateContent(bytes)).response;
  return { text: response.text(), source: normalizeInferenceSource(response.inferenceSource) };
}
