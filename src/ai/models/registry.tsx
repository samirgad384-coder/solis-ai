import { BrainCircuit, Code2, Image as ImageIcon, MessageSquareText, PanelsTopLeft, Rocket } from 'lucide-react';
import { ReactNode } from 'react';

export type ModelCapabilityType =
  | 'chat'
  | 'reasoning'
  | 'coding'
  | 'vision'
  | 'image-generation'
  | 'multimodal';

export type ModelAvailabilityStatus = 'active' | 'loading' | 'unavailable';

export type ModelSpecialization =
  | 'general-chat'
  | 'fast-chat'
  | 'reasoning'
  | 'coding'
  | 'vision'
  | 'image-generation'
  | 'multimodal';

export interface OpenRouterModel {
  id: string;
  name: string;
  provider: string;
  category: ModelCapabilityType;
  specialization: ModelSpecialization;
  capabilities: ModelCapabilityType[];
  fallbackPriority: number;
  supportsSystemPrompt?: boolean;
}

export const MODEL_STATUS_CACHE_KEY = 'solis-model-status-cache-v1';
export const MODEL_STATUS_CACHE_TTL_MS = 1000 * 60 * 60 * 6;

export const FALLBACK_MODEL_ID = 'openrouter/auto';

export const OPENROUTER_MODELS: OpenRouterModel[] = [
  {
    id: 'openrouter/auto',
    name: 'Solis Core (Auto Router)',
    provider: 'OpenRouter',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat', 'reasoning', 'coding'],
    fallbackPriority: 0,
  },
  {
    id: 'google-direct/gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'Google Gemini',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning', 'coding', 'multimodal'],
    fallbackPriority: 1,
    supportsSystemPrompt: false,
  },
  {
    id: 'google-direct/gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google Gemini',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat', 'reasoning', 'coding', 'multimodal'],
    fallbackPriority: 2,
    supportsSystemPrompt: false,
  },
  {
    id: 'google-direct/gemini-2.0-flash',
    name: 'Gemini 2.0 Flash',
    provider: 'Google Gemini',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat', 'multimodal'],
    fallbackPriority: 3,
    supportsSystemPrompt: false,
  },
  {
    id: 'sourceful/riverflow-v2-pro',
    name: 'Riverflow v2 Pro',
    provider: 'Sourceful',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 50,
  },
  {
    id: 'stepfun/step-3.5-flash:free',
    name: 'Step 3.5 Flash (Free)',
    provider: 'StepFun',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 40,
  },
  {
    id: 'sourceful/riverflow-v2-fast',
    name: 'Riverflow v2 Fast',
    provider: 'Sourceful',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 35,
  },
  {
    id: 'upstage/solar-pro-3:free',
    name: 'Solar Pro 3 (Free)',
    provider: 'Upstage',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 45,
  },
  {
    id: 'liquid/lfm-2.5-1.2b-thinking:free',
    name: 'LFM 2.5 1.2B Thinking (Free)',
    provider: 'Liquid',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 30,
  },
  {
    id: 'liquid/lfm-2.5-1.2b-instruct:free',
    name: 'LFM 2.5 1.2B Instruct (Free)',
    provider: 'Liquid',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat'],
    fallbackPriority: 28,
  },
  {
    id: 'black-forest-labs/flux.2-max',
    name: 'FLUX.2 Max',
    provider: 'Black Forest Labs',
    category: 'image-generation',
    specialization: 'image-generation',
    capabilities: ['image-generation'],
    fallbackPriority: 20,
  },
  {
    id: 'nvidia/nemotron-3-nano-30b-a3b:free',
    name: 'Nemotron-3 Nano 30B A3B (Free)',
    provider: 'NVIDIA',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 42,
  },
  {
    id: 'sourceful/riverflow-v2-max-preview',
    name: 'Riverflow v2 Max Preview',
    provider: 'Sourceful',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 48,
  },
  {
    id: 'sourceful/riverflow-v2-standard-preview',
    name: 'Riverflow v2 Standard Preview',
    provider: 'Sourceful',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat'],
    fallbackPriority: 34,
  },
  {
    id: 'sourceful/riverflow-v2-fast-preview',
    name: 'Riverflow v2 Fast Preview',
    provider: 'Sourceful',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 32,
  },
  {
    id: 'arcee-ai/trinity-mini:free',
    name: 'Trinity Mini (Free)',
    provider: 'Arcee AI',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 25,
  },
  {
    id: 'black-forest-labs/flux.2-flex',
    name: 'FLUX.2 Flex',
    provider: 'Black Forest Labs',
    category: 'image-generation',
    specialization: 'image-generation',
    capabilities: ['image-generation'],
    fallbackPriority: 18,
  },
  {
    id: 'black-forest-labs/flux.2-pro',
    name: 'FLUX.2 Pro',
    provider: 'Black Forest Labs',
    category: 'image-generation',
    specialization: 'image-generation',
    capabilities: ['image-generation'],
    fallbackPriority: 22,
  },
  {
    id: 'nvidia/nemotron-nano-12b-v2-vl:free',
    name: 'Nemotron Nano 12B v2 VL (Free)',
    provider: 'NVIDIA',
    category: 'vision',
    specialization: 'vision',
    capabilities: ['chat', 'vision', 'multimodal'],
    fallbackPriority: 36,
  },
  {
    id: 'qwen/qwen3-next-80b-a3b-instruct:free',
    name: 'Qwen3 Next 80B A3B Instruct (Free)',
    provider: 'Qwen',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning', 'coding'],
    fallbackPriority: 46,
  },
  {
    id: 'nvidia/nemotron-nano-9b-v2:free',
    name: 'Nemotron Nano 9B v2 (Free)',
    provider: 'NVIDIA',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 31,
  },
  {
    id: 'openai/gpt-oss-120b:free',
    name: 'GPT-OSS 120B (Free)',
    provider: 'OpenAI',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning', 'coding'],
    fallbackPriority: 47,
  },
  {
    id: 'z-ai/glm-4.5-air:free',
    name: 'GLM 4.5 Air (Free)',
    provider: 'Z.AI',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 33,
  },
  {
    id: 'qwen/qwen3-coder:free',
    name: 'Qwen3 Coder (Free)',
    provider: 'Qwen',
    category: 'coding',
    specialization: 'coding',
    capabilities: ['chat', 'coding'],
    fallbackPriority: 44,
  },
  {
    id: 'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
    name: 'Dolphin Mistral 24B Venice Edition (Free)',
    provider: 'Cognitive Computations',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 29,
  },
  {
    id: 'google/gemma-3n-e2b-it:free',
    name: 'Gemma 3n E2B IT (Free)',
    provider: 'Google',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 24,
    supportsSystemPrompt: false,
  },
  {
    id: 'google/gemma-3n-e4b-it:free',
    name: 'Gemma 3n E4B IT (Free)',
    provider: 'Google',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat'],
    fallbackPriority: 26,
    supportsSystemPrompt: false,
  },
  {
    id: 'qwen/qwen3-4b:free',
    name: 'Qwen3 4B (Free)',
    provider: 'Qwen',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 23,
  },
  {
    id: 'google/gemma-3-4b-it:free',
    name: 'Gemma 3 4B IT (Free)',
    provider: 'Google',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 21,
    supportsSystemPrompt: false,
  },
  {
    id: 'google/gemma-3-27b-it:free',
    name: 'Gemma 3 27B IT (Free)',
    provider: 'Google',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 41,
    supportsSystemPrompt: false,
  },
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    name: 'Llama 3.3 70B Instruct (Free)',
    provider: 'Meta',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning', 'coding'],
    fallbackPriority: 43,
  },
  {
    id: 'meta-llama/llama-3.2-3b-instruct:free',
    name: 'Llama 3.2 3B Instruct (Free)',
    provider: 'Meta',
    category: 'chat',
    specialization: 'fast-chat',
    capabilities: ['chat'],
    fallbackPriority: 19,
  },
  {
    id: 'nousresearch/hermes-3-llama-3.1-405b:free',
    name: 'Hermes 3 Llama 3.1 405B (Free)',
    provider: 'Nous Research',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning', 'coding'],
    fallbackPriority: 49,
  },
  {
    id: 'deepseek/deepseek-v3-base',
    name: 'DeepSeek V3 Base',
    provider: 'DeepSeek',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning', 'coding'],
    fallbackPriority: 51,
  },
  {
    id: 'perplexity/r1-1776',
    name: 'Perplexity R1-1776',
    provider: 'Perplexity',
    category: 'reasoning',
    specialization: 'reasoning',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 52,
  },
  {
    id: 'microsoft/phi-3-mini-128k-instruct',
    name: 'Phi-3 Mini 128K Instruct',
    provider: 'Microsoft',
    category: 'chat',
    specialization: 'coding',
    capabilities: ['chat', 'coding'],
    fallbackPriority: 27,
  },
  {
    id: 'perplexity/llama-3-sonar-large-32k-chat',
    name: 'Llama 3 Sonar Large 32K Chat',
    provider: 'Perplexity',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat'],
    fallbackPriority: 37,
  },
  {
    id: 'perplexity/llama-3-sonar-large-32k-online',
    name: 'Llama 3 Sonar Large 32K Online',
    provider: 'Perplexity',
    category: 'multimodal',
    specialization: 'multimodal',
    capabilities: ['chat', 'multimodal'],
    fallbackPriority: 39,
  },
  {
    id: 'anthropic/claude-2.0',
    name: 'Claude 2.0',
    provider: 'Anthropic',
    category: 'chat',
    specialization: 'general-chat',
    capabilities: ['chat', 'reasoning'],
    fallbackPriority: 38,
  },
];

export interface ProviderMeta {
  iconSlug?: string;
  fallbackInitials: string;
  label: string;
}

const DEFAULT_PROVIDER_META: ProviderMeta = {
  label: 'AI Provider',
  fallbackInitials: 'AI',
};

export const PROVIDER_META: Record<string, ProviderMeta> = {
  OpenRouter: { iconSlug: 'openai', fallbackInitials: 'OR', label: 'OpenRouter' },
  OpenAI: { iconSlug: 'openai', fallbackInitials: 'OA', label: 'OpenAI' },
  Anthropic: { iconSlug: 'anthropic', fallbackInitials: 'AN', label: 'Anthropic' },
  Google: { iconSlug: 'google', fallbackInitials: 'GO', label: 'Google' },
  'Google Gemini': { iconSlug: 'google', fallbackInitials: 'GG', label: 'Google Gemini' },
  Meta: { iconSlug: 'meta', fallbackInitials: 'ME', label: 'Meta' },
  Microsoft: { iconSlug: 'microsoft', fallbackInitials: 'MS', label: 'Microsoft' },
  NVIDIA: { iconSlug: 'nvidia', fallbackInitials: 'NV', label: 'NVIDIA' },
  Perplexity: { iconSlug: 'perplexity', fallbackInitials: 'PX', label: 'Perplexity' },
  Qwen: { iconSlug: 'alibabacloud', fallbackInitials: 'QW', label: 'Qwen' },
  DeepSeek: { iconSlug: 'deepseek', fallbackInitials: 'DS', label: 'DeepSeek' },
  Sourceful: { fallbackInitials: 'SO', label: 'Sourceful' },
  Liquid: { fallbackInitials: 'LI', label: 'Liquid' },
  'Black Forest Labs': { fallbackInitials: 'FL', label: 'Black Forest Labs' },
  'Arcee AI': { fallbackInitials: 'AR', label: 'Arcee AI' },
  Upstage: { fallbackInitials: 'UP', label: 'Upstage' },
  StepFun: { fallbackInitials: 'SF', label: 'StepFun' },
  'Nous Research': { fallbackInitials: 'NR', label: 'Nous Research' },
  'Cognitive Computations': { fallbackInitials: 'CC', label: 'Cognitive Computations' },
  'Z.AI': { fallbackInitials: 'ZA', label: 'Z.AI' },
};

const DIRECT_GEMINI_PREFIX = 'google-direct/';

export function isDirectGeminiModel(modelId: string): boolean {
  return modelId.startsWith(DIRECT_GEMINI_PREFIX);
}

export function getDirectGeminiModelName(modelId: string): string {
  if (!isDirectGeminiModel(modelId)) return modelId;
  return modelId.slice(DIRECT_GEMINI_PREFIX.length);
}

export const CATEGORY_META: Record<ModelCapabilityType, { label: string; icon: ReactNode }> = {
  chat: { label: 'Chat Model', icon: <MessageSquareText className="h-3.5 w-3.5" /> },
  reasoning: { label: 'Reasoning Model', icon: <BrainCircuit className="h-3.5 w-3.5" /> },
  coding: { label: 'Coding Model', icon: <Code2 className="h-3.5 w-3.5" /> },
  vision: { label: 'Vision Model', icon: <ImageIcon className="h-3.5 w-3.5" /> },
  'image-generation': { label: 'Image Generation Model', icon: <ImageIcon className="h-3.5 w-3.5" /> },
  multimodal: { label: 'Multimodal Model', icon: <PanelsTopLeft className="h-3.5 w-3.5" /> },
};

export const SPECIALIZATION_META: Record<ModelSpecialization, { label: string; icon: ReactNode; order: number }> = {
  'general-chat': { label: 'General Chat', icon: <MessageSquareText className="h-3.5 w-3.5" />, order: 0 },
  'fast-chat': { label: 'Fast Models', icon: <Rocket className="h-3.5 w-3.5" />, order: 1 },
  reasoning: { label: 'Reasoning Models', icon: <BrainCircuit className="h-3.5 w-3.5" />, order: 2 },
  coding: { label: 'Coding Models', icon: <Code2 className="h-3.5 w-3.5" />, order: 3 },
  vision: { label: 'Vision Models', icon: <ImageIcon className="h-3.5 w-3.5" />, order: 4 },
  'image-generation': { label: 'Image Generation', icon: <ImageIcon className="h-3.5 w-3.5" />, order: 5 },
  multimodal: { label: 'Multimodal', icon: <PanelsTopLeft className="h-3.5 w-3.5" />, order: 6 },
};

export function getProviderMeta(provider: string): ProviderMeta {
  const meta = PROVIDER_META[provider];
  if (meta) {
    return meta;
  }

  const initials = provider
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
    .slice(0, 2) || DEFAULT_PROVIDER_META.fallbackInitials;

  return {
    label: provider,
    fallbackInitials: initials,
  };
}

export function getProviderIconSrc(provider: string): string | null {
  const meta = getProviderMeta(provider);
  if (!meta.iconSlug) return null;
  return `https://cdn.simpleicons.org/${meta.iconSlug}`;
}

export function getModelById(modelId: string): OpenRouterModel | undefined {
  return OPENROUTER_MODELS.find((model) => model.id === modelId);
}

export function groupModelsByProvider(models: OpenRouterModel[]): Record<string, OpenRouterModel[]> {
  return models.reduce<Record<string, OpenRouterModel[]>>((acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  }, {});
}

export function groupModelsBySpecialization(models: OpenRouterModel[]): Array<{
  specialization: ModelSpecialization;
  models: OpenRouterModel[];
}> {
  const grouped = models.reduce<Record<ModelSpecialization, OpenRouterModel[]>>((acc, model) => {
    if (!acc[model.specialization]) {
      acc[model.specialization] = [];
    }
    acc[model.specialization].push(model);
    return acc;
  }, {
    'general-chat': [],
    'fast-chat': [],
    reasoning: [],
    coding: [],
    vision: [],
    'image-generation': [],
    multimodal: [],
  });

  return Object.entries(grouped)
    .map(([specialization, specializationModels]) => ({
      specialization: specialization as ModelSpecialization,
      models: specializationModels.sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((entry) => entry.models.length > 0)
    .sort((a, b) => SPECIALIZATION_META[a.specialization].order - SPECIALIZATION_META[b.specialization].order);
}

export function getFallbackCandidates(): OpenRouterModel[] {
  return [...OPENROUTER_MODELS].sort((a, b) => a.fallbackPriority - b.fallbackPriority);
}