'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

// Consistent time formatting to avoid hydration issues
function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [remainingRequests, setRemainingRequests] = useState(10);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Initialize messages on client side only to avoid hydration mismatch
  useEffect(() => {
    if (!isInitialized) {
      setMessages([
        {
          id: '1',
          role: 'assistant',
          content: 'Hello! I\'m CodeBro, your AI coding assistant. How can I help you today?',
          timestamp: new Date(),
        },
      ]);
      setIsInitialized(true);
    }
  }, [isInitialized]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Get conversation history (last 10 messages for context)
      const conversationHistory = messages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input.trim(),
          conversationHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response');
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      setRemainingRequests(data.remainingRequests || 0);

    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearConversation = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Hello! I\'m CodeBro, your AI coding assistant. How can I help you today?',
        timestamp: new Date(),
      },
    ]);
  };

  // Show loading state until hydrated to avoid hydration mismatch
  if (!isInitialized) {
    return (
      <div className="flex flex-col h-full items-center justify-center">
        <div className="text-slate-400">Loading chat interface...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Rate limit indicator */}
      <div className="px-4 py-2 bg-slate-800/50 border-b border-slate-700/50">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Session-only chat • Messages cleared on refresh</span>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              {remainingRequests} requests left
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearConversation}
              className="text-xs h-6 px-2"
            >
              Clear Chat
            </Button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4 max-w-4xl mx-auto">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start space-x-3 ${
                message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
              }`}
            >
              <Avatar className={`w-8 h-8 ${message.role === 'user' ? 'bg-purple-600' : 'bg-slate-700'}`}>
                <AvatarFallback>
                  {message.role === 'user' ? (
                    <User size={16} className="text-white" />
                  ) : (
                    <Bot size={16} className="text-white" />
                  )}
                </AvatarFallback>
              </Avatar>
              
              <Card className={`max-w-[80%] p-4 ${
                message.role === 'user' 
                  ? 'bg-purple-600/20 border-purple-500/30' 
                  : 'bg-slate-800/50 border-slate-700/50'
              }`}>
                <div className="text-sm text-white whitespace-pre-wrap">
                  {message.content}
                </div>
                <div className="text-xs text-slate-400 mt-2">
                  {formatTime(message.timestamp)}
                </div>
              </Card>
            </div>
          ))}
          
          {/* Typing indicator */}
          {isLoading && (
            <div className="flex items-start space-x-3">
              <Avatar className="w-8 h-8 bg-slate-700">
                <AvatarFallback>
                  <Bot size={16} className="text-white" />
                </AvatarFallback>
              </Avatar>
              <Card className="p-4 bg-slate-800/50 border-slate-700/50">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-slate-700/50 bg-slate-900/50">
        <div className="max-w-4xl mx-auto">
          <div className="flex space-x-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything about coding..."
              disabled={isLoading || remainingRequests <= 0}
              className="flex-1 bg-slate-800/50 border-slate-700/50 text-white placeholder-slate-400"
              maxLength={1000}
            />
            <Button
              onClick={sendMessage}
              disabled={!input.trim() || isLoading || remainingRequests <= 0}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Send size={16} />
            </Button>
          </div>
          <div className="flex justify-between items-center mt-2 text-xs text-slate-400">
            <span>Press Enter to send • Shift+Enter for new line</span>
            <span>{input.length}/1000</span>
          </div>
        </div>
      </div>
    </div>
  );
}