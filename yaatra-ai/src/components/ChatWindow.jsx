import { useState, useRef, useEffect } from 'react';

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-8 h-8 rounded-full bg-saffron-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">Y</div>
      <div className="bg-white border border-mist rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
        <div className="flex gap-1 items-center h-4">
          <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

function BotMessage({ text, quickReplies, onQuickReply, isLatest }) {
  return (
    <div className="flex items-end gap-2 mb-4 fade-in-up">
      <div className="w-8 h-8 rounded-full bg-saffron-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mb-0.5">Y</div>
      <div className="flex flex-col gap-2 max-w-[78%]">
        <div className="bg-white border border-mist rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
          <p className="text-sm text-ink leading-relaxed whitespace-pre-line">{text}</p>
        </div>
        {quickReplies?.length > 0 && isLatest && (
          <div className="flex flex-wrap gap-2 mt-1">
            {quickReplies.map((qr, i) => (
              <button
                key={i}
                onClick={() => onQuickReply(qr)}
                className="text-xs px-3 py-1.5 bg-saffron-50 border border-saffron-200 text-saffron-700 rounded-full hover:bg-saffron-100 transition-colors font-medium"
              >
                {qr}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function UserMessage({ text }) {
  return (
    <div className="flex justify-end mb-4 fade-in-up">
      <div className="bg-saffron-600 text-white rounded-2xl rounded-br-sm px-4 py-3 max-w-[78%] shadow-sm">
        <p className="text-sm leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

export default function ChatWindow({ messages, onSend, typing, disabled }) {
  const [input, setInput] = useState('');
  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled]);

  function handleSend(text) {
    const msg = (text || input).trim();
    if (!msg || disabled) return;
    setInput('');
    onSend(msg);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2">
        {messages.map((msg, i) =>
          msg.role === 'bot'
            ? <BotMessage
                key={i}
                text={msg.text}
                quickReplies={msg.quickReplies}
                isLatest={i === messages.length - 1}
                onQuickReply={handleSend}
              />
            : <UserMessage key={i} text={msg.text} />
        )}
        {typing && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-mist px-4 py-3 bg-white">
        <div className="flex items-center gap-2 bg-parchment border border-mist rounded-xl overflow-hidden focus-within:border-saffron-400 transition-colors">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={disabled ? 'Planning your trip…' : 'Type a message…'}
            disabled={disabled}
            className="flex-1 px-4 py-3 text-sm bg-transparent outline-none text-ink placeholder-stone-400 disabled:opacity-50"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || disabled}
            className="mr-2 w-8 h-8 flex items-center justify-center bg-saffron-600 hover:bg-saffron-700 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex-shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
