import React, { useRef, useEffect } from 'react';
import { Message } from '../types';
import { UserMessage } from './UserMessage';
import { AIMessage } from './AIMessage';
import { WelcomeScreen } from './WelcomeScreen';

interface MessageListProps {
  messages: Message[];
  onSuggestionClick: (suggestion: string) => void;
}

export const MessageList: React.FC<MessageListProps> = ({ 
  messages, 
  onSuggestionClick 
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive or streaming updates
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (messages.length === 0) {
    return <WelcomeScreen onSuggestionClick={onSuggestionClick} />;
  }

  return (
    <div 
      ref={scrollRef}
      className="flex-1 overflow-y-auto scroll-smooth relative z-10"
    >
      <div className="py-8">
        {messages.map((message) => (
          <div key={message.id}>
            {message.role === 'user' ? (
              <UserMessage message={message} />
            ) : (
              <AIMessage message={message} />
            )}
          </div>
        ))}
        <div ref={messagesEndRef} className="h-4" />
      </div>
    </div>
  );
};
