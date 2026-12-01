"use client";

/**
 * PrequelUI Animate — MIT — https://prequeluianimate.terravidhal.me
 */

import * as React from "react";
import { useInView, useReducedMotion } from "motion/react";

type ClassValue = string | number | null | false | undefined;

function cn(...inputs: ClassValue[]): string {
  return inputs.filter(Boolean).join(" ");
}

const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const reduce = useReducedMotion() ?? false;
  const mounted = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? reduce : false;
}

function usePageVisible() {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return visible;
}

const DEFAULT_COLORS = [
  "#f97316",
  "#f43f5e",
  "#a855f7",
  "#22d3ee",
  "#facc15",
  "#34d399",
];

type Rocket = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  target: number;
  color: string;
  size: number;
  trail: { x: number; y: number }[];
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
};

type Star = { x: number; y: number; radius: number; alpha: number };

export type FireworkBurstProps = React.ComponentProps<"div"> & {
  /** Extra velocity multiplier for rockets and sparks. @default 1 */
  speed?: number;
  /** Freeze the scene on a composed frame. @default false */
  paused?: boolean;
  /** Click anywhere to launch a rocket at the pointer. @default true */
  interactive?: boolean;
  /** Delay in milliseconds between automatic launches. @default 1250 */
  interval?: number;
  /** Spark palette. @default orange, rose, violet, cyan, yellow, emerald */
  colors?: string[];
  /** Sparks produced by one explosion. @default 70 */
  particleCount?: number;
};

/**
 * A lightweight canvas fireworks scene: rockets climb from the lower edge,
 * burst into additive sparks and fade away. Reduced-motion users get a static,
 * carefully composed explosion instead of the animation loop.
 *
 * @requires react, motion/react
 */
export function FireworkBurst({
  speed = 1,
  paused = false,
  interactive = true,
  interval = 1250,
  colors = DEFAULT_COLORS,
  particleCount = 70,
  className,
  children,
  onClick,
  ...props
}: FireworkBurstProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const inView = useInView(ref);
  const pageVisible = usePageVisible();
  const reduce = useHydratedReducedMotion();
  const playing = inView && pageVisible && !reduce && !paused;
  const rate = Math.max(0.1, speed);

  const rockets = React.useRef<Rocket[]>([]);
  const sparks = React.useRef<Spark[]>([]);
  const stars = React.useRef<Star[]>([]);
  const nextLaunch = React.useRef(0);
  const staticSeeded = React.useRef(false);
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;

  const sizeCanvas = React.useCallback(() => {
    const container = ref.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return null;
    const rect = container.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      stars.current = [];
    }
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    if (stars.current.length === 0 && rect.width > 2 && rect.height > 2) {
      stars.current = Array.from({ length: 70 }, (_, index) => ({
        x: ((index * 97.13) % 100) / 100 * rect.width,
        y: ((index * 41.71) % 100) / 100 * rect.height,
        radius: 0.5 + ((index * 17.3) % 1) * 1.1,
        alpha: 0.18 + ((index * 13.7) % 1) * 0.4,
      }));
    }
    return rect;
  }, []);

  const explode = React.useCallback(
    (x: number, y: number, color: string) => {
      const count = Math.max(12, Math.round(particleCount));
      for (let index = 0; index < count; index++) {
        const angle = (index / count) * Math.PI * 2 + Math.random() * 0.18;
        const velocity = 0.8 + Math.random() * 4.6;
        sparks.current.push({
          x,
          y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          alpha: 1,
          decay: 0.006 + Math.random() * 0.012,
          size: 1.1 + Math.random() * 2.6,
          color,
        });
      }
    },
    [particleCount],
  );

  const launch = React.useCallback(
    (x: number, target: number, color?: string) => {
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return;
      rockets.current.push({
        x,
        y: rect.height + 6,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(3.6 + Math.random() * 2.1) * rate,
        target,
        color: color ?? palette[Math.floor(Math.random() * palette.length)] ?? "#f97316",
        size: 1.8 + Math.random() * 1.8,
        trail: [],
      });
    },
    [palette, rate],
  );

  const draw = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width < 2 || height < 2) return;
    const dpr = canvas.width / Math.max(1, width);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const background = ctx.createRadialGradient(
      width / 2,
      height * 0.82,
      0,
      width / 2,
      height * 0.82,
      Math.max(width, height) * 0.85,
    );
    background.addColorStop(0, "#151229");
    background.addColorStop(0.55, "#0a0915");
    background.addColorStop(1, "#040409");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    for (const star of stars.current) {
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = "#e8e6ff";
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";

    for (const rocket of rockets.current) {
      if (rocket.trail.length > 1) {
        ctx.beginPath();
        const first = rocket.trail[0]!;
        ctx.moveTo(first.x, first.y);
        for (const point of rocket.trail) ctx.lineTo(point.x, point.y);
        ctx.strokeStyle = rocket.color;
        ctx.lineWidth = rocket.size;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.85;
        ctx.stroke();
      }
    }

    for (const spark of sparks.current) {
      ctx.globalAlpha = Math.max(0, spark.alpha);
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }, []);

  const seedStatic = React.useCallback(() => {
    const rect = sizeCanvas();
    if (!rect) return;
    sparks.current = [];
    rockets.current = [];
    const spots = [
      { x: rect.width * 0.3, y: rect.height * 0.34, color: palette[1] ?? palette[0]! },
      { x: rect.width * 0.68, y: rect.height * 0.26, color: palette[3] ?? palette[0]! },
      { x: rect.width * 0.5, y: rect.height * 0.52, color: palette[2] ?? palette[0]! },
    ];
    for (const spot of spots) {
      const count = Math.max(18, Math.round(particleCount * 0.55));
      for (let index = 0; index < count; index++) {
        const angle = (index / count) * Math.PI * 2;
        const radius = 0.35 + ((index * 37.7) % 1) * 0.65;
        sparks.current.push({
          x: spot.x + Math.cos(angle) * radius * 72,
          y: spot.y + Math.sin(angle) * radius * 54,
          vx: 0,
          vy: 0,
          alpha: 0.35 + radius * 0.55,
          decay: 0,
          size: 1 + ((index * 11.3) % 1) * 2.2,
          color: spot.color,
        });
      }
    }
  }, [palette, particleCount, sizeCanvas]);

  React.useEffect(() => {
    const onResize = () => {
      sizeCanvas();
      if (!playing) {
        staticSeeded.current = false;
        seedStatic();
      }
      draw();
    };
    onResize();
    const observer = new ResizeObserver(onResize);
    if (ref.current) observer.observe(ref.current);
    window.addEventListener("resize", onResize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [draw, playing, seedStatic, sizeCanvas]);

  React.useEffect(() => {
    if (reduce) {
      if (!staticSeeded.current) {
        staticSeeded.current = true;
        seedStatic();
      }
      draw();
      return;
    }
    if (!playing) {
      draw();
      return;
    }

    let frame = 0;
    let last = performance.now();
    sparks.current = [];
    rockets.current = [];
    const rect = ref.current?.getBoundingClientRect();
    if (rect) {
      explode(
        rect.width * 0.52,
        rect.height * 0.32,
        palette[1] ?? palette[0] ?? "#f97316",
      );
      nextLaunch.current = performance.now() + 420;
    }

    const tick = (now: number) => {
      const delta = Math.min(64, now - last);
      last = now;
      const bounds = ref.current?.getBoundingClientRect();
      if (!bounds) return;

      if (now > nextLaunch.current) {
        launch(
          bounds.width * (0.12 + Math.random() * 0.76),
          bounds.height * (0.12 + Math.random() * 0.34),
        );
        nextLaunch.current = now + interval * (0.7 + Math.random() * 0.6);
      }

      for (let index = rockets.current.length - 1; index >= 0; index--) {
        const rocket = rockets.current[index]!;
        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 16) rocket.trail.shift();
        rocket.x += rocket.vx * rate;
        rocket.y += rocket.vy * rate;
        rocket.vy += 0.032 * delta * 0.06;
        if (rocket.vy >= 0 || rocket.y <= rocket.target) {
          explode(rocket.x, rocket.y, rocket.color);
          rockets.current.splice(index, 1);
        }
      }

      for (let index = sparks.current.length - 1; index >= 0; index--) {
        const spark = sparks.current[index]!;
        spark.vx *= 0.985;
        spark.vy *= 0.985;
        spark.vy += 0.05;
        spark.x += spark.vx * rate;
        spark.y += spark.vy * rate;
        spark.alpha -= spark.decay;
        if (spark.alpha <= 0) sparks.current.splice(index, 1);
      }

      draw();
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [draw, explode, interval, launch, palette, playing, rate, reduce, seedStatic]);

  return (
    <div
      ref={ref}
      data-slot="firework-burst"
      className={cn("relative size-full overflow-hidden bg-[#040409]", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!interactive || !playing) return;
        const rect = event.currentTarget.getBoundingClientRect();
        launch(
          event.clientX - rect.left,
          event.clientY - rect.top,
          palette[Math.floor(Math.random() * palette.length)],
        );
      }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />
      {children}
    </div>
  );
}

export default FireworkBurst;
