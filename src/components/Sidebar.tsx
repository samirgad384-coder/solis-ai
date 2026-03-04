"use client";

import * as React from "react";
import {
  Search,
  Plus,
  Hexagon,
  MessageCircle,
  AudioWaveform,
  Image as ImageIcon,
  Folder,
  Clock,
  ChevronLeft,
  User,
  Bot,
  Sparkles,
  Code2,
  Image,
  Mic,
  Workflow,
} from "lucide-react";
import { cn } from "../utils/cn";
import { SolisAvatar } from "./SolisAvatar";
import { useI18n } from "../i18n";

export interface Conversation {
  id: string;
  title: string;
  date: Date;
}

export type SidebarMenuId = "chat" | "voice" | "imagine" | "projects" | "history";

interface SidebarProps {
  conversations?: Conversation[];
  activeConversationId?: string;
  activeMenuId?: SidebarMenuId;
  onNewChat?: () => void;
  onMenuSelect?: (menu: SidebarMenuId) => void;
  onSelectConversation?: (conversation: Conversation) => void;
  onSettingsClick?: () => void;
}

const getInitialCollapsed = () => {
  if (typeof window === "undefined") return false;
  return window.innerWidth < 768;
};

const Sidebar: React.FC<SidebarProps> = ({
  conversations = [],
  activeConversationId,
  activeMenuId,
  onNewChat,
  onMenuSelect,
  onSelectConversation,
  onSettingsClick,
}) => {
  const { t, isRTL } = useI18n();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState<boolean>(getInitialCollapsed);
  const [activeMenu, setActiveMenu] = React.useState<SidebarMenuId>("chat");
  const [isToolsOpen, setIsToolsOpen] = React.useState(false);
  const toolsPanelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setIsSidebarCollapsed(true);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isToolsOpen) {
          setIsToolsOpen(false);
        } else {
          setIsSidebarCollapsed(true);
        }
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        isToolsOpen &&
        toolsPanelRef.current &&
        !toolsPanelRef.current.contains(event.target as Node)
      ) {
        setIsToolsOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isToolsOpen]);

  React.useEffect(() => {
    if (activeMenuId) {
      setActiveMenu(activeMenuId);
    }
  }, [activeMenuId]);

  const handleMenuClick = (menu: SidebarMenuId) => {
    setActiveMenu(menu);
    onMenuSelect?.(menu);
  };

  const aiTools = [
    { id: "agent", name: "AI Agent", description: "Autonomous task runner", icon: Bot },
    { id: "reason", name: "Deep Thinking", description: "Long-form reasoning mode", icon: Sparkles },
    { id: "code", name: "Code Studio", description: "Build and refactor code", icon: Code2 },
    { id: "image", name: "Image Lab", description: "Generate and edit visuals", icon: Image },
    { id: "voice", name: "Voice Mode", description: "Talk to Solis by voice", icon: Mic },
    { id: "flow", name: "Automation", description: "Chain tools into flows", icon: Workflow },
  ];

  const groupedConversations = React.useMemo(() => {
    const groups: { label: string; items: Conversation[] }[] = [];
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const todayItems: Conversation[] = [];
    const yesterdayItems: Conversation[] = [];
    const previousItems: Conversation[] = [];

    conversations.forEach((conversation) => {
      const date = new Date(conversation.date);
      if (date.toDateString() === today.toDateString()) {
        todayItems.push(conversation);
      } else if (date.toDateString() === yesterday.toDateString()) {
        yesterdayItems.push(conversation);
      } else {
        previousItems.push(conversation);
      }
    });

    if (todayItems.length) groups.push({ label: "Today", items: todayItems });
    if (yesterdayItems.length) {
      groups.push({ label: "Yesterday", items: yesterdayItems });
    }
    if (previousItems.length) {
      groups.push({ label: "Previous", items: previousItems });
    }

    return groups;
  }, [conversations]);

  const menuItems = [
    { id: "chat", icon: MessageCircle, label: t('sidebarChat') },
    { id: "voice", icon: AudioWaveform, label: t('sidebarVoice') },
    { id: "imagine", icon: ImageIcon, label: t('sidebarImagine') },
    { id: "projects", icon: Folder, label: t('sidebarProjects') },
    { id: "history", icon: Clock, label: t('sidebarHistory') },
  ] as const;

  const localizedGroupLabel = (label: string) => {
    if (label === 'Today') return t('sidebarToday');
    if (label === 'Yesterday') return t('sidebarYesterday');
    return t('sidebarPrevious');
  };

  const sidebarWidthClass = isSidebarCollapsed ? "w-[70px]" : "w-[260px]";
  const labelVisibility = isSidebarCollapsed
    ? "ml-0 w-0 max-w-0 overflow-hidden opacity-0"
    : "ml-3 max-w-[140px] opacity-100";

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))]",
        "transition-[width] duration-300 ease-in-out overflow-hidden",
        sidebarWidthClass
      )}
      aria-label="Primary sidebar"
    >
      <div className={cn("flex h-16 items-center px-3", isSidebarCollapsed && "justify-center") }>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(var(--background))] ring-1 ring-[hsl(var(--sidebar-border))]">
          <SolisAvatar size="sm" mood="idle" className="h-7 w-7 shrink-0" />
        </div>
        <span
          className={cn(
            "truncate text-xl font-semibold text-[hsl(var(--foreground))] transition-all duration-300",
            labelVisibility
          )}
        >
          {t('sidebarBrand')}
        </span>
      </div>

      <div className="px-3 pb-2">
        <button
          type="button"
          aria-label={t('sidebarSearchAria')}
          title={isSidebarCollapsed ? t('sidebarSearchAria') : undefined}
          className={cn(
            "group flex h-10 w-full items-center rounded-full text-[hsl(var(--foreground-muted))] transition-all duration-200",
            "hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]",
            isSidebarCollapsed ? "justify-center" : "justify-start bg-[hsl(var(--muted))] px-3"
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
              isSidebarCollapsed
                ? "bg-[hsl(var(--background))] ring-1 ring-[hsl(var(--sidebar-border))]"
                : "bg-transparent"
            )}
          >
            <Search className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" />
          </span>
          <span
            className={cn(
              "truncate text-sm transition-all duration-300",
              labelVisibility
            )}
          >
            {t('sidebarSearch')}
          </span>
        </button>
      </div>

      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={onNewChat}
          aria-label={t('sidebarNewChatAria')}
          title={isSidebarCollapsed ? t('sidebarNewChatAria') : undefined}
          className={cn(
            "group flex h-10 w-full items-center rounded-full transition-all duration-200",
            "text-[hsl(var(--foreground))] hover:bg-[hsl(var(--accent-muted))] hover:-translate-y-[1px]",
            isSidebarCollapsed ? "justify-center" : "justify-start bg-[hsl(var(--muted))] px-3"
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
              isSidebarCollapsed
                ? "bg-[hsl(var(--background))] ring-1 ring-[hsl(var(--sidebar-border))]"
                : "bg-transparent"
            )}
          >
            <Plus className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:rotate-90" />
          </span>
          <span
            className={cn(
              "truncate text-[15px] font-medium transition-all duration-300",
              labelVisibility
            )}
          >
            {t('sidebarNewChat')}
          </span>
        </button>
      </div>

      <div className="relative px-3 pb-2" ref={toolsPanelRef}>
        <button
          type="button"
          onClick={() => setIsToolsOpen((prev) => !prev)}
          aria-label={t('sidebarAiTools')}
          title={isSidebarCollapsed ? t('sidebarAiTools') : undefined}
          className={cn(
            "group relative flex h-10 w-full items-center rounded-xl transition-all duration-200",
            isSidebarCollapsed ? "justify-center px-0" : "justify-start px-3",
            isToolsOpen
              ? isSidebarCollapsed
                ? "text-[hsl(var(--foreground))]"
                : "bg-[hsl(var(--accent-muted))] text-[hsl(var(--foreground))]"
              : "text-[hsl(var(--foreground-muted))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
          )}
        >
          <span
            className={cn(
              "relative flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200",
              isToolsOpen
                ? "bg-[hsl(var(--accent-muted))] ring-1 ring-[hsl(var(--sidebar-border))]"
                : "bg-transparent group-hover:bg-[hsl(var(--background))]/80"
            )}
          >
            <Hexagon className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:rotate-12" />
          </span>
          <span
            className={cn(
              "truncate text-[15px] font-medium transition-all duration-300",
              labelVisibility
            )}
          >
            {t('sidebarAiTools')}
          </span>
        </button>

        {isToolsOpen && (
          <div
            className={cn(
              "absolute z-50 mt-2 rounded-2xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--background))] p-2 shadow-[0_14px_36px_rgba(0,0,0,0.12)]",
              isSidebarCollapsed ? "left-[76px] w-[280px]" : "left-3 right-3"
            )}
          >
            <div className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-[0.11em] text-[hsl(var(--foreground-muted))]">
              {t('sidebarAllAiTools')}
            </div>
            <div className="space-y-1">
              {aiTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    className="flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[hsl(var(--muted))]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--sidebar-bg))] text-[hsl(var(--foreground-muted))]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[hsl(var(--foreground))]">
                        {tool.id === 'agent'
                          ? t('toolsAgentName')
                          : tool.id === 'reason'
                          ? t('toolsThinkingName')
                          : tool.id === 'code'
                          ? t('toolsCodeName')
                          : tool.id === 'image'
                          ? t('toolsImageName')
                          : tool.id === 'voice'
                          ? t('toolsVoiceName')
                          : t('toolsAutomationName')}
                      </span>
                      <span className="block truncate text-xs text-[hsl(var(--foreground-muted))]">
                        {tool.id === 'agent'
                          ? t('toolsAgentDesc')
                          : tool.id === 'reason'
                          ? t('toolsThinkingDesc')
                          : tool.id === 'code'
                          ? t('toolsCodeDesc')
                          : tool.id === 'image'
                          ? t('toolsImageDesc')
                          : tool.id === 'voice'
                          ? t('toolsVoiceDesc')
                          : t('toolsAutomationDesc')}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <nav className="space-y-1 px-3 pb-3" aria-label="Sidebar menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleMenuClick(item.id)}
              aria-label={item.label}
              title={isSidebarCollapsed ? item.label : undefined}
              className={cn(
                "group relative flex h-10 w-full items-center rounded-xl transition-all duration-200",
                isSidebarCollapsed ? "justify-center px-0" : "justify-start px-3",
                isActive
                  ? isSidebarCollapsed
                    ? "text-[hsl(var(--foreground))]"
                    : "bg-[hsl(var(--accent-muted))] text-[hsl(var(--foreground))]"
                  : "text-[hsl(var(--foreground-muted))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))] hover:translate-x-[1px]"
              )}
            >
              {isActive && !isSidebarCollapsed && (
                <span className={cn("absolute h-5 w-1 rounded-full bg-[hsl(var(--accent))]/60", isRTL ? 'right-1' : 'left-1')} />
              )}

              <span
                className={cn(
                  "relative flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200",
                  isActive
                    ? "bg-[hsl(var(--accent-muted))] ring-1 ring-[hsl(var(--sidebar-border))]"
                    : "bg-transparent group-hover:bg-[hsl(var(--background))]/80"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-transform duration-200",
                    isActive && item.id === "voice" ? "sidebar-voice-pulse" : "group-hover:scale-110",
                    isActive && item.id === "imagine" ? "sidebar-imagine-float" : ""
                  )}
                />
              </span>
              <span
                className={cn(
                  "truncate text-[15px] font-medium transition-all duration-300",
                  labelVisibility
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto px-3 pb-3 transition-opacity duration-200",
          isSidebarCollapsed ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <div className="border-t border-[hsl(var(--sidebar-border))/0.7] pt-3">
          {groupedConversations.map((group) => (
            <div key={group.label} className="mb-4">
              <h3 className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--foreground-muted))]">
                {localizedGroupLabel(group.label)}
              </h3>
              <div className="space-y-1">
                {group.items.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => onSelectConversation?.(conversation)}
                    className={cn(
                      "flex h-9 w-full items-center rounded-full px-3 text-left text-sm transition-colors",
                      activeConversationId === conversation.id
                        ? "bg-[hsl(var(--accent-muted))] text-[hsl(var(--foreground))]"
                        : "text-[hsl(var(--foreground-muted))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
                    )}
                  >
                    <span className="truncate">{conversation.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-3">
        <div className={cn("flex items-center", isSidebarCollapsed ? "flex-col gap-2" : "justify-between gap-2")}>
          <button
            type="button"
            onClick={onSettingsClick}
            aria-label={t('sidebarUserSettingsAria')}
            title={isSidebarCollapsed ? t('sidebarUserSettingsAria') : undefined}
            className={cn(
              "group relative flex items-center overflow-hidden border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] transition-all duration-250 hover:border-[hsl(var(--accent))/0.45] hover:shadow-[0_10px_24px_rgba(0,0,0,0.08)]",
              isSidebarCollapsed
                ? "h-10 w-10 justify-center rounded-full"
                : "h-11 flex-1 rounded-2xl px-2.5"
            )}
          >
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--accent-muted))] text-[hsl(var(--accent-hover))] ring-1 ring-[hsl(var(--accent))/0.28] transition-transform duration-200 group-hover:scale-105">
              <User className="h-4 w-4" />
            </div>

            <span
              className={cn(
                "min-w-0 transition-all duration-300",
                labelVisibility
              )}
            >
              <span className="block truncate text-sm font-semibold leading-tight">{t('sidebarUserName')}</span>
              <span className="block truncate text-xs text-[hsl(var(--foreground-muted))] leading-tight">{t('sidebarProfileSettings')}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            aria-label={isSidebarCollapsed ? t('sidebarExpand') : t('sidebarCollapse')}
            title={isSidebarCollapsed ? t('sidebarExpand') : t('sidebarCollapse')}
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground-muted))] transition-all duration-300 hover:border-[hsl(var(--accent))/0.4] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]",
              isSidebarCollapsed ? "rotate-180" : "rotate-0"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;