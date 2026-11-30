import { z } from 'zod';

export const guardedModes = ['ONLY_IN_CLOUD', 'PREFER_ON_DEVICE', 'PREFER_IN_CLOUD'] as const;
export type GuardedMode = typeof guardedModes[number];

export const localInput = 'Fictional test record. The internal reference is LOCAL-SPIKE-ALPHA. Return JSON with a single property named reference, containing the internal reference exactly.';
export const protectedInput = 'Fictional protected bill for [PATIENT_SPIKE_1]: line 1 LAB-01 day 1 INR 500; line 2 LAB-01 day 1 INR 500. Only output a JSON object with finding set to duplicate or no_duplicate for this bill.';

export const localResult = z.object({ reference: z.literal('LOCAL-SPIKE-ALPHA') }).strict();
export const cloudResult = z.object({ finding: z.enum(['duplicate', 'no_duplicate']) }).strict();
export type BillFinding = z.infer<typeof cloudResult>;

export const PreparedRequestSchema = z.object({
  version: z.literal('p01'),
  caseId: z.string().uuid(),
  requestedMode: z.enum(guardedModes),
  model: z.string().regex(/^gemini-[a-z0-9.-]+$/),
  prompt: z.literal(protectedInput),
}).strict();

export type PreparedRequest = z.infer<typeof PreparedRequestSchema>;
