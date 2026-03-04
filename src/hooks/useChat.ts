import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Message, Conversation, StreamingState } from '../types';
import { buildSolisSystemPrompt } from '../ai/prompts/modelPrompts';
import {
  FALLBACK_MODEL_ID,
  getFallbackCandidates,
  getDirectGeminiModelName,
  getModelById,
  isDirectGeminiModel,
  MODEL_STATUS_CACHE_KEY,
  MODEL_STATUS_CACHE_TTL_MS,
  OpenRouterModel,
  OPENROUTER_MODELS,
  ModelAvailabilityStatus,
} from '../ai/models/registry';
import {
  buildMemoryContext,
  clearLongTermMemory,
  loadLongTermMemory,
  rememberUserMessage,
  saveLongTermMemory,
  type MemoryEntry,
} from '../ai/memory/longTermMemory';

const generateId = () => Math.random().toString(36).substring(2, 9);

const DEFAULT_MODEL = FALLBACK_MODEL_ID;
const REQUEST_TIMEOUT_MS = 20000;
const VALIDATION_TIMEOUT_MS = 12000;
const MAX_RETRIES = 1;

interface ModelRuntimeStatus {
  status: ModelAvailabilityStatus;
  lastChecked: number;
  error?: string;
}

const MODEL_IDS = new Set(OPENROUTER_MODELS.map((model) => model.id));

const PERMANENT_MODEL_ERROR_PATTERNS = [
  /developer instruction is not enabled/i,
  /model .* is not available/i,
  /no endpoints found/i,
  /unknown model/i,
  /does not exist/i,
  /invalid_argument/i,
];

function shouldDisableModel(statusCode: number, body: string): boolean {
  if ([400, 404, 409, 410, 422].includes(statusCode)) {
    return true;
  }

  return PERMANENT_MODEL_ERROR_PATTERNS.some((pattern) => pattern.test(body));
}

function buildRequestMessages(
  modelId: string,
  systemPrompt: string,
  currentMessages: Array<{ role: Message['role']; content: string }>,
) {
  const model = getModelById(modelId);
  const supportsSystemPrompt = model?.supportsSystemPrompt !== false;

  if (supportsSystemPrompt) {
    return [
      {
        role: 'system' as const,
        content: systemPrompt,
      },
      ...currentMessages,
    ];
  }

  const userMessages = currentMessages.map((message) => ({ ...message }));
  const firstUserMessageIndex = userMessages.findIndex((message) => message.role === 'user');

  if (firstUserMessageIndex === -1) {
    userMessages.push({
      role: 'user',
      content: `System instructions:\n${systemPrompt}`,
    });
    return userMessages;
  }

  userMessages[firstUserMessageIndex] = {
    ...userMessages[firstUserMessageIndex],
    content: `System instructions:\n${systemPrompt}\n\nUser request:\n${userMessages[firstUserMessageIndex].content}`,
  };

  return userMessages;
}

function loadModelStatusCache(): Record<string, ModelRuntimeStatus> {
  if (typeof window === 'undefined') return {};

  try {
    const raw = localStorage.getItem(MODEL_STATUS_CACHE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, ModelRuntimeStatus>;
    const now = Date.now();
    const filtered: Record<string, ModelRuntimeStatus> = {};

    Object.entries(parsed).forEach(([modelId, status]) => {
      if (!MODEL_IDS.has(modelId)) return;
      if (now - status.lastChecked > MODEL_STATUS_CACHE_TTL_MS) return;
      // Do not persist unavailable models too aggressively across sessions.
      // If a provider was temporarily down, the model should reappear and be retried.
      if (status.status === 'unavailable') return;
      filtered[modelId] = status;
    });

    return filtered;
  } catch {
    return {};
  }
}

interface UseChatOptions {
  memoryEnabled?: boolean;
  apiKey?: string;
  geminiApiKey?: string;
}

function getLanguageForErrors(): 'ar' | 'en' {
  if (typeof document === 'undefined') return 'en';
  const lang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase();
  return lang.startsWith('ar') ? 'ar' : 'en';
}

function getLocalizedGenericError(): string {
  return getLanguageForErrors() === 'ar'
    ? 'حصلت مشكلة، حاول مرة تانية.'
    : 'Something went wrong. Please try again.';
}

function getLocalizedMissingKeyError(): string {
  return getLanguageForErrors() === 'ar'
    ? 'مفتاح API غير موجود. أضف مفتاح OpenRouter أو Gemini من صفحة الإعدادات.'
    : 'API key is missing. Add an OpenRouter or Gemini key from Settings.';
}

export function useChat(options?: UseChatOptions) {
  const memoryEnabled = options?.memoryEnabled ?? true;
  const envApiKey = ((import.meta as { env?: Record<string, string> }).env?.VITE_OPENROUTER_API_KEY || '').trim();
  const settingsApiKey = (options?.apiKey || '').trim();
  const runtimeApiKey = settingsApiKey || envApiKey;
  const envGeminiApiKey = ((import.meta as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY || '').trim();
  const settingsGeminiApiKey = (options?.geminiApiKey || '').trim();
  const runtimeGeminiApiKey = settingsGeminiApiKey || envGeminiApiKey;
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'default',
      title: 'New conversation',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      model: DEFAULT_MODEL,
    }
  ]);
  
  const [activeConversationId, setActiveConversationId] = useState<string>('default');
  const [streaming, setStreaming] = useState<StreamingState>({
    isActive: false,
    content: '',
    messageId: null,
  });
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamAnimationRef = useRef<number | null>(null);
  const streamRenderedContentRef = useRef('');
  const streamFullContentRef = useRef('');
  const streamRequestActiveRef = useRef(false);
  const [longTermMemory, setLongTermMemory] = useState<MemoryEntry[]>(() => loadLongTermMemory());
  const [modelStatuses, setModelStatuses] = useState<Record<string, ModelRuntimeStatus>>(() => {
    const cached = loadModelStatusCache();
    const now = Date.now();
    const base: Record<string, ModelRuntimeStatus> = {};

    OPENROUTER_MODELS.forEach((model) => {
      base[model.id] =
        cached[model.id] || {
          status: model.id === FALLBACK_MODEL_ID ? 'active' : 'loading',
          lastChecked: now,
        };
    });

    return base;
  });
  const modelStatusesRef = useRef(modelStatuses);
  const validationInFlightRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    saveLongTermMemory(longTermMemory);
  }, [longTermMemory]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(MODEL_STATUS_CACHE_KEY, JSON.stringify(modelStatuses));
  }, [modelStatuses]);

  useEffect(() => {
    modelStatusesRef.current = modelStatuses;
  }, [modelStatuses]);

  const memoryContext = useMemo(() => {
    if (!memoryEnabled) return '';
    return buildMemoryContext(longTermMemory);
  }, [memoryEnabled, longTermMemory]);

  const selectableModels = useMemo(() => {
    const hasOpenRouter = Boolean(runtimeApiKey);
    const hasGemini = Boolean(runtimeGeminiApiKey);

    return OPENROUTER_MODELS.filter((model) => {
      const status = modelStatuses[model.id]?.status;
      if (status === 'unavailable') return false;

      if (hasOpenRouter && hasGemini) return true;
      if (hasOpenRouter) return !isDirectGeminiModel(model.id);
      if (hasGemini) return isDirectGeminiModel(model.id);

      // If no key exists yet, keep a minimal safe option visible.
      return model.id === FALLBACK_MODEL_ID;
    });
  }, [modelStatuses, runtimeApiKey, runtimeGeminiApiKey]);

  const activeConversation = conversations.find(c => c.id === activeConversationId) || conversations[0];

  const updateModelStatus = useCallback((modelId: string, next: ModelRuntimeStatus) => {
    setModelStatuses((prev) => ({
      ...prev,
      [modelId]: next,
    }));
  }, []);

  const fetchWithTimeoutAndRetry = useCallback(async (
    input: RequestInfo,
    init: RequestInit,
    timeoutMs: number,
    retries = MAX_RETRIES,
  ) => {
    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt <= retries) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(input, {
          ...init,
          signal: init.signal || controller.signal,
        });
        window.clearTimeout(timeout);

        if (response.ok) {
          return response;
        }

        if (response.status >= 500 || response.status === 429) {
          throw new Error(`Transient API error ${response.status}`);
        }

        return response;
      } catch (error) {
        window.clearTimeout(timeout);
        lastError = error instanceof Error ? error : new Error(String(error));
        if (attempt >= retries) {
          break;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 500 * (attempt + 1)));
      }

      attempt += 1;
    }

    throw lastError || new Error('Request failed');
  }, []);

  const validateModelAvailability = useCallback(async (model: OpenRouterModel) => {
    const isGemini = isDirectGeminiModel(model.id);
    const providerKey = isGemini ? runtimeGeminiApiKey : runtimeApiKey;

    if (!providerKey) {
      // Missing provider key is a configuration issue, not a model availability issue.
      // Do not mark model as unavailable; keep it selectable once the correct key is added.
      return;
    }

    if (validationInFlightRef.current.has(model.id)) {
      return;
    }

    const known = modelStatusesRef.current[model.id];
    if (known?.status === 'active' && Date.now() - known.lastChecked < MODEL_STATUS_CACHE_TTL_MS) {
      return;
    }

    validationInFlightRef.current.add(model.id);
    updateModelStatus(model.id, {
      status: 'loading',
      lastChecked: Date.now(),
    });

    try {
      const response = isGemini
        ? await fetchWithTimeoutAndRetry(
            `https://generativelanguage.googleapis.com/v1beta/models/${getDirectGeminiModelName(model.id)}:generateContent?key=${providerKey}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
                generationConfig: { maxOutputTokens: 8 },
              }),
            },
            VALIDATION_TIMEOUT_MS,
          )
        : await fetchWithTimeoutAndRetry(
            'https://openrouter.ai/api/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${providerKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': 'Solis Workspace',
              },
              body: JSON.stringify({
                model: model.id,
                messages: [{ role: 'user', content: 'ping' }],
                max_tokens: 8,
                stream: false,
              }),
            },
            VALIDATION_TIMEOUT_MS,
          );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Validation failed (${response.status}): ${errorText.slice(0, 140)}`);
      }

      updateModelStatus(model.id, {
        status: 'active',
        lastChecked: Date.now(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unavailable';
      updateModelStatus(model.id, {
        status: 'unavailable',
        lastChecked: Date.now(),
        error: message,
      });
    } finally {
      validationInFlightRef.current.delete(model.id);
    }
  }, [fetchWithTimeoutAndRetry, runtimeApiKey, runtimeGeminiApiKey, updateModelStatus]);

  // We intentionally avoid validating all models at startup.
  // Bulk startup validation causes false negatives from rate limits/provider throttling,
  // which can hide working models from the selector.

  const resolveModelForRequest = useCallback((preferredModelId: string) => {
    const preferredStatus = modelStatuses[preferredModelId]?.status;
    const preferredProviderReady = isDirectGeminiModel(preferredModelId)
      ? Boolean(runtimeGeminiApiKey)
      : Boolean(runtimeApiKey);

    if ((preferredStatus === 'active' || !modelStatuses[preferredModelId]) && preferredProviderReady) {
      return preferredModelId;
    }

    const candidate = getFallbackCandidates().find((model) => {
      const status = modelStatuses[model.id]?.status;
      const providerReady = isDirectGeminiModel(model.id)
        ? Boolean(runtimeGeminiApiKey)
        : Boolean(runtimeApiKey);
      return status === 'active' && providerReady;
    });

    if (candidate?.id) {
      return candidate.id;
    }

    if (runtimeGeminiApiKey) {
      return 'google-direct/gemini-2.5-flash';
    }

    return FALLBACK_MODEL_ID;
  }, [modelStatuses, runtimeApiKey, runtimeGeminiApiKey]);

  const stopStreamAnimation = useCallback(() => {
    if (streamAnimationRef.current) {
      window.clearInterval(streamAnimationRef.current);
      streamAnimationRef.current = null;
    }
  }, []);

  const startStreamAnimation = useCallback((messageId: string) => {
    stopStreamAnimation();

    streamAnimationRef.current = window.setInterval(() => {
      const target = streamFullContentRef.current;
      const current = streamRenderedContentRef.current;

      if (current.length < target.length) {
        // Render 2-5 chars per frame for a fast Claude-like token reveal.
        const remaining = target.length - current.length;
        const step = Math.min(remaining, Math.max(2, Math.ceil(remaining / 18)));
        streamRenderedContentRef.current = target.slice(0, current.length + step);

        setStreaming((prev) =>
          prev.messageId === messageId
            ? { ...prev, content: streamRenderedContentRef.current }
            : prev,
        );
        return;
      }

      if (!streamRequestActiveRef.current) {
        stopStreamAnimation();
      }
    }, 16);
  }, [stopStreamAnimation]);

  const flushRemainingStreamContent = useCallback(async (messageId: string) => {
    const started = Date.now();
    while (Date.now() - started < 4000) {
      if (streamRenderedContentRef.current.length >= streamFullContentRef.current.length) {
        break;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 20));
    }

    if (streamRenderedContentRef.current.length < streamFullContentRef.current.length) {
      streamRenderedContentRef.current = streamFullContentRef.current;
      setStreaming((prev) =>
        prev.messageId === messageId
          ? { ...prev, content: streamRenderedContentRef.current }
          : prev,
      );
    }
  }, []);

  const createNewConversation = useCallback(() => {
    const newConversation: Conversation = {
      id: generateId(),
      title: 'New conversation',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      model: DEFAULT_MODEL,
    };
    setConversations(prev => [newConversation, ...prev]);
    setActiveConversationId(newConversation.id);
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setConversations(prev => {
      const filtered = prev.filter(c => c.id !== id);
      if (filtered.length === 0) {
        const newConv: Conversation = {
          id: generateId(),
          title: 'New conversation',
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          model: DEFAULT_MODEL,
        };
        setActiveConversationId(newConv.id);
        return [newConv];
      }
      if (activeConversationId === id) {
        setActiveConversationId(filtered[0].id);
      }
      return filtered;
    });
  }, [activeConversationId]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || streaming.isActive) return;

    // Add user message
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    const currentMessages = [...activeConversation.messages, userMessage];

    if (memoryEnabled) {
      setLongTermMemory((prev) =>
        rememberUserMessage(prev, userMessage.content, activeConversationId),
      );
    }

    setConversations(prev => prev.map(conv => 
      conv.id === activeConversationId
        ? { ...conv, messages: currentMessages, updatedAt: new Date() }
        : conv
    ));

    // Start streaming
    const messageId = generateId();
    streamRenderedContentRef.current = '';
    streamFullContentRef.current = '';
    streamRequestActiveRef.current = true;
    setStreaming({ isActive: true, content: '', messageId });
    startStreamAnimation(messageId);

    // Create abort controller
    abortControllerRef.current = new AbortController();

    try {
      if (!runtimeApiKey && !runtimeGeminiApiKey) {
        throw new Error('MISSING_AI_API_KEY');
      }

      const preferredModel = activeConversation.model || DEFAULT_MODEL;
      const initialModel = resolveModelForRequest(preferredModel);
      const fallbackPool = getFallbackCandidates()
        .map((model) => model.id)
        .filter((modelId) => {
          if (modelId === initialModel) return false;
          if (isDirectGeminiModel(modelId) && !runtimeGeminiApiKey) return false;
          if (!isDirectGeminiModel(modelId) && !runtimeApiKey) return false;
          return true;
        });

      const modelAttemptOrder = [initialModel, ...fallbackPool];
      const payloadMessages = currentMessages.map((message) => ({
        role: message.role,
        content: message.content,
      }));

      let activeModel = initialModel;
      let response: Response | null = null;
      let lastError: Error | null = null;

      for (const candidateModel of modelAttemptOrder) {
        const status = modelStatusesRef.current[candidateModel]?.status;
        if (candidateModel !== FALLBACK_MODEL_ID && status === 'unavailable') {
          continue;
        }

        activeModel = candidateModel;
        const baseSystemPrompt = buildSolisSystemPrompt(candidateModel);
        const systemPrompt = memoryContext
          ? `${baseSystemPrompt}\n\n${memoryContext}`
          : baseSystemPrompt;

        try {
          const attemptResponse = isDirectGeminiModel(candidateModel)
            ? await fetchWithTimeoutAndRetry(
                `https://generativelanguage.googleapis.com/v1beta/models/${getDirectGeminiModelName(candidateModel)}:generateContent?key=${runtimeGeminiApiKey}`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    systemInstruction: {
                      parts: [{ text: systemPrompt }],
                    },
                    contents: payloadMessages.map((message) => ({
                      role: message.role === 'assistant' ? 'model' : 'user',
                      parts: [{ text: message.content }],
                    })),
                    generationConfig: {
                      temperature: 0.5,
                      maxOutputTokens: 8192,
                    },
                  }),
                  signal: abortControllerRef.current.signal,
                },
                REQUEST_TIMEOUT_MS,
              )
            : await fetchWithTimeoutAndRetry(
                'https://openrouter.ai/api/v1/chat/completions',
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${runtimeApiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': window.location.origin,
                    'X-Title': 'Solis Workspace',
                  },
                  body: JSON.stringify({
                    model: candidateModel,
                    messages: buildRequestMessages(candidateModel, systemPrompt, payloadMessages),
                    stream: true,
                  }),
                  signal: abortControllerRef.current.signal,
                },
                REQUEST_TIMEOUT_MS,
              );

          if (!attemptResponse.ok) {
            const errText = await attemptResponse.text();
            if (candidateModel !== FALLBACK_MODEL_ID && shouldDisableModel(attemptResponse.status, errText)) {
              updateModelStatus(candidateModel, {
                status: 'unavailable',
                lastChecked: Date.now(),
                error: `HTTP ${attemptResponse.status}`,
              });
              continue;
            }
            throw new Error(`API Error ${attemptResponse.status}: ${errText}`);
          }

          response = attemptResponse;
          updateModelStatus(candidateModel, {
            status: 'active',
            lastChecked: Date.now(),
          });
          break;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          lastError = error instanceof Error ? error : new Error(errorMessage);

          if (candidateModel !== FALLBACK_MODEL_ID && shouldDisableModel(500, errorMessage)) {
            updateModelStatus(candidateModel, {
              status: 'unavailable',
              lastChecked: Date.now(),
              error: errorMessage.slice(0, 180),
            });
            continue;
          }

          if (candidateModel !== FALLBACK_MODEL_ID) {
            continue;
          }

          throw lastError;
        }
      }

      if (!response) {
        throw lastError || new Error('No available models could process this request right now.');
      }

      if (activeModel !== preferredModel) {
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === activeConversationId
              ? { ...conv, model: activeModel, updatedAt: new Date() }
              : conv,
          ),
        );
      }

      if (isDirectGeminiModel(activeModel)) {
        const geminiJson = await response.json();
        const geminiText = (
          geminiJson?.candidates?.[0]?.content?.parts || []
        )
          .map((part: { text?: string }) => part.text || '')
          .join('')
          .trim();

        if (!geminiText) {
          throw new Error('Empty Gemini response');
        }

        streamFullContentRef.current = geminiText;
      } else {
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        if (!reader) {
          throw new Error('No response body');
        }

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                streamFullContentRef.current += delta;
              }
            } catch {
              // Skip invalid JSON chunks safely.
            }
          }
        }
      }

      streamRequestActiveRef.current = false;
      await flushRemainingStreamContent(messageId);

      // Complete the message
      const assistantMessage: Message = {
        id: messageId,
        role: 'assistant',
        content: streamRenderedContentRef.current,
        timestamp: new Date(),
      };

      setConversations(prev => prev.map(conv => 
        conv.id === activeConversationId
          ? { ...conv, messages: [...conv.messages, assistantMessage] }
          : conv
      ));

    } catch (error) {
      streamRequestActiveRef.current = false;
      if (error instanceof Error && error.name === 'AbortError') {
        // User stopped generation - save partial content
        const partialContent = streamRenderedContentRef.current || streamFullContentRef.current;
        if (partialContent) {
          const assistantMessage: Message = {
            id: messageId,
            role: 'assistant',
            content: partialContent,
            timestamp: new Date(),
          };
          setConversations(prev => prev.map(conv => 
            conv.id === activeConversationId
              ? { ...conv, messages: [...conv.messages, assistantMessage] }
              : conv
          ));
        }
      } else {
        console.error('Error calling API:', error);
        const rawMessage = error instanceof Error ? error.message : '';
        const friendlyMessage = rawMessage === 'MISSING_AI_API_KEY'
          ? getLocalizedMissingKeyError()
          : getLocalizedGenericError();
        // Show friendly, localized user message (without raw provider/internal details).
        const errorMessage: Message = {
          id: messageId,
          role: 'assistant',
          content: friendlyMessage,
          timestamp: new Date(),
        };
        setConversations(prev => prev.map(conv => 
          conv.id === activeConversationId
            ? { ...conv, messages: [...conv.messages, errorMessage] }
            : conv
        ));
      }
    } finally {
      stopStreamAnimation();
      setStreaming({ isActive: false, content: '', messageId: null });
      abortControllerRef.current = null;
    }

  }, [
    activeConversationId,
    activeConversation.messages,
    activeConversation.model,
    memoryContext,
    memoryEnabled,
    streaming.isActive,
    fetchWithTimeoutAndRetry,
    flushRemainingStreamContent,
    resolveModelForRequest,
    runtimeApiKey,
    runtimeGeminiApiKey,
    startStreamAnimation,
    stopStreamAnimation,
  ]);

  const setActiveModel = useCallback((modelId: string) => {
    if (!MODEL_IDS.has(modelId)) return;

    const status = modelStatusesRef.current[modelId]?.status;
    if (modelId !== FALLBACK_MODEL_ID && status === 'unavailable') {
      return;
    }

    setConversations(prev => prev.map(conv =>
      conv.id === activeConversationId
        ? { ...conv, model: modelId, updatedAt: new Date() }
        : conv
    ));
    const target = OPENROUTER_MODELS.find((model) => model.id === modelId);
    if (target) {
      void validateModelAvailability(target);
    }
  }, [activeConversationId, validateModelAvailability]);

  const stopGeneration = useCallback(() => {
    streamRequestActiveRef.current = false;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const resetLongTermMemory = useCallback(() => {
    clearLongTermMemory();
    setLongTermMemory([]);
  }, []);

  // Combine messages with streaming content
  const displayMessages = [...activeConversation.messages];
  if (streaming.isActive && streaming.messageId) {
    displayMessages.push({
      id: streaming.messageId || 'streaming',
      role: 'assistant',
      content: streaming.content,
      timestamp: new Date(),
      isStreaming: true,
    });
  }

  return {
    conversations,
    activeConversation,
    activeConversationId,
    messages: displayMessages,
    isStreaming: streaming.isActive,
    createNewConversation,
    selectConversation,
    deleteConversation,
    currentModel: activeConversation.model || DEFAULT_MODEL,
    availableModels: selectableModels,
    modelStatuses,
    memoryCount: longTermMemory.length,
    setActiveModel,
    sendMessage,
    stopGeneration,
    resetLongTermMemory,
  };
}
