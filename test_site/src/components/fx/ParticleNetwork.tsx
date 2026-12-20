import { useEffect, useRef } from 'react';
import { useChaos } from '../../context/ChaosContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { hasFx, makeRng, overload, onOverloadToggle, overloadRunning } from '../../lib/overload';
import { budget, linkPolicy } from '../../silene/runtime';
import { positionOf } from '../../../../engine/particles/field.mjs';

type Node = { x: number; y: number; vx: number; vy: number; size: number; phase: number };

const ALPHA_BUCKETS = 4;

export function ParticleNetwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { density, chaos } = useChaos();
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasFx('particles')) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    const pointer = { x: -9999, y: -9999 };

    const resize = () => {
      const dpr = overload.dpr;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(overload.particles * (0.7 + density * 0.3));
      const local = makeRng(overload.seed ^ 0xface);
      nodes = Array.from({ length: count }, () => ({
        x: local() * width,
        y: local() * height,
        vx: (local() - 0.5) * 0.22,
        vy: (local() - 0.5) * 0.22,
        size: local() * 1.6 + 0.5,
        phase: local() * Math.PI * 2,
      }));
    };

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove);

    let frame = 0;
    let t = 0;
    let t0Frames = 0;
    const stats = { drawnLastFrame: 0, uniqueLinks: 0, frames: 0 };
    const seen = new Set<number>();
    (window as Window & { __sileneParticleStats?: typeof stats }).__sileneParticleStats = stats;
    const render = () => {
      if (!overloadRunning()) return;
      // T0: a tiny stateless field — 120 unique trajectories, no stored state,
      // no O(n²) links. Enough motion to stay alive on a brick phone.
      if (budget.tier.id === 0) {
        t += 0.02 * (chaos ? 2 : 1);
        t0Frames++;
        ctx.fillStyle = 'rgba(3,6,10,0.18)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(157,255,54,0.5)';
        for (let i = 0; i < 120; i++) {
          // Sample from the full 8e9 address space: the field has billions of
          // unique trajectories, the phone only draws 120 of them per frame.
          const id = ((i * 0.61803398875 + t0Frames * 0.754877666) % 1) * 8e9;
          const p = positionOf(id, t, 0.5);
          ctx.fillRect((p[0] * 0.8 + 0.5) * width, (-p[1] * 0.8 + 0.5) * height, 1.5, 1.5);
        }
        if (!reduced) frame = requestAnimationFrame(render);
        return;
      }
      t += 0.012 * (chaos ? 2.4 : 1);

      // At low tiers the previous frame is faded instead of cleared: links
      // drawn in earlier frames persist, keeping perceived density high while
      // the number of links submitted per frame drops. (Scaling-spike rule.)
      const policy = linkPolicy();
      if (policy.fadeAlpha >= 1) {
        ctx.clearRect(0, 0, width, height);
      } else {
        ctx.fillStyle = `rgba(3,6,10,${policy.fadeAlpha})`;
        ctx.fillRect(0, 0, width, height);
      }

      for (const node of nodes) {
        if (!reduced) {
          node.x += node.vx * (chaos ? 2.2 : 1);
          node.y += node.vy * (chaos ? 2.2 : 1);
        }
        if (node.x < 0 || node.x > width) node.vx *= -1;
        if (node.y < 0 || node.y > height) node.vy *= -1;

        const dx = pointer.x - node.x;
        const dy = pointer.y - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 200 && dist > 0) {
          node.x -= (dx / dist) * (200 - dist) * 0.006;
          node.y -= (dy / dist) * (200 - dist) * 0.006;
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.size + Math.sin(t + node.phase) * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = chaos ? 'rgba(255,61,129,0.55)' : 'rgba(90,230,255,0.35)';
        ctx.fill();
      }

      // Spatial hash replaces the O(n²) all-pairs scan: only nodes in the
      // neighbouring cells can be within link radius. Styles are precomputed
      // per alpha bucket; strokes stay short because batching them into huge
      // paths is far more expensive in software rasterizers.
      const cellSize = overload.linkRadius;
      const cols = Math.max(1, Math.ceil(width / cellSize));
      const rows = Math.max(1, Math.ceil(height / cellSize));
      const grid = new Map<number, number[]>();
      for (let i = 0; i < nodes.length; i++) {
        const cx = Math.min(cols - 1, Math.max(0, (nodes[i].x / cellSize) | 0));
        const cy = Math.min(rows - 1, Math.max(0, (nodes[i].y / cellSize) | 0));
        const key = cy * cols + cx;
        const bucket = grid.get(key);
        if (bucket) bucket.push(i);
        else grid.set(key, [i]);
      }

      const styles = Array.from({ length: ALPHA_BUCKETS }, (_, bucket) => {
        const strength = (bucket + 0.5) / ALPHA_BUCKETS;
        return chaos
          ? `rgba(196,120,255,${strength * 0.18})`
          : `rgba(157,255,54,${strength * 0.13})`;
      });
      const cap = nodes.length * policy.maxLinksPerNode;
      let drawn = 0;
      const radius = overload.linkRadius;
      const radiusSquared = radius * radius;

      outer: for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const cx = Math.min(cols - 1, Math.max(0, (a.x / cellSize) | 0));
        const cy = Math.min(rows - 1, Math.max(0, (a.y / cellSize) | 0));
        for (let oy = -1; oy <= 1; oy++) {
          const ny = cy + oy;
          if (ny < 0 || ny >= rows) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= cols) continue;
            const neighbours = grid.get(ny * cols + nx);
            if (!neighbours) continue;
            for (const j of neighbours) {
              if (j <= i) continue;
              const b = nodes[j];
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const distanceSquared = dx * dx + dy * dy;
              if (distanceSquared >= radiusSquared) continue;
              const strength = 1 - Math.sqrt(distanceSquared) / radius;
              const bucketIndex = Math.min(
                ALPHA_BUCKETS - 1,
                (strength * ALPHA_BUCKETS) | 0,
              );
              ctx.strokeStyle = styles[bucketIndex];
              ctx.lineWidth = 0.6;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
              if (policy.maxLinksPerNode < 24 && seen.size < 2_000_000) {
                const key = i * nodes.length + j;
                if (!seen.has(key)) {
                  seen.add(key);
                  stats.uniqueLinks = seen.size;
                }
              }
              drawn++;
              if (drawn >= cap) break outer;
            }
          }
        }
      }

      stats.drawnLastFrame = drawn;
      stats.frames++;
      if (!reduced) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    const off = onOverloadToggle(() => {
      if (overloadRunning() && !reduced) frame = requestAnimationFrame(render);
    });

    return () => {
      cancelAnimationFrame(frame);
      off();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [density, chaos, reduced]);

  return <canvas className="particle-net" ref={canvasRef} aria-hidden="true" />;
}
