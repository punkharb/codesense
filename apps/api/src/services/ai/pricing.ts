// Per-model USD per 1M tokens. Update as providers change pricing.
export interface ModelPrice {
  inputPerMillion: number;
  outputPerMillion: number;
}

export const PRICING: Record<string, ModelPrice> = {
  'gemini-2.0-flash': { inputPerMillion: 0.075, outputPerMillion: 0.3 },
  'gemini-2.5-flash': { inputPerMillion: 0.15, outputPerMillion: 0.6 },
  'gemini-2.5-pro': { inputPerMillion: 1.25, outputPerMillion: 10.0 },
  'gemini-1.5-flash': { inputPerMillion: 0.075, outputPerMillion: 0.3 },
};

export function estimateCostUsd(
  model: string | null,
  promptTokens: number,
  completionTokens: number,
): number {
  if (!model) return 0;
  const price = PRICING[model];
  if (!price) return 0;
  const input = (promptTokens / 1_000_000) * price.inputPerMillion;
  const output = (completionTokens / 1_000_000) * price.outputPerMillion;
  return Number((input + output).toFixed(6));
}
