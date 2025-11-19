
export enum DrawingTool {
  BRUSH = 'BRUSH',
  ERASER = 'ERASER',
  PENCIL = 'PENCIL',
  MARKER = 'MARKER',
  CRAYON = 'CRAYON'
}

export enum AIMode {
  EDIT = 'EDIT',
  ANIMATE = 'ANIMATE',
  ANALYZE = 'ANALYZE'
}

export interface Point {
  x: number;
  y: number;
}

export interface AIResult {
  type: 'image' | 'video' | 'text';
  content: string; // URL or text
}

export interface VeoConfig {
  aspectRatio: '16:9' | '9:16';
  resolution: '720p' | '1080p';
}
