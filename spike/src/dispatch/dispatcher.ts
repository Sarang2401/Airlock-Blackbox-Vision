import { canonicalJsonStringify, sha256Hex } from '../contracts/canonical';
import { cloudResult, PreparedRequestSchema, protectedInput, type GuardedMode, type PreparedRequest } from '../contracts/spike';
import type { InferenceSource, ReceiptEvent } from '../contracts/types';
import { receiptLedger } from '../receipts/ledger';

export interface Preview {
  request: PreparedRequest;
  bytes: string;
  hash: string;
}

export interface ResponseMetadata {
  text: string;
  source: InferenceSource;
}

export async function preparePreview(mode: GuardedMode, model: string): Promise<Preview> {
  const request = PreparedRequestSchema.parse({
    version: 'p01',
    caseId: crypto.randomUUID(),
    requestedMode: mode,
    model,
    prompt: protectedInput,
  });
  const bytes = canonicalJsonStringify(request);
  return { request, bytes, hash: await sha256Hex(bytes) };
}

const used = new Set<string>();

export async function dispatchApprovedPreview(
  preview: Preview,
  approvedHash: string,
  active: () => boolean,
  infer: (request: PreparedRequest, bytes: string) => Promise<ResponseMetadata>,
  ledger: Pick<typeof receiptLedger, 'appendEvent'> = receiptLedger,
): Promise<{ finding: 'duplicate' | 'no_duplicate'; source: InferenceSource; elapsedMs: number }> {
  const parsed = PreparedRequestSchema.safeParse(preview.request);
  if (!parsed.success) throw new Error('INVALID_ENVELOPE');
  const request = parsed.data;
  const canonical = canonicalJsonStringify(request);
  const computed = await sha256Hex(canonical);
  if (computed !== approvedHash || computed !== preview.hash || canonical !== preview.bytes || used.has(computed)) {
    throw new Error('FRESH_APPROVAL_REQUIRED');
  }
  if (!active()) throw new Error('REQUEST_UNAVAILABLE');

  used.add(computed);
  const baseEvent = {
    caseId: request.caseId,
    requestId: crypto.randomUUID(),
    canonicalRequestHash: computed,
    requestedMode: request.requestedMode,
    modelIdentifier: request.model,
  };
  await ledger.appendEvent({ ...baseEvent, eventType: 'INTENT', status: 'PENDING' });

  let actualSource: InferenceSource | undefined;
  let status: ReceiptEvent['status'] = 'ERROR';
  try {
    if (!active()) {
      status = 'CANCELLED';
      throw new Error('REQUEST_UNAVAILABLE');
    }
    const start = performance.now();
    const response = await infer(request, canonical);
    const elapsedMs = Math.round(performance.now() - start);
    actualSource = response.source;
    status = 'FIREWALL_BLOCKED';
    const finding = cloudResult.parse(JSON.parse(response.text)).finding;
    if (request.requestedMode === 'ONLY_IN_CLOUD' && actualSource !== 'IN_CLOUD') throw new Error('UNEXPECTED_ROUTE');
    status = 'SUCCESS';
    return { finding, source: actualSource, elapsedMs };
  } finally {
    await ledger.appendEvent({ ...baseEvent, eventType: 'OUTCOME', actualSource, status });
  }
}
