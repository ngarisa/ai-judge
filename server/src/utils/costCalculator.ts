// OpenAI pricing per 1M tokens (as of 2024)
// Prices are in USD per million tokens
const PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4o-mini': {
    input: 0.15, // $0.15 per 1M input tokens
    output: 0.60, // $0.60 per 1M output tokens
  },
  'gpt-4o': {
    input: 2.50,
    output: 10.00,
  },
  'gpt-4-turbo': {
    input: 10.00,
    output: 30.00,
  },
  'gpt-4': {
    input: 30.00,
    output: 60.00,
  },
  'gpt-3.5-turbo': {
    input: 0.50,
    output: 1.50,
  },
};

export function calculateCost(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const pricing = PRICING[model] || PRICING['gpt-4o-mini']; // Default to gpt-4o-mini pricing
  
  const inputCost = (pricing.input / 1_000_000) * promptTokens;
  const outputCost = (pricing.output / 1_000_000) * completionTokens;
  
  return inputCost + outputCost;
}

export function getDefaultPricing(model: string): { input: number; output: number } {
  return PRICING[model] || PRICING['gpt-4o-mini'];
}

