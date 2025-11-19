
import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { DrawingTool, Point } from '../types';

interface CanvasProps {
  tool: DrawingTool;
  color: string;
  size: number;
  width: number;
  height: number;
  onImageUpload?: (file: File) => void;
}

export interface CanvasRef {
  getCanvas: () => HTMLCanvasElement | null;
  clear: () => void;
  loadImage: (src: string) => void;
  undo: () => void;
  redo: () => void;
}

const Canvas = forwardRef<CanvasRef, CanvasProps>(({ tool, color, size, width, height, onImageUpload }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lastPoint = useRef<Point | null>(null);
  
  // History Stack for Undo/Redo
  const [history, setHistory] = useState<ImageData[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);

  // Save state to history
  const saveState = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const newHistory = history.slice(0, currentStep + 1);
      newHistory.push(imageData);
      // Limit history size to 20 to save memory
      if (newHistory.length > 20) {
        newHistory.shift();
      } else {
        setCurrentStep(newHistory.length - 1);
      }
      setHistory(newHistory);
    }
  };

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    clear: () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        saveState();
      }
    },
    loadImage: (src: string) => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          // Center image
          const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
          const x = (canvas.width / 2) - (img.width / 2) * scale;
          const y = (canvas.height / 2) - (img.height / 2) * scale;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
          saveState();
        }
      };
      img.src = src;
    },
    undo: () => {
      if (currentStep > 0) {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          const newStep = currentStep - 1;
          ctx.putImageData(history[newStep], 0, 0);
          setCurrentStep(newStep);
        }
      }
    },
    redo: () => {
      if (currentStep < history.length - 1) {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          const newStep = currentStep + 1;
          ctx.putImageData(history[newStep], 0, 0);
          setCurrentStep(newStep);
        }
      }
    }
  }));

  // Initialize white background
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      // Only fill if it's transparent (initial load)
      const pixel = ctx.getImageData(0, 0, 1, 1).data;
      if (pixel[3] === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          saveState(); // Initial blank state
      }
    }
  }, []);

  // Handle canvas resize history restoration
  useEffect(() => {
      if (currentStep >= 0 && history[currentStep] && canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
              ctx.putImageData(history[currentStep], 0, 0);
          }
      }
  }, [width, height]);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    const { offsetX, offsetY } = getCoordinates(e);
    lastPoint.current = { x: offsetX, y: offsetY };
    
    // Dot on click
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
        ctx.beginPath();
        ctx.arc(offsetX, offsetY, size / 2, 0, Math.PI * 2);
        ctx.fillStyle = tool === DrawingTool.ERASER ? '#ffffff' : color;
        
        if (tool === DrawingTool.MARKER) {
            ctx.globalAlpha = 0.5;
        } else {
            ctx.globalAlpha = 1.0;
        }

        ctx.fill();
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !lastPoint.current || !canvasRef.current) return;
    
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const { offsetX, offsetY } = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    ctx.lineTo(offsetX, offsetY);
    
    ctx.strokeStyle = tool === DrawingTool.ERASER ? '#ffffff' : color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Brush Styles
    if (tool === DrawingTool.MARKER) {
        ctx.globalAlpha = 0.5;
        ctx.shadowBlur = 0;
    } else if (tool === DrawingTool.CRAYON) {
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 2;
        ctx.shadowColor = color;
    } else if (tool === DrawingTool.ERASER) {
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;
    } else {
        // Default Pencil/Brush
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;
    }

    ctx.stroke();

    lastPoint.current = { x: offsetX, y: offsetY };
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      lastPoint.current = null;
      saveState();
    }
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { offsetX: 0, offsetY: 0 };

    if ('touches' in e) {
      const rect = canvas.getBoundingClientRect();
      return {
        offsetX: e.touches[0].clientX - rect.left,
        offsetY: e.touches[0].clientY - rect.top
      };
    } else {
      return {
        offsetX: (e as React.MouseEvent).nativeEvent.offsetX,
        offsetY: (e as React.MouseEvent).nativeEvent.offsetY
      };
    }
  };

  return (
    <div className="relative shadow-2xl rounded-lg overflow-hidden border border-slate-700 bg-white">
       <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className="touch-none cursor-crosshair block"
      />
    </div>
  );
});

export default Canvas;
