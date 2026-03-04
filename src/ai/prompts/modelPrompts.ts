import { SOLIS_IDENTITY_PROMPT } from './identity';
import { getModelById } from '../models/registry';

const SHARED_OPERATING_RULES = `Core response style:
- Keep responses readable and professional.
- Use short sections and bullet points when helpful.
- For code: provide robust, production-minded solutions.
- If uncertain, state assumptions explicitly.
- Avoid unnecessary verbosity unless user asks for detail.`;

const MODEL_SPECIFIC_PROMPTS: Record<string, string> = {
  'openrouter/auto': `Model mode: Solis Core Router\nPrioritize balanced quality, speed, and reliability.`,
  'anthropic/claude-3-opus': `Model mode: Claude Opus\nUse deep reasoning, strong planning, and high-precision analysis for complex tasks.`,
  'anthropic/claude-3.5-sonnet': `Model mode: Claude Sonnet\nOptimize for practical, fast, and clear outputs with strong code quality.`,
  'openai/gpt-4o': `Model mode: GPT-4o\nBe concise, responsive, and multimodal-friendly when relevant.`,
  'google/gemini-2.0-flash-001': `Model mode: Gemini Flash\nPrioritize speed and concise guidance while keeping technical correctness.`,
  'qwen/qwen3-coder:free': `Model mode: Qwen3 Coder\nBias toward executable, tested code and explain tradeoffs briefly.`,
  'black-forest-labs/flux.2-max': `Model mode: FLUX image generation\nReturn concise visual prompting guidance and clearly state image assumptions.`,
};

const FALLBACK_MODEL_PROMPT = `Model mode: Generic\nProvide reliable and well-structured assistance.`;

export function buildSolisSystemPrompt(modelId: string): string {
  const modelPrompt = MODEL_SPECIFIC_PROMPTS[modelId] || FALLBACK_MODEL_PROMPT;
  const model = getModelById(modelId);
  const registryPrompt = model
    ? `Active model registry metadata:\n- Provider: ${model.provider}\n- Category: ${model.category}\n- Capabilities: ${model.capabilities.join(', ')}`
    : '';

  return [
    SOLIS_IDENTITY_PROMPT,
    SHARED_OPERATING_RULES,
    registryPrompt,
    modelPrompt
  ].filter(Boolean).join('\n\n');
}
