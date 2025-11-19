
import React, { useState } from 'react';
import { DrawingTool } from '../types';
import { BrushIcon, PencilIcon, EraserIcon, TrashIcon, UploadIcon, UndoIcon, RedoIcon, MarkerIcon, CrayonIcon, ChevronDownIcon, ChevronUpIcon } from './Icons';

interface ToolbarProps {
  activeTool: DrawingTool;
  setActiveTool: (tool: DrawingTool) => void;
  color: string;
  setColor: (color: string) => void;
  size: number;
  setSize: (size: number) => void;
  onClear: () => void;
  onUpload: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

const COLORS = [
  '#000000', '#ef4444', '#f97316', '#f59e0b', '#84cc16', 
  '#22c55e', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', 
  '#d946ef', '#f43f5e', '#78350f', '#71717a', '#ffffff'
];

const Toolbar: React.FC<ToolbarProps> = ({ 
  activeTool, setActiveTool, 
  color, setColor, 
  size, setSize, 
  onClear, onUpload,
  onUndo, onRedo
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  if (isMinimized) {
    return (
      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-900/95 backdrop-blur-md border border-slate-700 p-2 rounded-full shadow-2xl z-50 flex gap-2 items-center">
         <button 
           onClick={() => setIsMinimized(false)} 
           className="p-3 rounded-full bg-indigo-600 text-white hover:bg-indigo-500 transition-all shadow-lg"
           title="Open Tools"
         >
            <ChevronUpIcon className="w-6 h-6" />
         </button>
         <div className="w-6 h-6 rounded-full border border-slate-600" style={{ backgroundColor: color }} />
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-900/95 backdrop-blur-md border border-slate-700 p-3 rounded-3xl shadow-2xl flex flex-col items-center gap-4 z-50 w-[95%] max-w-3xl animate-[fadeIn_0.2s_ease-out]">
      
      {/* Minimize Button */}
      <button 
         onClick={() => setIsMinimized(true)}
         className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-slate-800 border border-slate-700 text-slate-400 rounded-full p-1 hover:text-white hover:bg-slate-700 shadow-md"
         title="Minimize Toolbar"
      >
        <ChevronDownIcon className="w-4 h-4" />
      </button>

      <div className="flex w-full items-center justify-between flex-wrap gap-3">
        
        {/* Drawing Tools */}
        <div className="flex items-center gap-1 bg-slate-800 p-1.5 rounded-2xl shadow-inner">
          <button onClick={() => setActiveTool(DrawingTool.PENCIL)} className={`p-2.5 rounded-xl transition-all ${activeTool === DrawingTool.PENCIL ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`} title="Pencil">
            <PencilIcon />
          </button>
          <button onClick={() => setActiveTool(DrawingTool.BRUSH)} className={`p-2.5 rounded-xl transition-all ${activeTool === DrawingTool.BRUSH ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`} title="Paint Brush">
            <BrushIcon />
          </button>
          <button onClick={() => setActiveTool(DrawingTool.MARKER)} className={`p-2.5 rounded-xl transition-all ${activeTool === DrawingTool.MARKER ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`} title="Marker">
            <MarkerIcon />
          </button>
          <button onClick={() => setActiveTool(DrawingTool.CRAYON)} className={`p-2.5 rounded-xl transition-all ${activeTool === DrawingTool.CRAYON ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`} title="Crayon">
            <CrayonIcon />
          </button>
           <div className="w-px h-8 bg-slate-600 mx-1" />
          <button onClick={() => setActiveTool(DrawingTool.ERASER)} className={`p-2.5 rounded-xl transition-all ${activeTool === DrawingTool.ERASER ? 'bg-rose-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`} title="Eraser">
            <EraserIcon />
          </button>
        </div>

        {/* Undo/Redo & Size */}
        <div className="flex items-center gap-3 flex-1 justify-center">
             <div className="flex gap-1 bg-slate-800 p-1 rounded-xl">
                <button onClick={onUndo} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"><UndoIcon /></button>
                <button onClick={onRedo} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"><RedoIcon /></button>
             </div>

            <div className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-xl flex-1 max-w-[150px]">
              <span className="text-xs text-slate-400 font-bold">SIZE</span>
              <input 
                type="range" 
                min="1" 
                max="50" 
                value={size} 
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
        </div>

         {/* Utility Actions */}
         <div className="flex items-center gap-2">
            <button 
              onClick={onUpload}
              className="p-2.5 rounded-xl bg-slate-800 text-sky-400 hover:bg-slate-700 border border-slate-700 transition-colors shadow-sm hover:shadow-md"
              title="Upload Image"
            >
              <UploadIcon />
            </button>
            <button 
              onClick={onClear}
              className="p-2.5 rounded-xl bg-slate-800 text-red-400 hover:bg-slate-700 border border-slate-700 transition-colors shadow-sm hover:shadow-md"
              title="Clear Canvas"
            >
              <TrashIcon />
            </button>
         </div>
      </div>

      {/* Color Palette */}
      <div className="flex gap-3 overflow-x-auto w-full pb-2 px-2 no-scrollbar border-t border-slate-800 pt-3">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={`w-9 h-9 rounded-full border-2 flex-shrink-0 transition-transform hover:scale-110 shadow-sm ${color === c ? 'border-white shadow-lg scale-110 ring-2 ring-offset-2 ring-offset-slate-900 ring-indigo-500' : 'border-slate-600'}`}
            style={{ backgroundColor: c }}
            title={c}
          />
        ))}
        <div className="w-px h-8 bg-slate-700 mx-1" />
        <input 
          type="color" 
          value={color} 
          onChange={(e) => setColor(e.target.value)} 
          className="w-9 h-9 rounded-full overflow-hidden cursor-pointer border-none p-0 bg-transparent flex-shrink-0 hover:scale-110 transition-transform"
          title="Custom Color"
        />
      </div>
    </div>
  );
};

export default Toolbar;
