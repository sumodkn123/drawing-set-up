
import React, { useState, useRef, useEffect } from 'react';
import Canvas, { CanvasRef } from './components/Canvas';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import { DrawingTool, AIMode, AIResult, VeoConfig } from './types';
import { editImageWithAI, analyzeImageWithAI, animateImageWithVeo, speakTextInMalayalam, playPcmAudio, generateRoughSketch } from './services/geminiService';
import { DownloadIcon, ShareIcon, SpeakerIcon, TranslateIcon, CloseIcon } from './components/Icons';

const App: React.FC = () => {
  // Canvas State
  const canvasRef = useRef<CanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTool, setActiveTool] = useState<DrawingTool>(DrawingTool.BRUSH);
  const [color, setColor] = useState<string>('#000000');
  const [size, setSize] = useState<number>(5);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });

  // AI State
  const [aiMode, setAiMode] = useState<AIMode>(AIMode.EDIT);
  const [prompt, setPrompt] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedResult, setGeneratedResult] = useState<AIResult | null>(null);
  const [veoConfig, setVeoConfig] = useState<VeoConfig>({ aspectRatio: '16:9', resolution: '720p' });
  const [isSpeakingResult, setIsSpeakingResult] = useState(false);
  
  // Sketch State
  const [roughSketchUrl, setRoughSketchUrl] = useState<string | null>(null);
  const [isLoadingSketch, setIsLoadingSketch] = useState(false);

  // Resize canvas on mount/resize
  useEffect(() => {
    const handleResize = () => {
      const container = document.getElementById('canvas-container');
      if (container) {
        setCanvasSize({
          width: container.clientWidth - 40, // padding
          height: container.clientHeight - 40
        });
      }
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleUpload = () => {
    fileInputRef.current?.click();
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && canvasRef.current) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          canvasRef.current?.loadImage(evt.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear the canvas?')) {
      canvasRef.current?.clear();
    }
  };
  
  const handleUndo = () => {
    canvasRef.current?.undo();
  };

  const handleRedo = () => {
    canvasRef.current?.redo();
  };

  const handleGenerate = async () => {
    const canvas = canvasRef.current?.getCanvas();
    if (!canvas) return;

    setIsGenerating(true);
    setGeneratedResult(null);

    try {
      const imageDataUrl = canvas.toDataURL('image/png');
      
      if (aiMode === AIMode.EDIT) {
        const result = await editImageWithAI(imageDataUrl, prompt);
        setGeneratedResult({ type: 'image', content: result });
      } else if (aiMode === AIMode.ANALYZE) {
        const result = await analyzeImageWithAI(imageDataUrl, prompt);
        setGeneratedResult({ type: 'text', content: result });
      } else if (aiMode === AIMode.ANIMATE) {
        const result = await animateImageWithVeo(imageDataUrl, prompt, veoConfig);
        setGeneratedResult({ type: 'video', content: result });
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred during generation. Please check the console or try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleIdeaGenerated = async (idea: string) => {
     setRoughSketchUrl(null);
     setIsLoadingSketch(true);
     try {
         const sketchUrl = await generateRoughSketch(idea);
         setRoughSketchUrl(sketchUrl);
     } catch (error) {
         console.error("Failed to generate rough sketch", error);
     } finally {
         setIsLoadingSketch(false);
     }
  };

  const closeResult = () => {
      setGeneratedResult(null);
      setIsSpeakingResult(false);
  };

  // Function to share/download result
  const handleDownloadResult = () => {
    if (!generatedResult) return;
    
    const link = document.createElement('a');
    if (generatedResult.type === 'text') {
        const blob = new Blob([generatedResult.content], { type: 'text/plain' });
        link.href = URL.createObjectURL(blob);
        link.download = 'analysis.txt';
    } else {
        link.href = generatedResult.content;
        link.download = generatedResult.type === 'video' ? 'video.mp4' : 'edited-image.png';
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleSpeakResult = async () => {
      if (generatedResult?.type === 'text' && !isSpeakingResult) {
          setIsSpeakingResult(true);
          try {
             const audioBase64 = await speakTextInMalayalam(generatedResult.content);
             await playPcmAudio(audioBase64);
          } catch (e) {
              alert("Failed to generate audio.");
          } finally {
              setIsSpeakingResult(false);
          }
      }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-950 text-slate-200">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={onFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Main Canvas Area */}
      <div id="canvas-container" className="flex-1 relative bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-900 flex items-center justify-center">
        <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur px-4 py-2 rounded-full border border-slate-700 text-xs font-mono text-slate-400 pointer-events-none select-none">
          NEBULA CANVAS v1.1
        </div>

        {/* Rough Sketch Overlay */}
        {(roughSketchUrl || isLoadingSketch) && (
           <div className="absolute top-6 right-6 z-20 bg-white p-2 shadow-2xl rounded-lg border-4 border-slate-200 rotate-3 transition-all w-48 animate-[fadeIn_0.5s_ease-out]">
              <div className="flex justify-between items-center mb-1">
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Reference</span>
                 <button onClick={() => {setRoughSketchUrl(null); setIsLoadingSketch(false);}} className="text-slate-400 hover:text-rose-500">
                    <CloseIcon className="w-4 h-4" />
                 </button>
              </div>
              <div className="bg-slate-100 w-full aspect-square rounded overflow-hidden flex items-center justify-center">
                  {isLoadingSketch ? (
                      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                      <img src={roughSketchUrl!} alt="Rough Sketch" className="w-full h-full object-contain opacity-80 hover:opacity-100 transition-opacity" />
                  )}
              </div>
              <div className="text-center mt-2 text-xs text-slate-500 italic">
                 "Here's an idea!"
              </div>
           </div>
        )}

        <Canvas
          ref={canvasRef}
          tool={activeTool}
          color={color}
          size={size}
          width={canvasSize.width}
          height={canvasSize.height}
        />
        
        <Toolbar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          color={color}
          setColor={setColor}
          size={size}
          setSize={setSize}
          onClear={handleClear}
          onUpload={handleUpload}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />
      </div>

      {/* Right Sidebar */}
      <Sidebar
        mode={aiMode}
        setMode={setAiMode}
        prompt={prompt}
        setPrompt={setPrompt}
        onGenerate={handleGenerate}
        isGenerating={isGenerating}
        veoConfig={veoConfig}
        setVeoConfig={setVeoConfig}
        onIdeaGenerated={handleIdeaGenerated}
      />

      {/* Result Modal Overlay */}
      {generatedResult && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 md:p-10">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full max-h-full flex flex-col overflow-hidden animate-[fadeIn_0.3s_ease-out]">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                {generatedResult.type === 'image' && '✨ Transformed Image'}
                {generatedResult.type === 'video' && '🎬 Generated Video'}
                {generatedResult.type === 'text' && '🧠 Analysis Result'}
              </h3>
              <div className="flex items-center gap-2">
                 {generatedResult.type === 'text' && (
                     <button 
                       onClick={handleSpeakResult}
                       className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isSpeakingResult ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-emerald-400 hover:bg-slate-700'}`}
                       disabled={isSpeakingResult}
                     >
                         <TranslateIcon className="w-4 h-4"/>
                         {isSpeakingResult ? 'Speaking...' : 'Speak in Malayalam'}
                     </button>
                 )}
                <button onClick={closeResult} className="text-slate-400 hover:text-white transition-colors p-2">
                    ✕
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-slate-950/50">
              {generatedResult.type === 'image' && (
                <img src={generatedResult.content} alt="Result" className="max-w-full max-h-[70vh] rounded-lg shadow-lg" />
              )}
              {generatedResult.type === 'video' && (
                <video controls autoPlay loop className="max-w-full max-h-[70vh] rounded-lg shadow-lg">
                  <source src={generatedResult.content} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              )}
              {generatedResult.type === 'text' && (
                <div className="prose prose-invert max-w-none w-full">
                   <p className="whitespace-pre-wrap text-slate-300 leading-relaxed text-lg">{generatedResult.content}</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-800 flex justify-end gap-3 bg-slate-800/50">
               <button 
                 onClick={handleDownloadResult}
                 className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors font-medium"
               >
                 <DownloadIcon className="w-4 h-4" /> Download
               </button>
               {generatedResult.type === 'image' && (
                   <button 
                     onClick={() => {
                        if (canvasRef.current) {
                            canvasRef.current.loadImage(generatedResult.content);
                            closeResult();
                        }
                     }}
                     className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors font-medium shadow-lg shadow-indigo-500/20"
                   >
                     <ShareIcon className="w-4 h-4" /> Edit on Canvas
                   </button>
               )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
