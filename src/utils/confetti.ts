export type ConfettiIntensity = 'normal' | 'grand';

export interface ConfettiOptions {
  intensity?: ConfettiIntensity;
}

type ParticleShape = 'ribbon' | 'rect' | 'circle' | 'diamond';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: ParticleShape;
  rotation: number;
  vr: number;
  tiltPhase: number;
  tiltSpeed: number;
  wobbleAmp: number;
  drag: number;
  gravity: number;
  life: number;
  maxLife: number;
}

// Vibrant celebratory palette tuned for both Warm Paper (light) and Obsidian (dark) themes
const CONFETTI_COLORS = [
  '#00ADD8', // Go Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber Gold
  '#FB7185', // Coral Rose
  '#8B5CF6', // Violet
  '#38BDF8', // Sky Blue
  '#FACC15', // Bright Gold
];

const SHAPES: ParticleShape[] = ['ribbon', 'ribbon', 'rect', 'circle', 'diamond'];
const CANVAS_ID = 'gobebas-confetti-canvas';
const MAX_ACTIVE_PARTICLES = 320;

let activeCanvas: HTMLCanvasElement | null = null;
let activeCtx: CanvasRenderingContext2D | null = null;
let activeParticles: ConfettiParticle[] = [];
let rafId: number | null = null;
let lastFrameTime = 0;
let pendingWaveTimers: number[] = [];
let resizeAttached = false;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function createBurstParticles(
  originX: number,
  originY: number,
  count: number,
  angleRad: number,
  spreadRad: number,
  minSpeed: number,
  maxSpeed: number,
  scaleFactor = 1,
): ConfettiParticle[] {
  const particles: ConfettiParticle[] = [];
  for (let i = 0; i < count; i++) {
    const theta = angleRad + randomBetween(-spreadRad / 2, spreadRad / 2);
    const speed = randomBetween(minSpeed, maxSpeed) * scaleFactor;
    particles.push({
      x: originX + randomBetween(-10, 10),
      y: originY + randomBetween(-10, 10),
      vx: Math.cos(theta) * speed,
      vy: Math.sin(theta) * speed,
      size: randomBetween(6, 11),
      color: pickRandom(CONFETTI_COLORS),
      shape: pickRandom(SHAPES),
      rotation: randomBetween(0, Math.PI * 2),
      vr: randomBetween(-8, 8),
      tiltPhase: randomBetween(0, Math.PI * 2),
      tiltSpeed: randomBetween(6, 12),
      wobbleAmp: randomBetween(24, 58),
      drag: randomBetween(0.978, 0.986),
      gravity: randomBetween(520, 700),
      life: 0,
      maxLife: randomBetween(1.85, 2.75),
    });
  }
  return particles;
}

function resizeCanvas(): void {
  if (!activeCanvas || !activeCtx || typeof window === 'undefined') return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  activeCanvas.width = Math.max(1, Math.floor(w * dpr));
  activeCanvas.height = Math.max(1, Math.floor(h * dpr));
  activeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function ensureCanvas(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (activeCanvas && activeCtx && document.body.contains(activeCanvas)) {
    return true;
  }

  const existing = document.getElementById(CANVAS_ID);
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const canvas = document.createElement('canvas');
  canvas.id = CANVAS_ID;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';

  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  document.body.appendChild(canvas);
  activeCanvas = canvas;
  activeCtx = ctx;
  resizeCanvas();

  if (!resizeAttached) {
    window.addEventListener('resize', resizeCanvas);
    resizeAttached = true;
  }
  return true;
}

function cleanupCanvas(): void {
  if (rafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (resizeAttached && typeof window !== 'undefined') {
    window.removeEventListener('resize', resizeCanvas);
    resizeAttached = false;
  }
  if (activeCanvas && activeCanvas.parentNode) {
    activeCanvas.parentNode.removeChild(activeCanvas);
  }
  activeCanvas = null;
  activeCtx = null;
  lastFrameTime = 0;
}

function drawParticle(ctx: CanvasRenderingContext2D, p: ConfettiParticle, alpha: number): void {
  const tiltScale = Math.cos(p.tiltPhase);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = p.color;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.scale(1, Math.abs(tiltScale) < 0.12 ? (tiltScale >= 0 ? 0.12 : -0.12) : tiltScale);

  if (p.shape === 'ribbon') {
    const w = p.size * 1.45;
    const h = p.size * 0.52;
    ctx.fillRect(-w / 2, -h / 2, w, h);
  } else if (p.shape === 'rect') {
    const w = p.size;
    const h = p.size * 0.72;
    ctx.fillRect(-w / 2, -h / 2, w, h);
  } else if (p.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Diamond sparkle
    const r = p.size * 0.58;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.75, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.75, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function stepAnimation(now: number): void {
  if (!activeCtx || !activeCanvas || typeof window === 'undefined') {
    cleanupCanvas();
    return;
  }

  const dt = lastFrameTime === 0 ? 1 / 60 : Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;

  const width = window.innerWidth;
  const height = window.innerHeight;
  activeCtx.clearRect(0, 0, width, height);

  const dragFactor = Math.pow(0.982, dt * 60);
  const nextParticles: ConfettiParticle[] = [];

  for (let i = 0; i < activeParticles.length; i++) {
    const p = activeParticles[i];
    p.life += dt;
    if (p.life >= p.maxLife || p.y > height + 40) {
      continue;
    }

    const perParticleDrag = Math.pow(p.drag, dt * 60) * 0.5 + dragFactor * 0.5;
    p.vx *= perParticleDrag;
    p.vy = p.vy * perParticleDrag + p.gravity * dt;

    p.tiltPhase += p.tiltSpeed * dt;
    p.rotation += p.vr * dt;

    p.x += p.vx * dt + Math.sin(p.tiltPhase) * p.wobbleAmp * dt;
    p.y += p.vy * dt;

    const lifeRatio = p.life / p.maxLife;
    const alpha = lifeRatio > 0.65 ? Math.max(0, 1 - (lifeRatio - 0.65) / 0.35) : 1;

    drawParticle(activeCtx, p, alpha);
    nextParticles.push(p);
  }

  activeParticles = nextParticles;

  if (activeParticles.length > 0 || pendingWaveTimers.length > 0) {
    rafId = window.requestAnimationFrame(stepAnimation);
  } else {
    cleanupCanvas();
  }
}

function enqueueParticles(particles: ConfettiParticle[]): void {
  if (!ensureCanvas()) return;
  activeParticles.push(...particles);
  if (activeParticles.length > MAX_ACTIVE_PARTICLES) {
    activeParticles = activeParticles.slice(activeParticles.length - MAX_ACTIVE_PARTICLES);
  }
  if (rafId === null && typeof window !== 'undefined') {
    lastFrameTime = 0;
    rafId = window.requestAnimationFrame(stepAnimation);
  }
}

/**
 * Launches a Coddy-style celebratory multi-cannon confetti burst.
 * Automatically respects prefers-reduced-motion and cleans up its canvas after completion.
 */
export function launchCelebrationConfetti(options: ConfettiOptions = {}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (prefersReducedMotion()) return;

  const intensity: ConfettiIntensity = options.intensity ?? 'normal';
  const width = window.innerWidth;
  const height = window.innerHeight;
  const scaleFactor = Math.max(0.78, Math.min(1.22, height / 820));

  if (intensity === 'grand') {
    enqueueParticles([
      ...createBurstParticles(width * 0.14, height * 0.78, 42, -1.04, 0.56, 620, 1080, scaleFactor),
      ...createBurstParticles(width * 0.86, height * 0.78, 42, -2.1, 0.56, 620, 1080, scaleFactor),
      ...createBurstParticles(width * 0.5, height * 0.76, 46, -Math.PI / 2, 0.9, 640, 1120, scaleFactor),
    ]);

    const t1 = window.setTimeout(() => {
      pendingWaveTimers = pendingWaveTimers.filter((id) => id !== t1);
      if (prefersReducedMotion()) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const sf = Math.max(0.78, Math.min(1.22, h / 820));
      enqueueParticles([
        ...createBurstParticles(w * 0.28, h * 0.36, 28, -Math.PI / 2, 1.35, 340, 680, sf),
        ...createBurstParticles(w * 0.72, h * 0.36, 28, -Math.PI / 2, 1.35, 340, 680, sf),
      ]);
    }, 180);
    pendingWaveTimers.push(t1);
  } else {
    enqueueParticles([
      ...createBurstParticles(width * 0.18, height * 0.78, 28, -1.06, 0.52, 540, 940, scaleFactor),
      ...createBurstParticles(width * 0.82, height * 0.78, 28, -2.08, 0.52, 540, 940, scaleFactor),
      ...createBurstParticles(width * 0.5, height * 0.74, 30, -Math.PI / 2, 0.82, 560, 980, scaleFactor),
    ]);

    const t1 = window.setTimeout(() => {
      pendingWaveTimers = pendingWaveTimers.filter((id) => id !== t1);
      if (prefersReducedMotion()) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const sf = Math.max(0.78, Math.min(1.22, h / 820));
      enqueueParticles(
        createBurstParticles(w * 0.5, h * 0.38, 26, -Math.PI / 2, 1.4, 300, 620, sf),
      );
    }, 150);
    pendingWaveTimers.push(t1);
  }
}

export function clearConfetti(): void {
  if (typeof window !== 'undefined') {
    for (const timerId of pendingWaveTimers) {
      window.clearTimeout(timerId);
    }
  }
  pendingWaveTimers = [];
  activeParticles = [];
  cleanupCanvas();
}
