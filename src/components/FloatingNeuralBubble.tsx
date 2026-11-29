import React, { useEffect, useRef, useState } from 'react';
import { Calculator, Globe, Mic, X } from 'lucide-react';
import type { LuxuryThemeId, NeuralCoreState } from '../types';
import { NeuralCore } from './NeuralCore';

interface FloatingNeuralBubbleProps {
  enabled: boolean;
  coreState: NeuralCoreState;
  themeId: LuxuryThemeId;
  onOpenAssistant: (mode?: 'voice' | 'search' | 'calculator') => void;
  onHideBubble: () => void;
}

export const FloatingNeuralBubble: React.FC<FloatingNeuralBubbleProps> = ({
  enabled,
  coreState,
  themeId,
  onOpenAssistant,
  onHideBubble,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 16, y: 120 });
  const [menuOpen, setMenuOpen] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origX: 16, origY: 120, moved: false });
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const updateInitialPos = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setPos({
        x: Math.max(12, vw - 76),
        y: Math.max(88, Math.min(vh - 160, vh - 170)),
      });
    };
    updateInitialPos();
    window.addEventListener('resize', updateInitialPos);
    return () => window.removeEventListener('resize', updateInitialPos);
  }, []);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  if (!enabled) return null;

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      if (!dragRef.current.moved) {
        setMenuOpen((prev) => !prev);
      }
    }, 450);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragRef.current.moved = true;
      clearLongPress();
    }
    const maxX = Math.max(12, window.innerWidth - 68);
    const maxY = Math.max(76, window.innerHeight - 132);
    setPos({
      x: Math.min(maxX, Math.max(12, dragRef.current.origX + dx)),
      y: Math.min(maxY, Math.max(72, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    clearLongPress();
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      if (menuOpen) {
        setMenuOpen(false);
      } else {
        onOpenAssistant();
      }
    }
  };

  return (
    <div
      className="fixed top-0 left-0 z-40 touch-none select-none"
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
    >
      {menuOpen && (
        <div className="absolute bottom-16 right-0 w-44 rounded-2xl bg-[#0B1226]/95 border border-slate-700/70 p-2 backdrop-blur-md shadow-2xl flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAssistant('voice');
            }}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-100 hover:bg-sky-500/15 transition-colors text-left min-h-[40px]"
          >
            <Mic className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Voice Command</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAssistant('search');
            }}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-100 hover:bg-sky-500/15 transition-colors text-left min-h-[40px]"
          >
            <Globe className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Web Search</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAssistant('calculator');
            }}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-100 hover:bg-sky-500/15 transition-colors text-left min-h-[40px]"
          >
            <Calculator className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Offline Calc</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onHideBubble();
            }}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:bg-slate-800/80 transition-colors text-left min-h-[40px]"
          >
            <X className="w-4 h-4 shrink-0" />
            <span>Hide Bubble</span>
          </button>
        </div>
      )}

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenuOpen((prev) => !prev);
        }}
        role="button"
        tabIndex={0}
        aria-label="AUREX Floating Neural Core — Tap to open, drag to move, hold for quick actions"
        className="rounded-full cursor-grab active:cursor-grabbing"
      >
        <NeuralCore state={coreState} size="sm" themeId={themeId} />
      </div>
    </div>
  );
};
