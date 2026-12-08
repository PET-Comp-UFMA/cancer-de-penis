import { useEffect, useRef, useState } from "react";
import { getGaugeValue } from "./result-visuals";

type UseAnimatedGaugeOptions = {
  animationKey?: string;
  duration?: number;
  reducedMotion?: boolean;
  onAnimationComplete?: (key: string) => void;
};

type AnimatedGauge = {
  percentage: number;
  isAnimating: boolean;
};

type AnimationSnapshot = {
  value: number;
  immediate: boolean;
  runKey: string | null;
  complete: boolean;
};

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;

export default function useAnimatedGauge(
  value: number,
  { animationKey, duration = 2200, reducedMotion = false, onAnimationComplete }: UseAnimatedGaugeOptions = {},
): AnimatedGauge {
  const target = getGaugeValue(value).percentage;
  const runKey = animationKey ?? String(target);
  const safeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 2200;
  const immediate = reducedMotion || safeDuration === 0;
  const [snapshot, setSnapshot] = useState<AnimationSnapshot>({
    value: immediate ? target : 0,
    immediate,
    runKey: null,
    complete: immediate,
  });
  const displayedPercentageRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const generationRef = useRef(0);
  const completedRunRef = useRef<string | null>(null);
  const callbackRef = useRef(onAnimationComplete);

  // A change of motion preference keeps the final value visible in the same
  // commit, including when animation is enabled again. No frame is needed.
  if (snapshot.immediate !== immediate || (immediate && snapshot.value !== target)) {
    setSnapshot({
      value: immediate ? target : snapshot.value,
      immediate,
      runKey: null,
      complete: immediate || snapshot.value === target,
    });
  }

  useEffect(() => {
    callbackRef.current = onAnimationComplete;
  }, [onAnimationComplete]);

  useEffect(() => {
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    const start = displayedPercentageRef.current;

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    const complete = () => {
      if (completedRunRef.current === `${runKey}:${target}`) return;
      completedRunRef.current = `${runKey}:${target}`;
      callbackRef.current?.(runKey);
    };

    if (immediate || start === target) {
      displayedPercentageRef.current = target;
      complete();
      return;
    }

    // Route loading must not consume the time reserved for visible animation.
    let startedAt: number | null = null;
    const animate = (timestamp: number) => {
      if (generationRef.current !== generation) return;

      if (startedAt === null) startedAt = timestamp;
      const progress = Math.min(1, Math.max(0, (timestamp - startedAt) / safeDuration));
      const next = Math.round(start + (target - start) * easeOutCubic(progress));
      if (next !== displayedPercentageRef.current || progress === 1) {
        displayedPercentageRef.current = next;
        setSnapshot({ value: next, immediate: false, runKey, complete: progress === 1 });
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        animationFrameRef.current = null;
        complete();
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      generationRef.current += 1;
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [immediate, runKey, safeDuration, target]);

  const percentage = immediate ? target : snapshot.value;
  const isAnimating = !immediate && (percentage !== target || (snapshot.runKey === runKey && !snapshot.complete));
  return { percentage, isAnimating };
}
