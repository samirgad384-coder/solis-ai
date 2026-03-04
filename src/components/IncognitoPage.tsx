import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Message } from '../types';
import { ChatComposer } from './ChatComposer';
import { SolisAvatar, SolisMood } from './SolisAvatar';
import { buildSolisSystemPrompt } from '../ai/prompts/modelPrompts';
import { OpenRouterModel } from '../ai/models/registry';

interface IncognitoPageProps {
  onBack: () => void;
  availableModels: OpenRouterModel[];
}

export function IncognitoPage({ onBack, availableModels }: IncognitoPageProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModel, setActiveModel] = useState('anthropic/claude-3.5-sonnet');
  const [avatarMood, setAvatarMood] = useState<SolisMood>('idle');
  const [avatarTick, setAvatarTick] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const OPENROUTER_API_KEY =
    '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';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const hasMessages = messages.length > 0;
  const greetingLine = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 6) return 'Good night';
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  useEffect(() => {
    if (isStreaming) {
      setAvatarMood('thinking');
      return;
    }

    if (hasMessages) {
      setAvatarMood('idle');
      return;
    }

    const moods: SolisMood[] = ['idle', 'speaking', 'idle', 'thinking'];
    let index = 0;
    const interval = window.setInterval(() => {
      index = (index + 1) % moods.length;
      setAvatarMood(moods[index]);
      setAvatarTick((prev) => prev + 1);
    }, 2200);

    return () => window.clearInterval(interval);
  }, [isStreaming, hasMessages]);

  const handleSend = async (rawMessage: string) => {
    const content = rawMessage.trim();
    if (!content || isStreaming) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    const assistantMessageId = (Date.now() + 1).toString();

    const conversationForRequest = [...messages, userMessage];

    setMessages(prev => [
      ...prev,
      userMessage,
      {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        isStreaming: true,
      },
    ]);
    setIsStreaming(true);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Solis Incognito',
        },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            {
              role: 'system',
              content: `${buildSolisSystemPrompt(activeModel)}\n\nYou are in incognito mode. Reply normally with full help, but never imply storage. Session is temporary and private.`,
            },
            ...conversationForRequest.map((message) => ({
              role: message.role,
              content: message.content,
            })),
          ],
          stream: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API Error ${response.status}: ${errText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let fullContent = '';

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
            if (!delta) continue;

            fullContent += delta;

            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? { ...msg, content: fullContent }
                  : msg,
              ),
            );
          } catch {
            // Ignore malformed streamed lines.
          }
        }
      }

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId ? { ...msg, isStreaming: false } : msg,
        ),
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, isStreaming: false } : msg,
          ),
        );
      } else {
        const errMsg = error instanceof Error ? error.message : 'Unknown error';
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? {
                  ...msg,
                  isStreaming: false,
                  content: `Sorry, I hit an error while replying in incognito mode.\n\n\`\`\`\n${errMsg}\n\`\`\``,
                }
              : msg,
          ),
        );
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#141517] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_38%,rgba(154,255,73,0.08),transparent_72%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(20,21,23,0.58),rgba(20,21,23,0.9))]" />

      {/* Back Button */}
      <button
        onClick={onBack}
        className="absolute left-4 top-4 z-50 rounded-lg p-2 text-white/60 transition-colors duration-150 hover:bg-white/10 hover:text-white"
        aria-label="Back to main chat"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      {/* Incognito Indicator */}
      <div className="absolute right-4 top-4 z-50 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 backdrop-blur-sm">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Incognito</span>
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-20">
        <div className={`mx-auto w-full max-w-[720px] ${messages.length === 0 ? 'flex min-h-full flex-col items-center justify-center pb-20' : 'pb-8'}`}>
          {/* Messages */}
          {messages.map((message) => (
            <div
              key={message.id}
              className={`mb-6 ${
                message.role === 'user' ? 'flex justify-end' : 'flex justify-start'
              }`}
            >
              {message.role === 'user' ? (
                <div className="max-w-[85%] rounded-2xl rounded-br-md border border-white/10 bg-white/10 px-5 py-3 text-white/95 backdrop-blur-sm">
                  <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              ) : (
                <div className="max-w-[85%]">
                  <p className="text-[15px] leading-relaxed text-white/90 whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              )}
            </div>
          ))}

          {/* Empty State / Greeting */}
          {messages.length === 0 && (
            <div className="incognito-fade-in flex flex-col items-center justify-center py-16 text-center">
              <div className="incognito-avatar-glow mb-6">
                <SolisAvatar
                  key={avatarTick}
                  mood={avatarMood}
                  size="lg"
                  className={`incognito-mascot ${avatarMood === 'speaking' ? 'incognito-mascot-laugh' : 'incognito-mascot-dance'}`}
                />
              </div>
              <h1 className="font-display text-[34px] leading-tight tracking-[-0.02em] text-white/92 sm:text-[40px]">
                {greetingLine}, whoever you are
              </h1>
              <p className="mt-3 text-sm text-white/48 sm:text-base">
                Solis is ready to joke, think, and help in private.
              </p>
            </div>
          )}

          {/* Streaming Indicator */}
          {isStreaming && (
            <div className="flex items-center gap-1.5 text-white/60 mt-4">
              <span className="w-2 h-2 bg-white/60 rounded-full animate-pulse" />
              <span className="text-sm">Thinking...</span>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      {/* Composer - shared with main chat for identical design */}
      <div className="relative z-10 pb-2">
        <ChatComposer
          onSend={handleSend}
          isStreaming={isStreaming}
          onStop={() => abortControllerRef.current?.abort()}
          currentModel={activeModel}
          onModelChange={setActiveModel}
          availableModels={availableModels}
          isIncognito
        />
        <p className="-mt-2 pb-4 text-center text-xs text-white/35">
          Chats in this mode are not saved.
        </p>
      </div>
    </div>
  );
}
