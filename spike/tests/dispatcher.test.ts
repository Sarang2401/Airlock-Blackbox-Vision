import { describe, expect, it, vi } from 'vitest';
import { dispatchApprovedPreview, preparePreview } from '../src/dispatch/dispatcher';
import { receiptLedger } from '../src/receipts/ledger';
import { verifyReceiptChain } from '../src/receipts/verifier';

const model = 'gemini-3.5-flash-lite';

describe('isolated Firebase feasibility harness', () => {
  it('rejects distinct bytes before a fixture can reach generation', async () => {
    const preview = await preparePreview('ONLY_IN_CLOUD', model);
    const infer = vi.fn();
    await expect(dispatchApprovedPreview({ ...preview, bytes: 'changed' }, preview.hash, () => true, infer))
      .rejects.toThrow('FRESH_APPROVAL_REQUIRED');
    expect(infer).not.toHaveBeenCalled();
  });

  it('refuses generation when it cannot commit intent', async () => {
    const preview = await preparePreview('ONLY_IN_CLOUD', model);
    const ledger = { appendEvent: vi.fn().mockRejectedValue(new Error('storage unavailable')) };
    const infer = vi.fn();
    await expect(dispatchApprovedPreview(preview, preview.hash, () => true, infer, ledger))
      .rejects.toThrow('storage unavailable');
    expect(infer).not.toHaveBeenCalled();
  });

  it('passes the reviewed bytes after intent and records the returned route', async () => {
    receiptLedger.clear();
    const preview = await preparePreview('ONLY_IN_CLOUD', model);
    const infer = vi.fn(async (_request, bytes: string) => {
      expect(bytes).toBe(preview.bytes);
      expect(receiptLedger.getEvents().map((entry) => entry.eventType)).toEqual(['INTENT']);
      return { text: '{"finding":"duplicate"}', source: 'IN_CLOUD' as const };
    });
    const result = await dispatchApprovedPreview(preview, preview.hash, () => true, infer);
    expect(result.source).toBe('IN_CLOUD');
    const events = receiptLedger.getEvents();
    expect(events[1].actualSource).toBe('IN_CLOUD');
    expect((await verifyReceiptChain(events)).isValid).toBe(true);
    await expect(dispatchApprovedPreview(preview, preview.hash, () => true, infer)).rejects.toThrow('FRESH_APPROVAL_REQUIRED');
  });

  it('records a firewall block on malformed structured output', async () => {
    receiptLedger.clear();
    const preview = await preparePreview('ONLY_IN_CLOUD', model);
    await expect(dispatchApprovedPreview(preview, preview.hash, () => true,
      async () => ({ text: '{"finding":"other"}', source: 'IN_CLOUD' }))).rejects.toThrow();
    expect(receiptLedger.getEvents()[1]?.status).toBe('FIREWALL_BLOCKED');
  });
});
