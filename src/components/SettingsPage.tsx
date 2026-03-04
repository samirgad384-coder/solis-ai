import React from 'react';
import { createPortal } from 'react-dom';
import {
  User,
  Sparkles,
  Palette,
  Brain,
  Moon,
  Sun,
  Monitor,
  Globe,
  Trash2,
  ArrowLeft,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useI18n } from '../i18n';

interface SettingsPageProps {
  onBack: () => void;
  appName: string;
  profileName: string;
  email: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
  languageLabel: string;
  memoryEnabled: boolean;
  defaultModel: string;
  openRouterApiKey: string;
  geminiApiKey: string;
  onUpdateSettings: (partial: {
    profileName?: string;
    email?: string;
    theme?: 'light' | 'dark' | 'system';
    language?: string;
    memoryEnabled?: boolean;
    defaultModel?: string;
    openRouterApiKey?: string;
    geminiApiKey?: string;
  }) => void;
  onClearHistory: () => void;
}

const LANGUAGES = [
  { code: 'ar', label: 'Arabic', native: 'العربية' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'es', label: 'Spanish', native: 'Espanol' },
  { code: 'fr', label: 'French', native: 'Francais' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'zh', label: 'Chinese', native: '中文' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'pt', label: 'Portuguese', native: 'Portugues' },
  { code: 'ru', label: 'Russian', native: 'Русский' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'ko', label: 'Korean', native: '한국어' },
  { code: 'tr', label: 'Turkish', native: 'Turkce' },
];

const MODELS = [
  { id: 'openrouter/auto', label: 'Solis Core', description: 'Smart default router' },
  { id: 'google-direct/gemini-2.5-pro', label: 'Gemini 2.5 Pro', description: 'Strongest Google reasoning model' },
  { id: 'google-direct/gemini-2.5-flash', label: 'Gemini 2.5 Flash', description: 'Fast and smart for daily chat' },
  { id: 'google-direct/gemini-2.0-flash', label: 'Gemini 2.0 Flash', description: 'Lightweight real-time responses' },
  { id: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet', description: 'Balanced and reliable' },
  { id: 'openai/gpt-4o', label: 'GPT-4o', description: 'Fast multimodal assistant' },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onBack,
  appName,
  profileName,
  email,
  theme,
  language,
  languageLabel,
  memoryEnabled,
  defaultModel,
  openRouterApiKey,
  geminiApiKey,
  onUpdateSettings,
  onClearHistory,
}) => {
  const { t } = useI18n();
  const [isLanguageOpen, setIsLanguageOpen] = React.useState(false);
  const languageRef = React.useRef<HTMLDivElement | null>(null);
  const languageDropdownRef = React.useRef<HTMLDivElement | null>(null);
  const languageTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 256 });

  const updateDropdownPosition = React.useCallback(() => {
    if (!languageTriggerRef.current) return;
    const rect = languageTriggerRef.current.getBoundingClientRect();
    const width = Math.max(rect.width, 256);
    const viewportPadding = 12;
    const left = Math.min(
      Math.max(viewportPadding, rect.right - width),
      window.innerWidth - width - viewportPadding,
    );

    setDropdownPosition({
      top: rect.bottom + 8,
      left,
      width,
    });
  }, []);

  React.useEffect(() => {
    if (!isLanguageOpen) return;

    updateDropdownPosition();

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideTrigger = languageRef.current?.contains(target);
      const insideDropdown = languageDropdownRef.current?.contains(target);

      if (!insideTrigger && !insideDropdown) {
        setIsLanguageOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLanguageOpen(false);
      }
    };

    const handleWindowChanges = () => {
      updateDropdownPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', handleWindowChanges);
    window.addEventListener('scroll', handleWindowChanges, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', handleWindowChanges);
      window.removeEventListener('scroll', handleWindowChanges, true);
    };
  }, [isLanguageOpen, updateDropdownPosition]);

  const selectedLanguage = LANGUAGES.find((item) => item.code === language);

  return (
    <div className="flex-1 h-full overflow-y-auto relative z-10">
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))] transition-colors text-[14px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('settingsBack')}</span>
          </button>
        </div>

        <h1 className="text-2xl font-semibold text-[hsl(var(--foreground))] mb-8">{t('settingsTitle')}</h1>

        {/* Profile Section */}
        <section className="mb-10">
          <h2 className="text-[13px] font-semibold text-[hsl(var(--foreground-muted))] uppercase tracking-wide mb-4 flex items-center gap-2">
            <User className="w-4 h-4" />
            {t('settingsProfile')}
          </h2>
          
          <div className="bg-[hsl(var(--input-bg))] rounded-xl border border-[hsl(var(--border))] overflow-visible">
            <div className="p-4 border-b border-[hsl(var(--border))] flex items-center justify-between">
              <div>
                <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsDisplayName')}</p>
                <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">{t('settingsDisplayNameHint')}</p>
              </div>
              <input
                value={profileName}
                onChange={(event) => onUpdateSettings({ profileName: event.target.value })}
                className="h-9 w-[180px] rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 text-[13px] text-[hsl(var(--foreground))]"
              />
            </div>
            
            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsEmail')}</p>
                <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">{t('settingsEmailHint')}</p>
              </div>
              <input
                type="email"
                value={email}
                onChange={(event) => onUpdateSettings({ email: event.target.value })}
                className="h-9 w-[220px] rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 text-[13px] text-[hsl(var(--foreground))]"
              />
            </div>
          </div>
        </section>

        {/* Model Preferences */}
        <section className="mb-10">
          <h2 className="text-[13px] font-semibold text-[hsl(var(--foreground-muted))] uppercase tracking-wide mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            {t('settingsModelPrefs')}
          </h2>
          
          <div className="bg-[hsl(var(--input-bg))] rounded-xl border border-[hsl(var(--border))] overflow-visible relative z-20">
            <div className="p-4 border-b border-[hsl(var(--border))]">
              <p className="text-[14px] font-medium text-[hsl(var(--foreground))] mb-1">{t('settingsDefaultModel')}</p>
              <p className="text-[13px] text-[hsl(var(--foreground-subtle))] mb-3">{t('settingsDefaultModelHint')}</p>
              
              <div className="flex flex-col sm:flex-row gap-2">
                {MODELS.map((model) => {
                  const isActive = model.id === defaultModel;
                  return (
                    <button
                      key={model.id}
                      onClick={() => onUpdateSettings({ defaultModel: model.id })}
                      className={`flex-1 p-3 rounded-lg text-left transition-colors ${
                        isActive
                          ? 'border-2 border-[hsl(var(--accent))] bg-[hsl(var(--accent-muted))]'
                          : 'border border-[hsl(var(--border))] hover:border-[hsl(var(--border-strong))]'
                      }`}
                    >
                      <p className="text-[13px] font-medium text-[hsl(var(--foreground))]">{model.label}</p>
                      <p className="text-[11px] text-[hsl(var(--foreground-muted))]">{model.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsMaxResponse')}</p>
                <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">4096 tokens</p>
              </div>
              <button className="text-[13px] text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))] px-3 py-1.5 rounded-lg hover:bg-[hsl(var(--background-paper))] transition-colors">
                {t('settingsChange')}
              </button>
            </div>

            <div className="p-4 border-t border-[hsl(var(--border))] flex flex-col gap-2">
              <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">
                OpenRouter API Key
              </p>
              <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">
                Add a private key here if .env.local is not available in this environment.
              </p>
              <input
                type="password"
                autoComplete="off"
                value={openRouterApiKey}
                onChange={(event) => onUpdateSettings({ openRouterApiKey: event.target.value })}
                placeholder="sk-or-v1-..."
                className="h-10 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 text-[13px] text-[hsl(var(--foreground))]"
              />
            </div>

            <div className="p-4 border-t border-[hsl(var(--border))] flex flex-col gap-2">
              <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">
                Google Gemini API Key
              </p>
              <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">
                Use this key for direct Gemini models (strong Google models without OpenRouter dependency).
              </p>
              <input
                type="password"
                autoComplete="off"
                value={geminiApiKey}
                onChange={(event) => onUpdateSettings({ geminiApiKey: event.target.value })}
                placeholder="AIza..."
                className="h-10 w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 text-[13px] text-[hsl(var(--foreground))]"
              />
            </div>
          </div>
        </section>

        {/* Appearance */}
        <section className="mb-10">
          <h2 className="text-[13px] font-semibold text-[hsl(var(--foreground-muted))] uppercase tracking-wide mb-4 flex items-center gap-2">
            <Palette className="w-4 h-4" />
            {t('settingsAppearance')}
          </h2>
          
          <div className="bg-[hsl(var(--input-bg))] rounded-xl border border-[hsl(var(--border))] overflow-visible relative z-20">
            <div className="p-4 border-b border-[hsl(var(--border))] flex items-center justify-between">
              <div className="flex items-center gap-3">
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-[hsl(var(--foreground-muted))]" />
                ) : theme === 'system' ? (
                  <Monitor className="w-4 h-4 text-[hsl(var(--foreground-muted))]" />
                ) : (
                  <Sun className="w-4 h-4 text-[hsl(var(--foreground-muted))]" />
                )}
                <div>
                  <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsTheme')}</p>
                  <p className="text-[13px] text-[hsl(var(--foreground-subtle))] capitalize">{theme}</p>
                </div>
              </div>
              <div className="inline-flex rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-1">
                {(['light', 'dark', 'system'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onUpdateSettings({ theme: mode })}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      theme === mode
                        ? 'bg-[hsl(var(--accent-muted))] text-[hsl(var(--foreground))]'
                        : 'text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-[hsl(var(--foreground-muted))]" />
                <div>
                  <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsLanguage')}</p>
                  <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">{languageLabel}</p>
                </div>
              </div>
              <div ref={languageRef} className="relative z-40">
                <button
                  ref={languageTriggerRef}
                  onClick={() => setIsLanguageOpen((prev) => !prev)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 text-xs text-[hsl(var(--foreground))]"
                  aria-haspopup="listbox"
                  aria-expanded={isLanguageOpen}
                >
                  <span>{selectedLanguage?.native || languageLabel}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isLanguageOpen ? 'rotate-180' : ''}`} />
                </button>

                {isLanguageOpen && typeof document !== 'undefined' && createPortal(
                  <div
                    ref={languageDropdownRef}
                    className="fixed z-[999] max-h-72 overflow-y-auto rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-1 shadow-[var(--shadow-lg)] animate-in fade-in zoom-in-95 duration-150"
                    style={{
                      top: dropdownPosition.top,
                      left: dropdownPosition.left,
                      width: dropdownPosition.width,
                    }}
                    role="listbox"
                    aria-label="Language options"
                  >
                    {LANGUAGES.map((item) => (
                      <button
                        key={item.code}
                        onClick={() => {
                          onUpdateSettings({ language: item.code });
                          setIsLanguageOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
                        role="option"
                        aria-selected={item.code === language}
                      >
                        <span className="truncate">
                          {item.label} - {item.native}
                        </span>
                        {item.code === language && <Check className="h-4 w-4 text-[hsl(var(--accent))]" />}
                      </button>
                    ))}
                  </div>,
                  document.body,
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Memory Controls */}
        <section className="mb-10">
          <h2 className="text-[13px] font-semibold text-[hsl(var(--foreground-muted))] uppercase tracking-wide mb-4 flex items-center gap-2">
            <Brain className="w-4 h-4" />
            {t('settingsMemoryPrivacy')}
          </h2>
          
          <div className="bg-[hsl(var(--input-bg))] rounded-xl border border-[hsl(var(--border))] overflow-hidden">
            <div className="p-4 border-b border-[hsl(var(--border))]">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsLongTermMemory')}</p>
                <button
                  onClick={() => onUpdateSettings({ memoryEnabled: !memoryEnabled })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    memoryEnabled ? 'bg-[hsl(var(--accent))]' : 'bg-[hsl(var(--border))]'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                      memoryEnabled ? 'right-1' : 'right-6'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">{t('settingsLongTermMemoryHint')}</p>
            </div>
            
            <div className="p-4 border-b border-[hsl(var(--border))] flex items-center justify-between">
              <div>
                <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{t('settingsConversationHistory')}</p>
                <p className="text-[13px] text-[hsl(var(--foreground-subtle))]">{t('settingsSavedOnDevice')}</p>
              </div>
              <button
                onClick={onClearHistory}
                className="text-[13px] text-red-600 hover:text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
              >
                {t('settingsClear')}
              </button>
            </div>
            
            <div className="p-4 flex items-center gap-3 text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
              <Trash2 className="w-4 h-4" />
              <span className="text-[14px] font-medium">{t('settingsDeleteAccount')}</span>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="text-center pt-8 border-t border-[hsl(var(--border))]">
          <p className="text-[12px] text-[hsl(var(--foreground-subtle))]">
            {appName}
          </p>
        </div>
      </div>
    </div>
  );
};