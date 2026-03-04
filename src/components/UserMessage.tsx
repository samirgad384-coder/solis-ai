import React from 'react';
import { Message } from '../types';

interface UserMessageProps {
  message: Message;
}

export const UserMessage: React.FC<UserMessageProps> = ({ message }) => {
  return (
    <div className="message-enter py-4 md:py-6">
      <div className="max-w-[720px] mx-auto px-4 md:px-6">
        <div className="flex justify-end">
          <div className="bg-[hsl(var(--chat-bubble-user))] rounded-[20px] rounded-tr-sm px-4 md:px-5 py-3 md:py-3.5 max-w-[90%] md:max-w-[75%]">
            <div className="text-[14px] md:text-[15px] leading-relaxed text-[hsl(var(--foreground))] whitespace-pre-wrap break-words">
              {message.content}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
