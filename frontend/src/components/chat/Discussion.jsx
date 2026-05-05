import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Hash, Loader2, MessageSquare } from 'lucide-react';
import { useChat } from '../../hooks/useChat';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';

const Discussion = ({ projectId, members = [] }) => {
  const [message, setMessage] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const [mentionIndex, setMentionIndex] = useState(-1);
  const { messages, isConnected, sendMessage } = useChat(projectId);
  const scrollRef = useRef();
  const inputRef = useRef();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setMessage(value);

    // Get cursor position to detect @
    const cursorPosition = e.target.selectionStart;
    const textBeforeCursor = value.substring(0, cursorPosition);
    const lastAtSymbol = textBeforeCursor.lastIndexOf('@');

    if (lastAtSymbol !== -1) {
      const query = textBeforeCursor.substring(lastAtSymbol + 1);
      // Only show if there's no space between @ and cursor
      if (!query.includes(' ')) {
        setMentionSearch(query);
        setShowMentions(true);
        setMentionIndex(lastAtSymbol);
        return;
      }
    }
    setShowMentions(false);
  };

  const handleSelectMention = (member) => {
    const textBeforeMention = message.substring(0, mentionIndex);
    const textAfterMention = message.substring(inputRef.current.selectionStart);
    const newMessage = `${textBeforeMention}@${member.user.name} ${textAfterMention}`;
    setMessage(newMessage);
    setShowMentions(false);
    inputRef.current.focus();
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    sendMessage(message);
    setMessage('');
    setShowMentions(false);
  };

  // Function to render text with highlighted mentions
  const renderMessageContent = (content) => {
    if (!content) return '';
    const parts = content.split(/(@\w+(?:\s\w+)?)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return (
          <span key={i} className="font-extrabold text-black bg-primary/5 px-2 py-0.5 rounded-md border border-primary/10 mx-0.5 whitespace-nowrap">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const filteredMembers = members.filter(m => 
    m.user?.name?.toLowerCase().includes(mentionSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full rounded-md border overflow-hidden font-sans relative" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
      {/* Mentions Dropdown */}
      {showMentions && filteredMembers.length > 0 && (
        <div className="absolute bottom-[90px] left-6 w-64 border rounded-md shadow-2xl z-[100] max-h-48 overflow-y-auto animate-in fade-in slide-in-from-bottom-2 duration-200" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          <div className="p-3 border-b" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
            <span className="text-[9px] font-black uppercase tracking-widest px-1" style={{ color: 'var(--text-secondary)' }}>Mention Member</span>
          </div>
          {filteredMembers.map((m, i) => (
            <button
              key={i}
              onClick={() => handleSelectMention(m)}
              className="w-full flex items-center p-3 hover:bg-primary/5 transition-all group border-b last:border-0"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center text-primary font-bold text-xs mr-3 group-hover:scale-110 transition-transform">
                {m.user?.name?.charAt(0)}
              </div>
              <div className="text-left">
                <div className="text-[11px] font-extrabold group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>{m.user?.name}</div>
                <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>{m.role}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Chat Header */}
      <div className="p-6 border-b flex justify-between items-center relative z-10" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center text-primary mr-4 shadow-sm border" style={{ borderColor: 'var(--border-color)' }}>
            <MessageSquare size={20} />
          </div>
          <div>
            <h3 className="font-extrabold text-xs uppercase tracking-widest" style={{ color: 'var(--text-primary)' }}>Project Discussion</h3>
            <div className="flex items-center mt-1">
              <div className={cn("w-2 h-2 rounded-full mr-2", isConnected ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]" : "bg-rose-500")} />
              <span className="text-[9px] font-black uppercase tracking-[0.15em] leading-none" style={{ color: 'var(--text-secondary)' }}>
                {isConnected ? 'Live Connection' : 'Connecting...'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar"
        style={{ backgroundColor: 'var(--card-bg)' }}
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center">
            {!isConnected ? (
              <>
                <Loader2 size={32} className="animate-spin mb-4 text-primary opacity-50" />
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Establishing Connection...</p>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-md flex items-center justify-center mb-6 border-2 border-dashed group" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                  <MessageSquare size={40} className="group-hover:scale-110 transition-transform duration-500 text-primary opacity-20" />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--text-primary)' }}>No messages yet</p>
                <p className="text-[10px] mt-2 italic" style={{ color: 'var(--text-secondary)' }}>Be the first to start the conversation</p>
              </>
            )}
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className="flex items-start space-x-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="w-11 h-11 rounded-md flex items-center justify-center overflow-hidden border shadow-sm flex-shrink-0" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                {msg.sender?.avatar ? (
                  <img src={msg.sender.avatar} alt={msg.sender.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="font-bold text-primary">{msg.sender?.name?.charAt(0) || 'U'}</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline space-x-3 mb-1.5">
                  <span className="font-extrabold text-sm hover:text-primary transition-colors cursor-pointer truncate" style={{ color: 'var(--text-primary)' }}>
                    {msg.sender?.name || 'Unknown User'}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    {format(new Date(msg.createdAt), 'h:mm a')}
                  </span>
                </div>
                <div className="text-sm p-4 rounded-md rounded-tl-none border max-w-[85%] leading-relaxed shadow-sm" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                  {renderMessageContent(msg.content)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-6 border-t relative z-10" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
        <div className="relative">
          <input 
            ref={inputRef}
            type="text" 
            value={message}
            onChange={handleInputChange}
            className="w-full border pl-6 pr-16 py-5 rounded-md focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none transition-all text-sm font-medium shadow-sm"
            style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            placeholder="Type @ to mention someone..."
          />
          <button 
            type="submit"
            disabled={!message.trim()}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-3 bg-primary text-white rounded-md hover:bg-blue-600 disabled:opacity-30 disabled:bg-slate-300 transition-all shadow-lg active:scale-95"
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default Discussion;
