/**
 * useTimelapse — Single source of truth for timelapse capture loop.
 *
 * Design:
 * - ONE setInterval, period = timelapseInterval seconds
 * - isCapturingRef guards against overlapping captures
 * - Reads captureCallback from store at tick-time (always fresh via getState())
 * - Stops automatically when frameLimit reached or user stops
 * - Returns live stats for UI display
 */
import { useEffect, useRef, useCallback } from 'react';
import { useCameraStore } from '../store/useCameraStore';
import { generateId } from '../utils/helpers';

export const useTimelapse = () => {
  const isTimelapseActive    = useCameraStore((s) => s.isTimelapseActive);
  const setIsTimelapseActive = useCameraStore((s) => s.setIsTimelapseActive);
  const timelapseInterval    = useCameraStore((s) => s.timelapseInterval);
  const setTimelapseProgress = useCameraStore((s) => s.setTimelapseProgress);
  const setTimelapseCaptureCount = useCameraStore((s) => s.setTimelapseCaptureCount);
  const addCapturedImage     = useCameraStore((s) => s.addCapturedImage);

  // Refs — don't cause re-renders, safe to use inside setInterval closures
  const intervalRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef      = useRef(0);           // seconds since start
  const frameCountRef   = useRef(0);           // frames captured
  const isCapturingRef  = useRef(false);       // guard: no overlapping captures
  const activeRef       = useRef(false);       // track active state in closure

  // ── Core per-tick capture logic ───────────────────────────────
  const tick = useCallback(async () => {
    if (!activeRef.current) return;

    elapsedRef.current += 1;
    setTimelapseProgress(elapsedRef.current);

    const state = useCameraStore.getState();
    const frameLimit = state.timelapseFrameLimit;

    // Check if we hit the frame limit
    if (frameLimit !== null && frameCountRef.current >= frameLimit) {
      setIsTimelapseActive(false);
      return;
    }

    // Guard: skip this tick if previous capture hasn't finished yet
    if (isCapturingRef.current) return;

    isCapturingRef.current = true;
    try {
      const cb = useCameraStore.getState().captureCallback;
      const uri = cb ? await cb() : null;
      if (uri && activeRef.current) {
        frameCountRef.current += 1;
        setTimelapseCaptureCount(frameCountRef.current);
        addCapturedImage({
          id: generateId(),
          uri,
          timestamp: Date.now(),
          mode: 'timelapse',
        });
      }
    } catch (err) {
      console.warn('[useTimelapse] capture error:', err);
    } finally {
      isCapturingRef.current = false;
    }
  }, [setTimelapseProgress, setTimelapseCaptureCount, addCapturedImage, setIsTimelapseActive]);

  // ── Start / stop lifecycle ────────────────────────────────────
  useEffect(() => {
    if (isTimelapseActive) {
      // Reset state
      elapsedRef.current = 0;
      frameCountRef.current = 0;
      isCapturingRef.current = false;
      activeRef.current = true;
      setTimelapseProgress(0);
      setTimelapseCaptureCount(0);

      // Start interval (tick every 1s, capture every timelapseInterval ticks)
      intervalRef.current = setInterval(() => {
        if (!activeRef.current) return;
        elapsedRef.current += 1;
        setTimelapseProgress(elapsedRef.current);

        const shouldCapture = elapsedRef.current % timelapseInterval === 0;
        if (!shouldCapture || isCapturingRef.current) return;

        const state = useCameraStore.getState();
        const frameLimit = state.timelapseFrameLimit;
        if (frameLimit !== null && frameCountRef.current >= frameLimit) {
          setIsTimelapseActive(false);
          return;
        }

        // Run async capture without blocking the interval
        isCapturingRef.current = true;
        (async () => {
          try {
            const cb = useCameraStore.getState().captureCallback;
            const uri = cb ? await cb() : null;
            if (uri && activeRef.current) {
              frameCountRef.current += 1;
              setTimelapseCaptureCount(frameCountRef.current);
              addCapturedImage({
                id: generateId(),
                uri,
                timestamp: Date.now(),
                mode: 'timelapse',
              });
            }
          } catch (err) {
            console.warn('[useTimelapse] capture error:', err);
          } finally {
            isCapturingRef.current = false;
          }
        })();
      }, 1000); // 1s base tick
    } else {
      // Stop
      activeRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      activeRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isTimelapseActive, timelapseInterval]); // restart when interval changes while active
};
