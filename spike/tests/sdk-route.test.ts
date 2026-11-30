import { InferenceSource } from 'firebase/ai';
import { expect, it } from 'vitest';
import { normalizeInferenceSource } from '../src/firebase/sdk';

it('maps Firebase SDK routes to receipt values and preserves an unknown route', () => {
  expect(normalizeInferenceSource(InferenceSource.ON_DEVICE)).toBe('ON_DEVICE');
  expect(normalizeInferenceSource(InferenceSource.IN_CLOUD)).toBe('IN_CLOUD');
  expect(normalizeInferenceSource(undefined)).toBe('UNKNOWN');
});
