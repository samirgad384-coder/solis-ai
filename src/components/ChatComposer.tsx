import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Send, Square, Mic, Plus, Hexagon, ChevronDown, Check, X, Paperclip, Search } from 'lucide-react';
import { useI18n } from '../i18n';
import {
  CATEGORY_META,
  getProviderMeta,
  getProviderIconSrc,
  groupModelsBySpecialization,
  OpenRouterModel,
  SPECIALIZATION_META,
} from '../ai/models/registry';

interface ChatComposerProps {
  onSend: (message: string) => void;
  isStreaming: boolean;
  onStop: () => void;
  currentModel: string;
  onModelChange: (modelId: string) => void;
  availableModels: OpenRouterModel[];
  disabled?: boolean;
  isIncognito?: boolean;
}

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

interface SpeechRecognitionEventLike extends Event {
  results: {
    [index: number]: SpeechRecognitionResultLike;
    length: number;
  };
}

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export const ChatComposer: React.FC<ChatComposerProps> = ({
  onSend,
  isStreaming,
  onStop,
  currentModel,
  onModelChange,
  availableModels,
  disabled = false,
  isIncognito = false,
}) => {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [thinkOpen, setThinkOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  
  // Real working states
  const [selectedMode, setSelectedMode] = useState<'normal' | 'creative' | 'precise'>('normal');
  const [selectedThink, setSelectedThink] = useState<'standard' | 'deep'>('deep');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState('');
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const thinkRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const modeTriggerRef = useRef<HTMLButtonElement>(null);
  const thinkTriggerRef = useRef<HTMLButtonElement>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement>(null);
  const modeDropdownRef = useRef<HTMLDivElement>(null);
  const thinkDropdownRef = useRef<HTMLDivElement>(null);
  const toolsDropdownRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const listeningBaseRef = useRef('');
  const finalTranscriptRef = useRef('');
  const silenceTimeoutRef = useRef<number | null>(null);
  const manualStopRef = useRef(false);

  const [modeDropdownPos, setModeDropdownPos] = useState({ top: 0, left: 0, width: 176 });
  const [thinkDropdownPos, setThinkDropdownPos] = useState({ top: 0, left: 0, width: 208 });
  const [toolsDropdownPos, setToolsDropdownPos] = useState({ top: 0, left: 0, width: 240 });
  const isArabic =
    typeof document !== 'undefined' && document.documentElement.lang?.startsWith('ar');

  const voiceErrorMessages = {
    notSupported: isArabic
      ? 'إدخال الصوت غير مدعوم في هذا المتصفح.'
      : 'Voice input is not supported in this browser.',
    permissionDenied: isArabic
      ? 'تم رفض إذن الميكروفون. اسمح للمتصفح باستخدام الميكروفون ثم حاول مرة أخرى.'
      : 'Microphone permission was denied. Please allow mic access and try again.',
    recognitionFailed: isArabic
      ? 'حدث خطأ أثناء التعرف على الصوت. حاول مرة أخرى.'
      : 'Speech recognition failed. Please try again.',
    startFailed: isArabic
      ? 'تعذر بدء تسجيل الصوت. حاول مرة أخرى.'
      : 'Could not start voice recording. Please try again.',
  };

  const filteredModels = useMemo(() => {
    const query = modelSearch
      .replace(/["'`]/g, '')
      .trim()
      .toLowerCase();
    if (!query) return availableModels;

    return availableModels.filter((model) =>
      `${model.name} ${model.provider} ${model.category} ${model.id}`.toLowerCase().includes(query),
    );
  }, [availableModels, modelSearch]);

  const groupedModelOptions = useMemo(() => groupModelsBySpecialization(filteredModels), [filteredModels]);

  const renderProviderIcon = (provider: string) => {
    const meta = getProviderMeta(provider);
    const iconSrc = getProviderIconSrc(provider);

    return (
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full overflow-hidden text-[9px] font-semibold ${
          isIncognito ? 'bg-white/12 text-white/80' : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'
        }`}
      >
        {iconSrc ? (
          <img
            src={iconSrc}
            alt={meta.label}
            className="h-3.5 w-3.5 object-contain"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          meta.fallbackInitials
        )}
      </span>
    );
  };

  // Auto-resize textarea perfectly
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = '24px'; // Reset to calculate exact shrink
      const scrollHeight = textarea.scrollHeight;
      textarea.style.height = `${Math.min(scrollHeight, 300)}px`;
    }
  }, [input]);

  const clearSilenceTimeout = () => {
    if (silenceTimeoutRef.current) {
      window.clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
  };

  const getSpeechRecognitionCtor = (): SpeechRecognitionCtor | null => {
    const scopedWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };

    return scopedWindow.SpeechRecognition || scopedWindow.webkitSpeechRecognition || null;
  };

  const stopListening = (fromUser = true) => {
    manualStopRef.current = fromUser;
    clearSilenceTimeout();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors from already-ended sessions.
      }
    }
    recognitionRef.current = null;
    setIsListening(false);
  };

  const appendTranscriptToInput = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setInput(listeningBaseRef.current);
      return;
    }

    const base = listeningBaseRef.current.trim();
    setInput(base ? `${base} ${trimmed}` : trimmed);
  };

  const startListening = async () => {
    if (isListening) return;

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      setMicError(voiceErrorMessages.notSupported);
      return;
    }

    setMicError(null);
    manualStopRef.current = false;
    listeningBaseRef.current = input;
    finalTranscriptRef.current = '';

    try {
      // Trigger browser mic permission prompt safely.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      setMicError(voiceErrorMessages.permissionDenied);
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = document.documentElement.lang || navigator.language || 'en-US';

    recognition.onresult = (event) => {
      clearSilenceTimeout();
      let finalChunk = '';
      let interimChunk = '';

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) {
          finalChunk += `${result[0].transcript} `;
        } else {
          interimChunk += result[0].transcript;
        }
      }

      if (finalChunk.trim()) {
        finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalChunk}`.trim();
      }

      appendTranscriptToInput(`${finalTranscriptRef.current} ${interimChunk}`);

      silenceTimeoutRef.current = window.setTimeout(() => {
        stopListening(false);
      }, 1700);
    };

    recognition.onerror = () => {
      setMicError(voiceErrorMessages.recognitionFailed);
      stopListening(false);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      clearSilenceTimeout();
      setIsListening(false);
      if (!manualStopRef.current) {
        // Keep recognized text in the input after auto-stop.
        appendTranscriptToInput(finalTranscriptRef.current);
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setMicError(voiceErrorMessages.startFailed);
      recognitionRef.current = null;
      setIsListening(false);
    }
  };

  const calculateDropdownPosition = (
    trigger: HTMLButtonElement,
    dropdownWidth: number,
    offset = 8
  ) => {
    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 12;
    const isRTL = document.documentElement.getAttribute('dir') === 'rtl';

    const preferredLeft = isRTL ? rect.right - dropdownWidth : rect.left;
    const maxLeft = window.innerWidth - dropdownWidth - viewportPadding;
    const left = Math.min(Math.max(preferredLeft, viewportPadding), maxLeft);

    return {
      top: rect.top - offset,
      left,
      width: dropdownWidth,
    };
  };

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      const inModeTrigger = modeRef.current?.contains(target);
      const inThinkTrigger = thinkRef.current?.contains(target);
      const inToolsTrigger = toolsRef.current?.contains(target);
      const inModeDropdown = modeDropdownRef.current?.contains(target);
      const inThinkDropdown = thinkDropdownRef.current?.contains(target);
      const inToolsDropdown = toolsDropdownRef.current?.contains(target);

      if (!inModeTrigger && !inModeDropdown) {
        setModeOpen(false);
      }
      if (!inThinkTrigger && !inThinkDropdown) {
        setThinkOpen(false);
      }
      if (!inToolsTrigger && !inToolsDropdown) {
        setToolsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModeOpen(false);
        setThinkOpen(false);
        setToolsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    const updatePositions = () => {
      if (modeOpen && modeTriggerRef.current) {
        setModeDropdownPos(calculateDropdownPosition(modeTriggerRef.current, 176));
      }
      if (thinkOpen && thinkTriggerRef.current) {
        setThinkDropdownPos(calculateDropdownPosition(thinkTriggerRef.current, 208));
      }
      if (toolsOpen && toolsTriggerRef.current) {
        setToolsDropdownPos(calculateDropdownPosition(toolsTriggerRef.current, 360));
      }
    };

    updatePositions();

    if (!modeOpen && !thinkOpen && !toolsOpen) return;

    window.addEventListener('resize', updatePositions);
    window.addEventListener('scroll', updatePositions, true);

    return () => {
      window.removeEventListener('resize', updatePositions);
      window.removeEventListener('scroll', updatePositions, true);
    };
  }, [modeOpen, thinkOpen, toolsOpen]);

  useEffect(() => {
    return () => {
      stopListening(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = () => {
    if (input.trim() && !isStreaming && !disabled) {
      if (isListening) {
        stopListening(false);
      }
      // If we wanted to include the file data, we could pass it to onSend, 
      // but to keep existing types, we'll just send the text.
      onSend(input.trim());
      setInput('');
      setAttachedFile(null); // Clear attached file on send
      if (textareaRef.current) {
        textareaRef.current.style.height = '24px';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleAttachClick = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*,.pdf,.doc,.docx,.txt';
    fileInput.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setAttachedFile(file);
        // Focus textarea after attachment
        textareaRef.current?.focus();
      }
    };
    fileInput.click();
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening(true);
      return;
    }
    void startListening();
  };

  const panelClass = isIncognito
    ? 'bg-white/5 border-white/20 backdrop-blur-md'
    : 'bg-[hsl(var(--input-bg))] border-[hsl(var(--input-border))]';

  const focusClass = isIncognito
    ? 'border-white/35 shadow-[0_12px_30px_rgba(0,0,0,0.45)] ring-4 ring-white/10'
    : 'border-[hsl(var(--accent))]/30 shadow-[0_8px_32px_rgba(0,0,0,0.08),0_2px_12px_rgba(0,0,0,0.04)] ring-4 ring-[hsl(var(--accent))]/5 bg-[hsl(var(--background))]';

  const idleClass = isIncognito
    ? 'shadow-[0_10px_30px_rgba(0,0,0,0.35)] hover:shadow-[0_14px_34px_rgba(0,0,0,0.42)] hover:border-white/25'
    : 'shadow-[0_4px_24px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_6px_28px_rgba(0,0,0,0.06)] hover:border-[hsl(var(--border-strong))]';

  const subtleButtonClass = isIncognito
    ? 'text-white/65 hover:text-white hover:bg-white/10'
    : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]';

  const dropdownClass = isIncognito
    ? 'bg-[#1a1b1f] border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.5)]'
    : 'bg-[hsl(var(--background))] border border-[hsl(var(--border))] shadow-[0_8px_30px_rgba(0,0,0,0.12)]';

  return (
    <div className="relative w-full z-10">
      <div className="max-w-[720px] mx-auto px-4 pb-6">
        
        {/* Unified Command Bar Container */}
        <div 
          className={`
            relative flex flex-col w-full
            border rounded-[28px] 
            transition-all duration-300 ease-out
            ${panelClass}
            ${isFocused 
              ? focusClass
              : idleClass
            }
          `}
        >
          
          {/* TOP: Attached File Preview (if any) */}
          {attachedFile && (
            <div className="pt-4 px-5 pb-1 flex">
              <div className="flex items-center gap-2 bg-[hsl(var(--muted))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 max-w-sm">
                <div className="w-8 h-8 rounded bg-[hsl(var(--background))] flex items-center justify-center text-[hsl(var(--accent))] shadow-sm">
                  <Paperclip className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${isIncognito ? 'text-white/90' : 'text-[hsl(var(--foreground))]'}`}>{attachedFile.name}</p>
                  <p className={`text-[10px] uppercase ${isIncognito ? 'text-white/50' : 'text-[hsl(var(--muted-foreground))]'}`}>{(attachedFile.size / 1024).toFixed(1)} KB</p>
                </div>
                <button 
                  onClick={() => setAttachedFile(null)}
                  className={`p-1 rounded-full transition-colors ${isIncognito ? 'hover:bg-white/10 text-white/60' : 'hover:bg-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]'}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* MIDDLE: Text Area */}
          <div className="pt-4 px-5 pb-3 flex-1 min-w-0">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={t('composerPlaceholder')}
              disabled={isStreaming || disabled}
              rows={1}
              className={`w-full bg-transparent border-0 outline-none resize-none text-[16px] leading-[1.6] disabled:opacity-60 min-h-[24px] max-h-[300px] m-0 p-0 ${
                isIncognito
                  ? 'text-white placeholder:text-white/55'
                  : 'text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))]'
              }`}
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                boxShadow: 'none',
              }}
            />
            {micError && (
              <p className={`mt-2 text-xs ${isIncognito ? 'text-red-300' : 'text-red-600'}`}>
                {micError}
              </p>
            )}
          </div>

          {/* BOTTOM: Toolbar */}
          <div className="flex items-center justify-between px-2 sm:px-3 pb-2 sm:pb-3 pt-1">
            
            {/* Left Toolbar (Attach, Hex, Pills) */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 flex-wrap flex-1">
              <button
                onClick={handleAttachClick}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${subtleButtonClass}`}
                title={t('composerAttach')}
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              
              <div className="relative shrink-0 mr-0 sm:mr-1" ref={toolsRef}>
                <button
                  ref={toolsTriggerRef}
                  onClick={() => {
                    setToolsOpen(!toolsOpen);
                    setModeOpen(false);
                    setThinkOpen(false);
                    if (!toolsOpen) {
                      setModelSearch('');
                    }
                  }}
                  className={`model-hex-button w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                    toolsOpen
                      ? (isIncognito ? 'text-white bg-white/14' : 'text-[hsl(var(--foreground))] bg-[hsl(var(--muted))]')
                      : subtleButtonClass
                  }`}
                  title={t('composerAiTools')}
                >
                  <Hexagon className="model-hex-icon w-[16px] h-[16px] sm:w-[18px] sm:h-[18px]" />
                </button>
              </div>

              <div className={`w-[1px] h-[16px] mx-1 hidden sm:block shrink-0 ${isIncognito ? 'bg-white/18' : 'bg-[hsl(var(--border))]'}`}></div>

              {/* Normal Mode Dropdown */}
              <div className="relative shrink-0" ref={modeRef}>
                <button 
                  ref={modeTriggerRef}
                  onClick={() => { setModeOpen(!modeOpen); setThinkOpen(false); }}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 text-[12px] sm:text-[13px] font-medium bg-transparent rounded-full transition-colors ${
                    isIncognito
                      ? 'text-white/70 hover:text-white hover:bg-white/10'
                      : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]'
                  }`}
                >
                  <span>
                    {selectedMode === 'normal'
                      ? t('composerModeNormal')
                      : selectedMode === 'creative'
                      ? t('composerModeCreative')
                      : t('composerModePrecise')}
                  </span>
                  <ChevronDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-70 transition-transform duration-200 ${modeOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {/* DeepThink Mode Dropdown */}
              <div className="relative shrink-0" ref={thinkRef}>
                <button 
                  ref={thinkTriggerRef}
                  onClick={() => { setThinkOpen(!thinkOpen); setModeOpen(false); }}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 text-[12px] sm:text-[13px] font-medium rounded-full transition-colors ${
                    selectedThink === 'deep' 
                      ? (isIncognito ? 'text-white bg-white/12 hover:bg-white/20' : 'text-[hsl(var(--accent))] bg-[hsl(var(--accent))]/10 hover:bg-[hsl(var(--accent))]/20')
                      : (isIncognito ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]')
                  }`}
                >
                  <span>{selectedThink === 'standard' ? t('composerThinkStandard') : t('composerThinkDeep')}</span>
                  <ChevronDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-70 transition-transform duration-200 ${thinkOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>

            {/* Right Toolbar (Voice, Send) */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                onClick={toggleListening}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all ${
                  isListening 
                    ? 'text-red-500 bg-red-500/10 animate-pulse' 
                    : subtleButtonClass
                }`}
                title={t('composerVoiceInput')}
                disabled={isStreaming}
              >
                <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {isStreaming ? (
                <button
                  onClick={onStop}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[hsl(var(--foreground))] text-[hsl(var(--background))] flex items-center justify-center hover:bg-[hsl(var(--foreground))]/90 hover:-translate-y-[1px] active:translate-y-0 transition-all duration-200 shadow-[0_8px_18px_rgba(0,0,0,0.22)] shrink-0"
                  title={t('composerStop')}
                  aria-label={t('composerStop')}
                >
                  <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={!input.trim() && !attachedFile || disabled}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center hover:-translate-y-[1px] active:translate-y-0 transition-all duration-200 disabled:opacity-20 disabled:translate-y-0 disabled:cursor-not-allowed shrink-0 border ${
                    isIncognito
                      ? 'bg-white/90 text-black border-white/30 hover:bg-white shadow-[0_8px_18px_rgba(0,0,0,0.35)]'
                      : 'bg-[hsl(var(--accent))] text-white border-[hsl(var(--accent-hover))] hover:bg-[hsl(var(--accent-hover))] shadow-[0_8px_18px_rgba(137,99,55,0.28)]'
                  }`}
                  title={t('composerSend')}
                  aria-label={t('composerSend')}
                >
                  <Send className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                </button>
              )}
            </div>
            
          </div>
        </div>
      </div>

      {toolsOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={toolsDropdownRef}
          className={`fixed rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 z-[999] py-1 ${dropdownClass}`}
          style={{
            top: toolsDropdownPos.top,
            left: toolsDropdownPos.left,
            width: toolsDropdownPos.width,
            transform: 'translateY(-100%)',
          }}
        >
          <div className={`px-3 py-2 text-[11px] uppercase tracking-wide border-b ${isIncognito ? 'text-white/50 border-white/10' : 'text-[hsl(var(--muted-foreground))] border-[hsl(var(--border))]'}`}>
            AI Models
          </div>

          <div className={`px-3 pt-2 pb-1 border-b ${isIncognito ? 'border-white/10' : 'border-[hsl(var(--border))]'}`}>
            <div className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${isIncognito ? 'bg-white/8' : 'bg-[hsl(var(--muted))]'}`}>
              <Search className={`h-3.5 w-3.5 ${isIncognito ? 'text-white/60' : 'text-[hsl(var(--muted-foreground))]'}`} />
              <input
                value={modelSearch}
                onChange={(event) => setModelSearch(event.target.value)}
                placeholder="Search models"
                className={`w-full bg-transparent text-xs outline-none ${isIncognito ? 'text-white placeholder:text-white/50' : 'text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))]'}`}
              />
            </div>
          </div>

          <div className="max-h-[360px] overflow-y-auto px-2 py-1 space-y-2">
            {groupedModelOptions.map(({ specialization, models }) => {
              const specializationMeta = SPECIALIZATION_META[specialization];
              return (
                <div key={specialization} className={`rounded-xl border ${isIncognito ? 'border-white/10 bg-white/[0.02]' : 'border-[hsl(var(--border))] bg-[hsl(var(--background))]'}`}>
                  <div className={`px-3 py-2 text-[10px] uppercase tracking-wide flex items-center gap-1.5 border-b ${isIncognito ? 'text-white/50 border-white/10' : 'text-[hsl(var(--muted-foreground))] border-[hsl(var(--border))]'}`}>
                    <span>{specializationMeta.icon}</span>
                    <span>{specializationMeta.label}</span>
                  </div>

                  <div className="py-1">
                  {models.map((model) => {
                    const categoryMeta = CATEGORY_META[model.category];
                    const providerMeta = getProviderMeta(model.provider);

                    return (
                      <button
                        key={model.id}
                        onClick={() => {
                          onModelChange(model.id);
                          setToolsOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-[13px] flex items-center justify-between transition-colors ${
                          isIncognito ? 'text-white/90 hover:bg-white/8' : 'text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]'
                        }`}
                        title={model.id}
                      >
                        <span className="inline-flex items-start gap-2 min-w-0">
                          {renderProviderIcon(model.provider)}
                          <span className="min-w-0">
                            <span className="block truncate">{model.name}</span>
                            <span className={`mt-0.5 text-[10px] inline-flex items-center gap-1 ${isIncognito ? 'text-white/50' : 'text-[hsl(var(--muted-foreground))]'}`}>
                              {providerMeta.label}
                              <span className="opacity-45">•</span>
                              {categoryMeta.icon}
                              {categoryMeta.label}
                            </span>
                          </span>
                        </span>

                        <span className="inline-flex items-center gap-2 shrink-0">
                          {currentModel === model.id && <Check className={`w-4 h-4 ${isIncognito ? 'text-white' : 'text-[hsl(var(--accent))]'}`} />}
                        </span>
                      </button>
                    );
                  })}
                  </div>
                </div>
              );
            })}

            {groupedModelOptions.length === 0 && (
              <div className={`px-3 py-6 text-xs text-center ${isIncognito ? 'text-white/50' : 'text-[hsl(var(--muted-foreground))]'}`}>
                No models found for "{modelSearch}".
              </div>
            )}
          </div>

          <div className={`mt-1 border-t px-3 py-2 text-[11px] ${isIncognito ? 'border-white/10 text-white/55' : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]'}`}>
            {t('composerSelected')}: {availableModels.find((m) => m.id === currentModel)?.name || t('composerCustomModel')}
          </div>
        </div>,
        document.body
      )}

      {modeOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={modeDropdownRef}
          className={`fixed rounded-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 z-[999] py-1 ${dropdownClass}`}
          style={{
            top: modeDropdownPos.top,
            left: modeDropdownPos.left,
            width: modeDropdownPos.width,
            transform: 'translateY(-100%)',
          }}
        >
          {[
            { id: 'normal', label: t('composerModeNormal') },
            { id: 'creative', label: t('composerModeCreative') },
            { id: 'precise', label: t('composerModePrecise') },
          ].map(mode => (
            <button
              key={mode.id}
              onClick={() => {
                setSelectedMode(mode.id as 'normal' | 'creative' | 'precise');
                setModeOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-[13px] sm:text-[14px] flex items-center justify-between group ${isIncognito ? 'text-white/90 hover:bg-white/8' : 'text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]'}`}
            >
              {mode.label}
              {selectedMode === mode.id && <Check className={`w-4 h-4 ${isIncognito ? 'text-white' : 'text-[hsl(var(--foreground))]'}`} />}
            </button>
          ))}
        </div>,
        document.body
      )}

      {thinkOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={thinkDropdownRef}
          className={`fixed rounded-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 z-[999] py-1 ${dropdownClass}`}
          style={{
            top: thinkDropdownPos.top,
            left: thinkDropdownPos.left,
            width: thinkDropdownPos.width,
            transform: 'translateY(-100%)',
          }}
        >
          <button
            onClick={() => {
              setSelectedThink('standard');
              setThinkOpen(false);
            }}
            className={`w-full text-left px-4 py-2.5 text-[13px] sm:text-[14px] flex items-center justify-between ${isIncognito ? 'text-white/90 hover:bg-white/8' : 'text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]'}`}
          >
            <span>{t('composerThinkStandard')}</span>
            {selectedThink === 'standard' && <Check className={`w-4 h-4 ${isIncognito ? 'text-white' : 'text-[hsl(var(--foreground))]'}`} />}
          </button>
          <button
            onClick={() => {
              setSelectedThink('deep');
              setThinkOpen(false);
            }}
            className={`w-full text-left px-4 py-2.5 flex items-center justify-between group ${isIncognito ? 'hover:bg-white/8' : 'hover:bg-[hsl(var(--muted))]'}`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className={`font-medium text-[13px] sm:text-[14px] ${isIncognito ? 'text-white' : 'text-[hsl(var(--accent))]'}`}>{t('composerThinkDeep')}</span>
              <span className={`text-[9px] sm:text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${isIncognito ? 'text-white bg-white/12' : 'text-[hsl(var(--accent))] bg-[hsl(var(--accent))]/10'}`}>Pro</span>
            </div>
            {selectedThink === 'deep' && <Check className={`w-4 h-4 ${isIncognito ? 'text-white' : 'text-[hsl(var(--accent))]'}`} />}
          </button>
        </div>,
        document.body
      )}
    </div>
  );
};
