import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioWaveform,
  Loader2,
  Mic,
  MicOff,
  Paperclip,
  Send,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';

const languages = ['Ara', 'Eng', 'Fra', 'Esp'] as const;
const assistants = ['Assistant', 'Coach', 'Analyst'] as const;
const languageToSpeechCode: Record<(typeof languages)[number], string> = {
  Ara: 'ar-SA',
  Eng: 'en-US',
  Fra: 'fr-FR',
  Esp: 'es-ES',
};

type VoiceStatus = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

interface VoicePageProps {
  onSendVoice: (message: string) => Promise<void> | void;
  isProcessing: boolean;
  latestAssistantMessage: string;
  language: string;
}

type SpeechRecognitionCtor = new () => {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

interface SpeechRecognitionEvent extends Event {
  results: {
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
    length: number;
  };
}

export function VoicePage({ onSendVoice, isProcessing, latestAssistantMessage, language }: VoicePageProps) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [languageIndex, setLanguageIndex] = useState(0);
  const [assistantIndex, setAssistantIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceStyle, setVoiceStyle] = useState<'balanced' | 'expressive'>('balanced');
  const [energyLevel, setEnergyLevel] = useState(0.18);
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('You may start speaking');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimeoutRef = useRef<number | null>(null);
  const speakingTimeoutRef = useRef<number | null>(null);
  const recognitionStartingRef = useRef(false);
  const manualStopRef = useRef(false);
  const shouldKeepListeningRef = useRef(false);
  const ttsUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lastSpokenMessageRef = useRef('');
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const isListening = voiceStatus === 'listening';

  const statusText = useMemo(() => {
    if (voiceStatus === 'listening') return 'Listening... speak naturally';
    if (voiceStatus === 'processing') return 'Processing your request...';
    if (voiceStatus === 'speaking') return 'Solis is speaking...';
    if (voiceStatus === 'error') return 'Voice mode needs attention';
    if (transcript.trim()) return 'Voice captured successfully';
    return statusMessage;
  }, [voiceStatus, transcript, statusMessage]);

  const activeLanguage = languages[languageIndex];
  const activeAssistant = assistants[assistantIndex];

  const languageFromSettings = useMemo(() => {
    const lang = language.toLowerCase();
    if (lang.startsWith('ar')) return 'Ara';
    if (lang.startsWith('fr')) return 'Fra';
    if (lang.startsWith('es')) return 'Esp';
    return 'Eng';
  }, [language]);

  useEffect(() => {
    const idx = languages.findIndex((item) => item === languageFromSettings);
    if (idx >= 0) {
      setLanguageIndex(idx);
    }
  }, [languageFromSettings]);

  const clearSilenceTimeout = () => {
    if (silenceTimeoutRef.current) {
      window.clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
  };

  const clearSpeakingTimeout = () => {
    if (speakingTimeoutRef.current) {
      window.clearTimeout(speakingTimeoutRef.current);
      speakingTimeoutRef.current = null;
    }
  };

  const stopSpeaking = () => {
    clearSpeakingTimeout();
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
    ttsUtteranceRef.current = null;
    if (voiceStatus === 'speaking') {
      setVoiceStatus('idle');
      setStatusMessage('Ready to listen again');
    }
  };

  const stopAudioAnalysis = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    analyserRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    setEnergyLevel(0.18);
    clearSilenceTimeout();
  };

  const startAudioAnalysis = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((acc, value) => acc + value, 0);
        const average = sum / dataArray.length;
        const normalized = Math.max(0.1, Math.min(1, average / 110));
        setEnergyLevel(normalized);
        animationFrameRef.current = requestAnimationFrame(tick);
      };

      animationFrameRef.current = requestAnimationFrame(tick);
    } catch {
      setEnergyLevel(0.4);
      setVoiceStatus('error');
      setErrorMessage('Microphone access denied. Please allow microphone permission in your browser settings.');
      setStatusMessage('Microphone permission required');
      shouldKeepListeningRef.current = false;
    }
  };

  const stopSpeechRecognition = () => {
    clearSilenceTimeout();
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    recognitionStartingRef.current = false;
  };

  const stopListening = (reason: 'manual' | 'silence' | 'error' = 'manual') => {
    manualStopRef.current = true;
    shouldKeepListeningRef.current = false;
    stopSpeechRecognition();
    stopAudioAnalysis();
    setVoiceStatus(reason === 'error' ? 'error' : 'idle');
    if (reason === 'silence') {
      setStatusMessage('Silence detected. Ready for your next prompt.');
    } else if (reason !== 'error') {
      setStatusMessage('Voice mode paused');
    }
  };

  const startSpeechRecognition = () => {
    const SpeechRecognition =
      (window as Window & { webkitSpeechRecognition?: SpeechRecognitionCtor; SpeechRecognition?: SpeechRecognitionCtor })
        .SpeechRecognition ||
      (window as Window & { webkitSpeechRecognition?: SpeechRecognitionCtor; SpeechRecognition?: SpeechRecognitionCtor })
        .webkitSpeechRecognition;

    if (!SpeechRecognition || recognitionStartingRef.current) return;

    recognitionStartingRef.current = true;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageToSpeechCode[activeLanguage];

    recognition.onresult = (event) => {
      clearSilenceTimeout();
      let draft = '';
      let hasFinal = false;
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        draft += result[0].transcript;
        if (result.isFinal) {
          hasFinal = true;
        }
      }
      const normalized = draft.trim();
      setTranscript(normalized);
      setDraft(normalized);

      if (hasFinal) {
        silenceTimeoutRef.current = window.setTimeout(() => {
          stopListening('silence');
        }, 1400);
      }
    };

    recognition.onerror = () => {
      setVoiceStatus('error');
      setStatusMessage('Voice recognition error. Try again.');
      setErrorMessage('Voice recognition failed. Please check your microphone and connection.');
      stopListening('error');
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      recognitionStartingRef.current = false;

      if (shouldKeepListeningRef.current && !manualStopRef.current) {
        startSpeechRecognition();
        return;
      }

      if (voiceStatus === 'listening') {
        setVoiceStatus('idle');
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      recognitionStartingRef.current = false;
    }
  };

  const startListening = async () => {
    if (voiceStatus === 'listening') return;

    stopSpeaking();
    manualStopRef.current = false;
    shouldKeepListeningRef.current = true;
    setErrorMessage(null);
    setVoiceStatus('listening');
    setStatusMessage('Listening...');
    await startAudioAnalysis();
    if (!isMuted) {
      startSpeechRecognition();
    }
  };

  const submitVoicePrompt = async () => {
    const text = draft.trim();
    if (!text || isProcessing) return;

    stopListening('manual');
    setVoiceStatus('processing');
    setStatusMessage('Processing your request...');

    try {
      await onSendVoice(text);
      setDraft('');
      setTranscript('');
      setStatusMessage('Waiting for AI response...');
    } catch {
      setVoiceStatus('error');
      setStatusMessage('Could not send voice prompt');
      setErrorMessage('Could not send your request. Please try again.');
    }
  };

  const speakAssistantMessage = (text: string) => {
    if (!text.trim() || isMuted || !autoSpeak) return;

    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageToSpeechCode[activeLanguage];
    utterance.rate = voiceStyle === 'expressive' ? 1.03 : 0.96;
    utterance.pitch = voiceStyle === 'expressive' ? 1.08 : 1;
    utterance.onstart = () => {
      setVoiceStatus('speaking');
      setStatusMessage('Speaking response...');
    };
    utterance.onend = () => {
      ttsUtteranceRef.current = null;
      setVoiceStatus('idle');
      setStatusMessage('You may start speaking');
    };
    utterance.onerror = () => {
      ttsUtteranceRef.current = null;
      setVoiceStatus('error');
      setStatusMessage('Audio playback failed');
      setErrorMessage('Text-to-speech playback failed in this browser.');
    };

    ttsUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const cycleLanguage = () => {
    setLanguageIndex((prev) => (prev + 1) % languages.length);
  };

  const cycleAssistant = () => {
    setAssistantIndex((prev) => (prev + 1) % assistants.length);
  };

  useEffect(() => {
    return () => {
      clearSpeakingTimeout();
      stopSpeaking();
      stopSpeechRecognition();
      stopAudioAnalysis();
    };
  }, []);

  useEffect(() => {
    if (!isListening) return;
    stopSpeechRecognition();
    startSpeechRecognition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageIndex]);

  useEffect(() => {
    if (isProcessing) {
      setVoiceStatus('processing');
      setStatusMessage('Processing your request...');
      return;
    }

    if (!latestAssistantMessage || latestAssistantMessage === lastSpokenMessageRef.current) {
      return;
    }

    lastSpokenMessageRef.current = latestAssistantMessage;
    speakAssistantMessage(latestAssistantMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProcessing, latestAssistantMessage]);

  useEffect(() => {
    if (!isMuted) return;
    stopSpeaking();
    setStatusMessage('Playback muted');
  }, [isMuted]);

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="voice-bottom-gradient" />
        <div className="voice-bottom-wave voice-bottom-wave-a" />
        <div className="voice-bottom-wave voice-bottom-wave-b" />

        <div className="voice-ambient-orb voice-ambient-orb-a" />
        <div className="voice-ambient-orb voice-ambient-orb-b" />
        <div className="voice-ambient-orb voice-ambient-orb-c" />
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-6">
        <div className="voice-center-shell flex flex-col items-center gap-4 text-center">
          <div className="flex items-end gap-1.5" aria-hidden="true">
            <span className={`voice-bar ${isListening ? 'voice-bar-live' : ''}`} style={{ ['--voice-energy' as string]: `${energyLevel}` }} />
            <span className={`voice-bar voice-bar-delay-1 ${isListening ? 'voice-bar-live' : ''}`} style={{ ['--voice-energy' as string]: `${energyLevel}` }} />
            <span className={`voice-bar voice-bar-delay-2 ${isListening ? 'voice-bar-live' : ''}`} style={{ ['--voice-energy' as string]: `${energyLevel}` }} />
            <span className={`voice-bar voice-bar-delay-3 ${isListening ? 'voice-bar-live' : ''}`} style={{ ['--voice-energy' as string]: `${energyLevel}` }} />
            <span className={`voice-bar voice-bar-delay-4 ${isListening ? 'voice-bar-live' : ''}`} style={{ ['--voice-energy' as string]: `${energyLevel}` }} />
          </div>
          <p className="text-3xl font-semibold tracking-tight text-[hsl(var(--foreground))] sm:text-[34px]">{statusText}</p>
          <p className="text-sm text-[hsl(var(--foreground-muted))] max-w-xl">
            {errorMessage
              ? errorMessage
              : transcript.trim()
              ? transcript
              : 'Solis voice workspace is private and responsive.'}
          </p>
        </div>
      </div>

      <div className="relative z-20 px-4 pb-6 sm:px-8 sm:pb-8">
        <div className="voice-dock mx-auto w-full max-w-4xl rounded-[28px] border border-[hsl(var(--border))] bg-[hsl(var(--background-paper))]/90 p-4 shadow-[var(--shadow-lg)] backdrop-blur-sm">
          <p className="px-2 pb-3 text-2xl font-medium leading-tight text-[hsl(var(--foreground-muted))] sm:text-[30px]">How can Solis help?</p>

          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={2}
            placeholder="Speak or type your message here..."
            className="mb-3 w-full rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background))]/70 px-4 py-3 text-sm text-[hsl(var(--foreground))] outline-none transition focus:border-[hsl(var(--accent))]/55"
          />

          {selectedFileName && (
            <div className="mb-3 flex items-center justify-between rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))]/70 px-3 py-2 text-sm text-[hsl(var(--foreground-muted))]">
              <span className="truncate">Attached: {selectedFileName}</span>
              <button
                type="button"
                className="text-xs font-medium text-[hsl(var(--foreground))]"
                onClick={() => setSelectedFileName(null)}
              >
                Remove
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*,application/pdf,.doc,.docx,.txt,.md"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  setSelectedFileName(file ? file.name : null);
                }}
              />

              <button
                className="voice-control-btn"
                aria-label="Attach file"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="h-4 w-4" />
              </button>

              <button
                className={
                  voiceStyle === 'expressive' ? 'voice-control-btn voice-control-btn-active' : 'voice-control-btn'
                }
                aria-label="Audio style options"
                onClick={() => setVoiceStyle((prev) => (prev === 'balanced' ? 'expressive' : 'balanced'))}
              >
                <AudioWaveform className="h-4 w-4" />
              </button>

              <button
                className={`voice-control-btn ${isListening ? 'voice-control-btn-active' : ''}`}
                aria-label={isListening ? 'Stop listening' : 'Start listening'}
                onClick={() => {
                  if (isListening) {
                    stopListening('manual');
                  } else {
                    void startListening();
                  }
                }}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <button
                className={isMuted ? 'voice-control-btn voice-control-btn-active' : 'voice-control-btn'}
                aria-label="Playback options"
                onClick={() => setIsMuted((prev) => !prev)}
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              <button
                className={autoSpeak ? 'voice-control-btn voice-control-btn-active' : 'voice-control-btn'}
                aria-label="Toggle auto speech playback"
                onClick={() => setAutoSpeak((prev) => !prev)}
              >
                <AudioWaveform className="h-4 w-4" />
              </button>

              <button className="voice-pill-btn" onClick={cycleLanguage} aria-label="Switch language">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{activeLanguage}</span>
                <span className="text-[hsl(var(--foreground-subtle))]">{activeAssistant}</span>
              </button>

              <button className="voice-pill-btn" onClick={cycleAssistant} aria-label="Switch assistant style">
                <span className="text-xs uppercase tracking-[0.08em]">Mode</span>
                <span>{voiceStyle === 'balanced' ? 'Balanced' : 'Expressive'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {(voiceStatus === 'speaking' || voiceStatus === 'processing') && (
                <button
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[hsl(var(--border-strong))] bg-[hsl(var(--background))] px-4 text-sm font-semibold text-[hsl(var(--foreground))] transition hover:bg-[hsl(var(--background-paper))]"
                  onClick={stopSpeaking}
                >
                  <Square className="mr-1.5 h-3.5 w-3.5 fill-current" />
                  Stop audio
                </button>
              )}

              <button
                className="inline-flex h-10 items-center justify-center rounded-full bg-[hsl(var(--foreground))] px-5 text-sm font-semibold text-[hsl(var(--background))] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!draft.trim() || isProcessing}
                onClick={submitVoicePrompt}
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span className="ml-2">{isProcessing ? 'Processing' : 'Send'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}