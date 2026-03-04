import { useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import { MessageList } from './components/MessageList';
import { ChatComposer } from './components/ChatComposer';
import { SettingsPage } from './components/SettingsPage';
import { IncognitoPage } from './components/IncognitoPage';
import { WaveBackground } from './components/WaveBackground';
import { SolisAvatar } from './components/SolisAvatar';
import { ToolPage } from './components/ToolPage';
import { HistoryPage, HistoryConversation } from './components/HistoryPage';
import { VoicePage } from './components/VoicePage';
import { OfflinePage } from './components/OfflinePage';
import { useChat } from './hooks/useChat';
import { Ghost, Menu, Image as ImageIcon, Folder } from 'lucide-react';
import { SidebarMenuId } from './components/Sidebar';
import { I18nProvider } from './i18n';

type ViewState = 'chat' | 'settings' | 'incognito' | SidebarMenuId;

type ThemeMode = 'light' | 'dark' | 'system';

interface AppSettings {
  profileName: string;
  email: string;
  theme: ThemeMode;
  language: string;
  memoryEnabled: boolean;
  defaultModel: string;
  openRouterApiKey: string;
  geminiApiKey: string;
}

const SETTINGS_STORAGE_KEY = 'solis-app-settings';
const APP_NAME = 'Solis';

const getInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'light';
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
};

const getInitialSettings = (): AppSettings => {
  if (typeof window === 'undefined') {
    return {
      profileName: 'User Solis',
      email: 'user@solis.ai',
      theme: 'light',
      language: 'en',
      memoryEnabled: true,
      defaultModel: 'openrouter/auto',
      openRouterApiKey: '',
      geminiApiKey: '',
    };
  }

  const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
  if (!raw) {
    const browserLang = navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
    return {
      profileName: 'User Solis',
      email: 'user@solis.ai',
      theme: getInitialTheme(),
      language: browserLang,
      memoryEnabled: true,
      defaultModel: 'openrouter/auto',
      openRouterApiKey: '',
      geminiApiKey: '',
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      profileName: parsed.profileName || 'User Solis',
      email: parsed.email || 'user@solis.ai',
      theme: parsed.theme || getInitialTheme(),
      language: parsed.language || 'en',
      memoryEnabled: parsed.memoryEnabled ?? true,
      defaultModel: parsed.defaultModel || 'openrouter/auto',
      openRouterApiKey: parsed.openRouterApiKey || '',
      geminiApiKey: parsed.geminiApiKey || '',
    };
  } catch {
    return {
      profileName: 'User Solis',
      email: 'user@solis.ai',
      theme: getInitialTheme(),
      language: 'en',
      memoryEnabled: true,
      defaultModel: 'openrouter/auto',
      openRouterApiKey: '',
      geminiApiKey: '',
    };
  }
};

export function App() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [currentView, setCurrentView] = useState<ViewState>('chat');
  const [appSettings, setAppSettings] = useState<AppSettings>(getInitialSettings);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const mascotClickCountRef = useRef(0);
  const mascotClickTimerRef = useRef<number | null>(null);
  
  const {
    conversations,
    activeConversation,
    activeConversationId,
    messages,
    isStreaming,
    currentModel,
    availableModels,
    setActiveModel,
    createNewConversation,
    selectConversation,
    deleteConversation,
    sendMessage,
    stopGeneration,
    resetLongTermMemory,
  } = useChat({
    memoryEnabled: appSettings.memoryEnabled,
    apiKey: appSettings.openRouterApiKey,
    geminiApiKey: appSettings.geminiApiKey,
  });

  useEffect(() => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(appSettings));
  }, [appSettings]);

  useEffect(() => {
    const root = document.documentElement;
    const resolvedTheme =
      appSettings.theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : appSettings.theme;

    root.classList.toggle('theme-dark', resolvedTheme === 'dark');
    root.setAttribute('lang', appSettings.language);
    root.setAttribute('dir', appSettings.language === 'ar' ? 'rtl' : 'ltr');
  }, [appSettings.theme, appSettings.language]);

  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (mascotClickTimerRef.current) {
        window.clearTimeout(mascotClickTimerRef.current);
      }
    };
  }, []);

  const simpleConversations = conversations.map(conv => ({
    id: conv.id,
    title: conv.title,
    date: conv.updatedAt,
  }));

  const historyConversations: HistoryConversation[] = conversations.map((conv) => ({
    id: conv.id,
    title: conv.title,
    date: conv.updatedAt,
    messageCount: conv.messages.length,
    model: conv.model,
  }));

  const handleNewChat = () => {
    setCurrentView('chat');
    createNewConversation();
  };

  const handleSelectConversation = (conv: { id: string }) => {
    setCurrentView('chat');
    selectConversation(conv.id);
  };

  const handleMenuSelect = (menu: SidebarMenuId) => {
    setCurrentView(menu);
  };

  const handleSettingsUpdate = (partial: Partial<AppSettings>) => {
    setAppSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.defaultModel && partial.defaultModel !== currentModel) {
        setActiveModel(partial.defaultModel);
      }
      return next;
    });
  };

  const handleClearHistory = () => {
    conversations.forEach((conversation) => {
      deleteConversation(conversation.id);
    });
    resetLongTermMemory();
  };

  const settingsLanguageLabel = useMemo(() => {
    const languageMap: Record<string, string> = {
      ar: appSettings.language === 'ar' ? 'العربية' : 'Arabic',
      en: appSettings.language === 'ar' ? 'الإنجليزية' : 'English',
      es: appSettings.language === 'ar' ? 'الإسبانية' : 'Spanish',
      fr: appSettings.language === 'ar' ? 'الفرنسية' : 'French',
      de: appSettings.language === 'ar' ? 'الألمانية' : 'German',
      zh: appSettings.language === 'ar' ? 'الصينية' : 'Chinese',
      hi: appSettings.language === 'ar' ? 'الهندية' : 'Hindi',
      pt: appSettings.language === 'ar' ? 'البرتغالية' : 'Portuguese',
      ru: appSettings.language === 'ar' ? 'الروسية' : 'Russian',
      ja: appSettings.language === 'ar' ? 'اليابانية' : 'Japanese',
      ko: appSettings.language === 'ar' ? 'الكورية' : 'Korean',
      tr: appSettings.language === 'ar' ? 'التركية' : 'Turkish',
    };
    return languageMap[appSettings.language] || 'English';
  }, [appSettings.language]);

  const handleEnterIncognito = () => {
    setCurrentView('incognito');
  };

  const handleExitIncognito = () => {
    setCurrentView('chat');
  };

  const latestAssistantMessage = useMemo(() => {
    const completedAssistantMessages = activeConversation.messages.filter(
      (message) => message.role === 'assistant' && message.content.trim().length > 0,
    );
    if (completedAssistantMessages.length === 0) return '';
    return completedAssistantMessages[completedAssistantMessages.length - 1].content;
  }, [activeConversation.messages]);

  const handleMascotTripleClick = () => {
    mascotClickCountRef.current += 1;

    if (mascotClickTimerRef.current) {
      window.clearTimeout(mascotClickTimerRef.current);
    }

    mascotClickTimerRef.current = window.setTimeout(() => {
      mascotClickCountRef.current = 0;
    }, 700);

    if (mascotClickCountRef.current === 3) {
      mascotClickCountRef.current = 0;

      if (mascotClickTimerRef.current) {
        window.clearTimeout(mascotClickTimerRef.current);
      }

      setAppSettings((prev) => {
        const resolvedTheme =
          prev.theme === 'system'
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
              ? 'dark'
              : 'light'
            : prev.theme;

        return {
          ...prev,
          theme: resolvedTheme === 'dark' ? 'light' : 'dark',
        };
      });
    }
  };

  const sidebarActiveMenu: SidebarMenuId =
    currentView === 'voice' ||
    currentView === 'imagine' ||
    currentView === 'projects' ||
    currentView === 'history'
      ? currentView
      : 'chat';

  const appText = appSettings.language === 'ar'
    ? {
        thinking: 'سولِس يفكر الآن...',
        incognito: 'التخفي',
        toggleThemeHint: 'اضغط 3 مرات للتبديل بين الوضع الليلي والنهاري',
      }
    : {
        thinking: 'Solis is thinking...',
        incognito: 'Incognito',
        toggleThemeHint: 'Click 3 times to toggle light/dark mode',
      };

  if (currentView === 'incognito') {
    return (
      <I18nProvider language={appSettings.language}>
        <div className="h-screen w-full overflow-hidden">
          <IncognitoPage
            onBack={handleExitIncognito}
            availableModels={availableModels}
          />
        </div>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider language={appSettings.language}>
    <div className="flex h-screen w-full bg-[hsl(var(--background))] overflow-hidden relative">
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 md:hidden transition-opacity" 
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <div className={`
        fixed inset-y-0 left-0 z-50 transform md:relative md:translate-x-0 transition-transform duration-300 ease-in-out
        ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar
          conversations={simpleConversations}
          activeConversationId={activeConversationId}
          activeMenuId={sidebarActiveMenu}
          onNewChat={handleNewChat}
          onMenuSelect={handleMenuSelect}
          onSelectConversation={handleSelectConversation}
          onSettingsClick={() => {
            setCurrentView('settings');
            setIsMobileSidebarOpen(false);
          }}
        />
      </div>

      <div className="flex-1 flex flex-col min-w-0 relative h-full overflow-hidden">
        {currentView === 'chat' && messages.length === 0 && <WaveBackground />}
        
        <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur-sm relative z-10 shrink-0 h-14">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden p-2 -ml-2 text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))] transition-colors"
              onClick={() => setIsMobileSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            {messages.length > 0 && (
              <div className="flex items-center gap-2 text-sm font-medium text-[hsl(var(--foreground-muted))]">
                <button
                  type="button"
                  onClick={handleMascotTripleClick}
                  className="rounded-full transition-transform duration-200 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent))]/50"
                  title={appText.toggleThemeHint}
                  aria-label={appText.toggleThemeHint}
                >
                  <SolisAvatar size="sm" mood={isStreaming ? 'thinking' : 'idle'} />
                </button>
                <span className="hidden sm:inline">
                  {isStreaming && <span className="animate-pulse text-[hsl(var(--accent))]">{appText.thinking}</span>}
                </span>
              </div>
            )}
          </div>

          <button
            onClick={handleEnterIncognito}
            className="p-2 rounded-lg text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] transition-all duration-200 group"
            title={appText.incognito}
            aria-label={appText.incognito}
          >
            <Ghost className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110" />
            <span className="sr-only">{appText.incognito}</span>
          </button>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          {currentView === 'settings' ? (
            <SettingsPage
              onBack={() => setCurrentView('chat')}
              appName={APP_NAME}
              profileName={appSettings.profileName}
              email={appSettings.email}
              theme={appSettings.theme}
              language={appSettings.language}
              languageLabel={settingsLanguageLabel}
              memoryEnabled={appSettings.memoryEnabled}
              defaultModel={appSettings.defaultModel}
              openRouterApiKey={appSettings.openRouterApiKey}
              geminiApiKey={appSettings.geminiApiKey}
              onUpdateSettings={handleSettingsUpdate}
              onClearHistory={handleClearHistory}
            />
          ) : currentView === 'voice' ? (
            <VoicePage
              onSendVoice={sendMessage}
              isProcessing={isStreaming}
              latestAssistantMessage={latestAssistantMessage}
              language={appSettings.language}
            />
          ) : currentView === 'imagine' ? (
            <ToolPage
              title={appSettings.language === 'ar' ? 'استوديو الصور' : 'Imagine Studio'}
              description={
                appSettings.language === 'ar'
                  ? 'ولّد وطوّر الأفكار البصرية وكرّرها. استخدم هذه المساحة لصناعة لوحات المزاج وأوامر الصور والمخرجات النهائية.'
                  : 'Generate, refine, and iterate visual concepts. Use this workspace to create moodboards, prompts, and image outputs.'
              }
              Icon={ImageIcon}
              hint={appSettings.language === 'ar' ? 'مسار توليد الصور مفعل لهذه الجلسة.' : 'Image generation pipeline is active for this session.'}
            />
          ) : currentView === 'projects' ? (
            <ToolPage
              title={appSettings.language === 'ar' ? 'مركز المشاريع' : 'Projects Hub'}
              description={
                appSettings.language === 'ar'
                  ? 'نظّم المهام والملفات وسير عمل الذكاء متعدد الخطوات في عرض مشروع مخصص للأعمال طويلة المدى.'
                  : 'Organize tasks, files, and multi-step AI workstreams in a structured project view built for long-running workflows.'
              }
              Icon={Folder}
              hint={appSettings.language === 'ar' ? 'أنشئ مشروعًا جديدًا من الشريط الجانبي للبدء.' : 'Create a new project from the sidebar to get started.'}
            />
          ) : currentView === 'history' ? (
            <HistoryPage
              conversations={historyConversations}
              activeConversationId={activeConversationId}
              onOpenConversation={(id) => {
                setCurrentView('chat');
                selectConversation(id);
              }}
              onDeleteConversation={deleteConversation}
              onCreateConversation={handleNewChat}
            />
          ) : (
            <>
              {!isOnline ? (
                <OfflinePage onRetry={() => setIsOnline(navigator.onLine)} />
              ) : (
                <>
                  <MessageList
                    messages={messages}
                    onSuggestionClick={sendMessage}
                  />

                  <ChatComposer
                    onSend={sendMessage}
                    isStreaming={isStreaming}
                    onStop={stopGeneration}
                    currentModel={currentModel}
                    onModelChange={setActiveModel}
                    availableModels={availableModels}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
    </I18nProvider>
  );
}
