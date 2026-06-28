// ============================================================
// TASK OVERLAY — renders the task mini-game canvas
// ============================================================

import { useRef, useEffect, useCallback } from 'react';
import { renderTask, updateTaskState, handleTaskClick,
         handleCardSwipeMove } from '../game/tasks.js';
import { Audio } from '../game/audio.js';
import { TASK_TYPES } from '../game/constants.js';

const TASK_W = 340;
const TASK_H = 280;

export function TaskOverlay({ taskState, onComplete, onClose }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(taskState);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);
  const draggingRef = useRef(false);
  const lastMouseXRef = useRef(0);

  stateRef.current = taskState;

  // Render loop
  const loop = useCallback((ts) => {
    if (!lastTimeRef.current) lastTimeRef.current = ts;
    const dt = Math.min((ts - lastTimeRef.current) / 1000, 0.1);
    lastTimeRef.current = ts;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    updateTaskState(stateRef.current, dt);
    renderTask(ctx, stateRef.current, TASK_W, TASK_H);

    if (stateRef.current.complete) {
      Audio.taskComplete();
      setTimeout(() => onComplete(), 800);
      return;
    }

    rafRef.current = requestAnimationFrame(loop);
  }, [onComplete]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);

  const handleCanvasClick = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = TASK_W / rect.width;
    const scaleY = TASK_H / rect.height;
    const lx = (e.clientX - rect.left) * scaleX;
    const ly = (e.clientY - rect.top) * scaleY;
    Audio.taskClick();
    handleTaskClick(stateRef.current, lx, ly, TASK_W, TASK_H);
  }, []);

  const handleMouseDown = useCallback((e) => {
    draggingRef.current = true;
    lastMouseXRef.current = e.clientX;
    if (stateRef.current.type === TASK_TYPES.CARD_SWIPE) {
      stateRef.current.dragging = true;
    }
    handleCanvasClick(e);
  }, [handleCanvasClick]);

  const handleMouseMove = useCallback((e) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastMouseXRef.current;
    lastMouseXRef.current = e.clientX;
    if (stateRef.current.type === TASK_TYPES.CARD_SWIPE) {
      handleCardSwipeMove(stateRef.current, dx, 0.016);
    }
    // Align engine drag
    if (stateRef.current.type === TASK_TYPES.ALIGN_ENGINE) {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
        stateRef.current.currentAngle = angle;
        const diff = Math.abs(stateRef.current.currentAngle - stateRef.current.targetAngle);
        if (diff < 0.2 || diff > Math.PI * 2 - 0.2) {
          stateRef.current.complete = true;
        }
      }
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    draggingRef.current = false;
    if (stateRef.current.type === TASK_TYPES.CARD_SWIPE) {
      stateRef.current.dragging = false;
    }
    if (stateRef.current.type === TASK_TYPES.GARBAGE) {
      stateRef.current.pushHeld = false;
    }
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.code === 'Space' && stateRef.current.type === TASK_TYPES.GARBAGE) {
      e.preventDefault();
      stateRef.current.pushHeld = true;
    }
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  const handleKeyUp = useCallback((e) => {
    if (e.code === 'Space') {
      stateRef.current.pushHeld = false;
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleKeyDown, handleKeyUp, handleMouseUp]);

  // Garbage push hold
  const handleGarbageHold = (holding) => {
    if (stateRef.current.type === TASK_TYPES.GARBAGE) {
      stateRef.current.pushHeld = holding;
    }
  };

  return (
    <div className="task-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="task-panel">
        <button className="task-close" onClick={onClose}>
          &times;
        </button>
        <canvas
          ref={canvasRef}
          width={TASK_W}
          height={TASK_H}
          className="task-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={(e) => {
            const t = e.touches[0];
            handleMouseDown({ clientX: t.clientX, clientY: t.clientY });
          }}
          onTouchMove={(e) => {
            const t = e.touches[0];
            handleMouseMove({ clientX: t.clientX, clientY: t.clientY });
          }}
          onTouchEnd={handleMouseUp}
        />
        {taskState?.type === TASK_TYPES.GARBAGE && taskState.chuteOpen && (
          <button
            className="garbage-push-btn"
            onMouseDown={() => handleGarbageHold(true)}
            onMouseUp={() => handleGarbageHold(false)}
            onTouchStart={() => handleGarbageHold(true)}
            onTouchEnd={() => handleGarbageHold(false)}
          >
            PUSH
          </button>
        )}
      </div>
    </div>
  );
}
