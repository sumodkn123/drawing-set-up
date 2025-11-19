
import React, { useState } from 'react';
import { AIMode, VeoConfig } from '../types';
import { SparklesIcon, ImageIcon, MovieIcon, ScanIcon, BulbIcon, TranslateIcon, SpeakerIcon } from './Icons';
import { openApiKeyDialog, getDrawingIdeas, speakTextInMalayalam, playPcmAudio } from '../services/geminiService';

interface SidebarProps {
  mode: AIMode;
  setMode: (mode: AIMode) => void;
  prompt: string;
  setPrompt: (val: string) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  veoConfig: VeoConfig;
  setVeoConfig: (config: VeoConfig) => void;
  onIdeaGenerated?: (idea: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  mode, setMode, 
  prompt, setPrompt, 
  onGenerate, isGenerating,
  veoConfig, setVeoConfig,
  onIdeaGenerated
}) => {

  const [idea, setIdea] = useState<string | null>(null);
  const [isLoadingIdea, setIsLoadingIdea] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleGetIdea = async () => {
    setIsLoadingIdea(true);
    const newIdea = await getDrawingIdeas();
    setIdea(newIdea);
    setPrompt(newIdea); // Auto-fill the prompt for convenience
    
    // Notify parent to generate sketch
    if (onIdeaGenerated) {
      onIdeaGenerated(newIdea);
    }
    
    setIsLoadingIdea(false);
  };

  const handleSpeakMalayalam = async (text: string) => {
    if (!text) return;
    setIsSpeaking(true);
    try {
      const audioBase64 = await speakTextInMalayalam(text);
      await playPcmAudio(audioBase64);
    } catch (e) {
      console.error(e);
      alert("Could not generate audio. Please try again.");
    } finally {
      setIsSpeaking(false);
    }
  };

  return (
    <div className="w-full md:w-80 bg-slate-900 border-l border-slate-800 h-full flex flex-col p-5 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
      <div className="flex items-center gap-2 mb-8">
        <SparklesIcon className="text-yellow-400" />
        <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
          Magic Studio
        </h2>
      </div>

      {/* Mode Selector */}
      <div className="space-y-3 mb-8">
        <button
          onClick={() => setMode(AIMode.EDIT)}
          className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${mode === AIMode.EDIT ? 'bg-slate-800 border border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-slate-800/50 border border-slate-700 hover:bg-slate-800'}`}
        >
          <div className={`p-2 rounded-lg ${mode === AIMode.EDIT ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-400'}`}>
            <ImageIcon />
          </div>
          <div className="text-left">
            <div className="font-medium text-sm">Edit Image</div>
            <div className="text-xs text-slate-500">Modify via text prompt</div>
          </div>
        </button>

        <button
          onClick={() => setMode(AIMode.ANIMATE)}
          className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${mode === AIMode.ANIMATE ? 'bg-slate-800 border border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.3)]' : 'bg-slate-800/50 border border-slate-700 hover:bg-slate-800'}`}
        >
          <div className={`p-2 rounded-lg ${mode === AIMode.ANIMATE ? 'bg-purple-500/20 text-purple-400' : 'bg-slate-700 text-slate-400'}`}>
            <MovieIcon />
          </div>
          <div className="text-left">
            <div className="font-medium text-sm">Animate (Veo)</div>
            <div className="text-xs text-slate-500">Generate video from canvas</div>
          </div>
        </button>

        <button
          onClick={() => setMode(AIMode.ANALYZE)}
          className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${mode === AIMode.ANALYZE ? 'bg-slate-800 border border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-slate-800/50 border border-slate-700 hover:bg-slate-800'}`}
        >
          <div className={`p-2 rounded-lg ${mode === AIMode.ANALYZE ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
            <ScanIcon />
          </div>
          <div className="text-left">
            <div className="font-medium text-sm">Analyze</div>
            <div className="text-xs text-slate-500">Understand image context</div>
          </div>
        </button>
      </div>

      {/* Configuration Area */}
      <div className="mb-6">
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
          {mode === AIMode.ANALYZE ? 'Question about image' : 'Magic Prompt'}
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            mode === AIMode.EDIT ? "e.g., Add a rainbow, Remove the background..." :
            mode === AIMode.ANIMATE ? "e.g., The clouds are moving slowly..." :
            "e.g., What artistic style is this?"
          }
          className="w-full h-24 bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none placeholder-slate-500"
        />

        {mode === AIMode.ANIMATE && (
           <div className="mt-4 space-y-3">
              <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Aspect Ratio</label>
                  <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700">
                      <button 
                        onClick={() => setVeoConfig({...veoConfig, aspectRatio: '16:9'})}
                        className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${veoConfig.aspectRatio === '16:9' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                      >
                        16:9
                      </button>
                      <button 
                        onClick={() => setVeoConfig({...veoConfig, aspectRatio: '9:16'})}
                        className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${veoConfig.aspectRatio === '9:16' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                      >
                        9:16
                      </button>
                  </div>
              </div>
               <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700 text-xs text-slate-400">
                  <p className="mb-2">Veo requires a specific billing project.</p>
                  <button onClick={() => openApiKeyDialog()} className="text-indigo-400 underline hover:text-indigo-300">Select Project Key</button>
               </div>
           </div>
        )}
      </div>

      {/* Action Button */}
      <button
        onClick={onGenerate}
        disabled={isGenerating}
        className={`w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mb-8
          ${isGenerating ? 'bg-slate-700' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-500/25'}
        `}
      >
        {isGenerating ? 'Processing...' : '✨ Go Magic!'}
      </button>

      {/* Creative Corner (For Kids) */}
      <div className="bg-slate-800/30 border-t-2 border-dashed border-slate-800 pt-6 mt-2">
        <div className="flex items-center gap-2 mb-3">
           <BulbIcon className="text-yellow-400 w-5 h-5" />
           <h3 className="font-bold text-slate-300">Creative Corner</h3>
        </div>
        
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
            <SparklesIcon className="w-24 h-24" />
          </div>
          
          {isLoadingIdea ? (
            <div className="text-center py-4 text-sm text-slate-400 animate-pulse">Thinking up an idea...</div>
          ) : idea ? (
             <div className="relative z-10">
                <p className="text-indigo-300 font-medium text-lg mb-3 leading-tight">"{idea}"</p>
                <div className="flex gap-2">
                   <button 
                    onClick={() => handleSpeakMalayalam(idea)}
                    disabled={isSpeaking}
                    className="flex-1 flex items-center justify-center gap-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 py-2 rounded-lg text-xs font-semibold transition-colors border border-emerald-600/30"
                   >
                     {isSpeaking ? <span className="animate-pulse">Speaking...</span> : <><TranslateIcon className="w-3 h-3"/> Malayalam</>}
                   </button>
                </div>
             </div>
          ) : (
            <div className="text-center py-2">
              <p className="text-slate-400 text-sm mb-3">Need something to draw?</p>
            </div>
          )}

          {!idea && (
            <button 
            onClick={handleGetIdea}
            className="w-full mt-2 bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
            <BulbIcon className="w-4 h-4 text-yellow-400" />
            Get an Idea!
            </button>
          )}
          {idea && (
             <button 
             onClick={handleGetIdea}
             className="w-full mt-3 text-slate-500 hover:text-white text-xs underline"
             >
             Get another idea
             </button>
          )}
        </div>

        <div className="mt-4 text-xs text-slate-500">
           <p className="font-semibold mb-1 text-slate-400">Quick Tips:</p>
           <ul className="list-disc pl-4 space-y-1">
             <li>Use the <b>Marker</b> for see-through colors.</li>
             <li>Use the <b>Crayon</b> for texture.</li>
             <li>Click <b>Undo</b> if you make a mistake!</li>
           </ul>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
