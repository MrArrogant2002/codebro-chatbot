import { Loader2 } from 'lucide-react';

export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mb-4 mx-auto">
          <span className="text-white font-bold text-xl">CB</span>
        </div>
        <div className="flex items-center justify-center space-x-2 mb-2">
          <Loader2 className="h-4 w-4 animate-spin text-purple-400" />
          <span className="text-white font-medium">Loading CodeBro...</span>
        </div>
        <p className="text-slate-400 text-sm">Initializing AI assistant</p>
      </div>
    </div>
  );
}