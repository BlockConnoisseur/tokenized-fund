/**
 * Normalize arbitrary positive allocation weights to percentages that sum to exactly 100.
 * Used when building buy swaps so SOL split matches the MTF composition.
 */
export function normalizeMtfWeights(weights: number[]): number[] {
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0 || !Number.isFinite(total)) {
    throw new Error('Token weights must sum to a positive value');
  }
  const normalized = weights.map((w) => (w / total) * 100);
  const sum = normalized.reduce((a, b) => a + b, 0);
  if (normalized.length > 0) {
    normalized[normalized.length - 1] += 100 - sum;
  }
  return normalized;
}
