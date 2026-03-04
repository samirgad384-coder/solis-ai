import React, { useState } from 'react';
import { Copy, Check, RefreshCw } from 'lucide-react';
import { Message } from '../types';
import { SolisAvatar } from './SolisAvatar';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useI18n } from '../i18n';

interface AIMessageProps {
  message: Message;
}

export const AIMessage: React.FC<AIMessageProps> = ({ message }) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Custom markdown components for code blocks
  const CodeBlock = ({ node, inline, className, children, ...props }: any) => {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : 'text';
    const code = String(children).replace(/\n$/, '');
    const [codeCopied, setCodeCopied] = useState(false);

    const handleCodeCopy = async () => {
      await navigator.clipboard.writeText(code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    };

    if (!inline) {
      return (
        <div className="code-block-wrapper my-4 rounded-xl overflow-hidden border border-[hsl(var(--border))]">
          <div className="flex items-center justify-between px-4 py-2 bg-[hsl(var(--sidebar-bg))] border-b border-[hsl(var(--border))]">
            <span className="text-xs font-medium text-[hsl(var(--foreground-muted))] uppercase tracking-wide">
              {language}
            </span>
            <button
              onClick={handleCodeCopy}
              className="copy-button flex items-center gap-1.5 px-2 py-1 rounded-md text-xs text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--border))] transition-all duration-150"
            >
              {codeCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{t('composerCopied')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t('composerCopy')}</span>
                </>
              )}
            </button>
          </div>
          <SyntaxHighlighter
            language={language}
            style={oneLight}
            customStyle={{
              margin: 0,
              padding: '1em',
              background: 'hsl(var(--sidebar-bg))',
              fontSize: '13px',
              lineHeight: '1.6',
            }}
            codeTagProps={{
              style: {
                fontFamily: 'SF Mono, Monaco, "Cascadia Code", monospace',
              }
            }}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      );
    }

    return (
      <code
        className="bg-[hsl(var(--background-paper))] px-1.5 py-0.5 rounded text-[13px] font-mono text-[hsl(var(--accent))]"
        {...props}
      >
        {children}
      </code>
    );
  };

  return (
    <div 
      className="message-enter py-4 md:py-6"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="max-w-[720px] mx-auto px-4 md:px-6">
        <div className="flex gap-3 md:gap-4">
          {/* AI Avatar */}
          <div className="flex-shrink-0 mt-0.5">
            <SolisAvatar size="sm" mood={message.isStreaming ? 'speaking' : 'idle'} />
          </div>
          
          {/* Message Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-semibold text-[hsl(var(--foreground))]">Solis</span>
              {message.isStreaming && (
                <span className="text-xs text-[hsl(var(--foreground-muted))]">{t('messageThinking')}</span>
              )}
            </div>
            
            <div className="message-content ai-editorial text-[hsl(var(--foreground))]">
              {message.isStreaming && !message.content.trim() ? (
                <div className="inline-flex items-center gap-2 text-[hsl(var(--foreground-muted))] text-sm">
                  <span>{t('messageThinking')}</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-[hsl(var(--foreground-muted))]" />
                    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-[hsl(var(--foreground-muted))]" />
                    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-[hsl(var(--foreground-muted))]" />
                  </span>
                </div>
              ) : (
                <ReactMarkdown
                  components={{
                    code: CodeBlock,
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              )}
              
              {message.isStreaming && (
                <span className="streaming-cursor" />
              )}
            </div>

            {/* Message Actions */}
            {!message.isStreaming && isHovered && (
              <div className="flex items-center gap-1 mt-3 opacity-0 animate-[fadeIn_150ms_ease_forwards]">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--border))] transition-all duration-150"
                  title={t('composerCopy')}
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? t('composerCopied') : t('composerCopy')}</span>
                </button>
                
                <button
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-[hsl(var(--foreground-muted))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--border))] transition-all duration-150"
                  title={t('composerRetry')}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('composerRetry')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
