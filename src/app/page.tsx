'use client';

import ChatInterface from '../components/ChatInterface';

export default function Home() {
  return (
    <main className="flex flex-col h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">CB</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">CodeBro</h1>
            <p className="text-xs text-slate-400">AI Coding Assistant</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-xs text-slate-400">Online</span>
        </div>
      </header>

      {/* Chat Interface */}
      <div className="flex-1">
        <ChatInterface />
      </div>
    </main>
  );
}
