import React, { useEffect, useRef } from 'react';
import type { ReactionOutcome } from '../services/reactionEngine';

interface VesselRendererProps {
  type: 'test_tube' | 'beaker' | 'burette';
  outcome: ReactionOutcome;
  temperature: number;
  isHeating: boolean;
  isStirring: boolean;
  fillLevel: number; // 0 to 100
  isPouring: boolean;
  pouringColor?: string;
}

/**
 * Ensures clear liquids remain visibly distinct against the dark green lab stage.
 */
function resolveLiquidColor(raw: string): string {
  if (!raw) return 'rgba(180, 212, 200, 0.22)';
  const normalized = raw.trim().toLowerCase();
  if (normalized.startsWith('rgba(255, 255, 255') || normalized.startsWith('rgba(240, 240, 250') || normalized.startsWith('rgba(230, 230, 240')) {
    return 'rgba(186, 222, 210, 0.26)';
  }
  if (normalized === '#ffffff' || normalized === '#f8fafc' || normalized === '#f3f4f6') {
    return 'rgba(226, 238, 232, 0.65)';
  }
  return raw;
}

function isDarkColor(raw: string): boolean {
  const n = raw.trim().toLowerCase();
  return n === '#111827' || n === '#1f2937' || n === '#78350f' || n === '#7c2d12' || n === '#7f1d1d' || n === '#1e3a8a';
}

export const VesselRenderer: React.FC<VesselRendererProps> = ({
  type,
  outcome,
  temperature,
  isHeating,
  isStirring,
  fillLevel,
  isPouring,
  pouringColor
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  const bubbles = useRef<{ x: number; y: number; speed: number; radius: number; opacity: number }[]>([]);
  const precipitateParticles = useRef<{ x: number; y: number; targetY: number; size: number; color: string; speed: number }[]>([]);
  const lastPptKey = useRef<string>('');
  const temperatureRef = useRef<number>(temperature);
  useEffect(() => {
    temperatureRef.current = temperature;
  }, [temperature]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 160;
    const height = canvas.clientHeight || 300;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pptKey = outcome.precipitate.present
      ? `${outcome.precipitate.color}|${outcome.precipitate.type}|${outcome.precipitate.details}`
      : '';

    if (fillLevel === 0) {
      bubbles.current = [];
      precipitateParticles.current = [];
      lastPptKey.current = '';
    } else if (!outcome.precipitate.present) {
      precipitateParticles.current = [];
      lastPptKey.current = '';
    } else if (pptKey !== lastPptKey.current) {
      precipitateParticles.current = [];
      lastPptKey.current = pptKey;
    }

    if (outcome.precipitate.present && precipitateParticles.current.length === 0 && fillLevel > 0) {
      const particleCount = outcome.precipitate.type === 'gelatinous' ? 110 : 70;
      const liquidBottom = height - 20;
      const liquidHeight = (fillLevel / 100) * (height - 50);
      const liquidTop = liquidBottom - liquidHeight;

      for (let i = 0; i < particleCount; i++) {
        const px = 18 + Math.random() * (width - 36);
        const py = liquidTop + Math.random() * liquidHeight;
        const targetY = liquidBottom - Math.random() * 14;

        precipitateParticles.current.push({
          x: px,
          y: py,
          targetY,
          size: Math.random() * (outcome.precipitate.type === 'gelatinous' ? 4 : 2.3) + 1.2,
          color: outcome.precipitate.color || '#ffffff',
          speed: 0.45 + Math.random() * 0.9
        });
      }
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Flat clean Bunsen flame below vessel when heating
      if (isHeating) {
        ctx.save();
        const fx = width / 2;
        const fy = height - 2;
        const wiggle = Math.sin(Date.now() * 0.03) * 2;

        // Outer orange/amber flame
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(fx - 13, fy);
        ctx.quadraticCurveTo(fx - 11, fy - 22, fx + wiggle, fy - 34);
        ctx.quadraticCurveTo(fx + 11, fy - 22, fx + 13, fy);
        ctx.closePath();
        ctx.fill();

        // Inner blue cone
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.moveTo(fx - 7, fy);
        ctx.quadraticCurveTo(fx - 5, fy - 12, fx + wiggle * 0.5, fy - 19);
        ctx.quadraticCurveTo(fx + 5, fy - 12, fx + 7, fy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 2. Glassware container soft background fill
      ctx.save();
      ctx.fillStyle = 'rgba(237, 243, 239, 0.05)';
      ctx.beginPath();
      if (type === 'test_tube') {
        ctx.moveTo(14, 14);
        ctx.lineTo(14, height - 30);
        ctx.arc(width / 2, height - 30, width / 2 - 14, Math.PI, 0, true);
        ctx.lineTo(width - 14, 14);
        ctx.closePath();
      } else if (type === 'beaker') {
        ctx.rect(14, 14, width - 28, height - 28);
      } else {
        ctx.rect(width / 2 - 8, 8, 16, height - 42);
      }
      ctx.fill();
      ctx.restore();

      // 3. Liquid
      if (fillLevel > 0) {
        ctx.save();
        ctx.beginPath();
        if (type === 'test_tube') {
          ctx.moveTo(14, 14);
          ctx.lineTo(14, height - 30);
          ctx.arc(width / 2, height - 30, width / 2 - 14, Math.PI, 0, true);
          ctx.lineTo(width - 14, 14);
        } else if (type === 'beaker') {
          ctx.rect(14.5, 14, width - 29, height - 28.5);
        } else {
          ctx.rect(width / 2 - 7.5, 8, 15, height - 42);
        }
        ctx.clip();

        const bottomY = type === 'test_tube' ? height - 12 : type === 'beaker' ? height - 14 : height - 34;
        const totalHeight = bottomY - 24;
        const currentLiquidHeight = (fillLevel / 100) * totalHeight;
        const topY = bottomY - currentLiquidHeight;

        ctx.fillStyle = resolveLiquidColor(outcome.color);
        ctx.beginPath();
        ctx.moveTo(0, bottomY);
        ctx.lineTo(0, topY);

        if (isStirring) {
          const waveFreq = 0.05;
          const waveAmp = 3.5;
          for (let x = 10; x <= width - 10; x += 5) {
            const y = topY + Math.sin(Date.now() * 0.018 + x * waveFreq) * waveAmp;
            ctx.lineTo(x, y);
          }
        } else {
          ctx.bezierCurveTo(width / 4, topY + 2, (3 * width) / 4, topY + 2, width, topY);
        }

        ctx.lineTo(width, bottomY);
        ctx.closePath();
        ctx.fill();

        // Crisp meniscus line
        ctx.strokeStyle = 'rgba(237, 243, 239, 0.4)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(14, topY);
        ctx.bezierCurveTo(width / 4, topY + 2, (3 * width) / 4, topY + 2, width - 14, topY);
        ctx.stroke();

        // Animated glass stirring rod
        if (isStirring && type !== 'burette') {
          const rodOffset = Math.sin(Date.now() * 0.015) * 14;
          ctx.strokeStyle = 'rgba(215, 230, 222, 0.72)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(width / 2 + rodOffset * 0.45, 4);
          ctx.lineTo(width / 2 - rodOffset, bottomY - 12);
          ctx.stroke();
        }

        // 4. Gas bubbles
        if (outcome.gas.present) {
          if (Math.random() < 0.16 && bubbles.current.length < 28) {
            bubbles.current.push({
              x: 20 + Math.random() * (width - 40),
              y: bottomY - 4,
              speed: 0.7 + Math.random() * 1.4,
              radius: Math.random() * 2.2 + 1,
              opacity: 0.75
            });
          }

          bubbles.current.forEach((b, index) => {
            ctx.globalAlpha = b.opacity;
            ctx.fillStyle = 'rgba(237, 243, 239, 0.5)';
            ctx.strokeStyle = outcome.gas.color && !outcome.gas.color.includes('255, 255, 255')
              ? outcome.gas.color
              : 'rgba(237, 243, 239, 0.75)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            b.y -= b.speed;
            b.x += Math.sin(Date.now() * 0.01 + index) * 0.2;
            if (b.y < topY + 5) b.opacity -= 0.08;
          });
          bubbles.current = bubbles.current.filter(b => b.y > topY && b.opacity > 0);
          ctx.globalAlpha = 1;
        }

        // 5. Precipitate particles (or Brown Ring junction layer)
        const isBrownRing = outcome.identifiedIon === 'NO3-' && outcome.precipitate.details.toLowerCase().includes('brown ring');
        if (isBrownRing) {
          const ringY = topY + (bottomY - topY) * 0.45;
          ctx.fillStyle = '#78350f';
          ctx.globalAlpha = 0.85;
          ctx.fillRect(14, ringY - 5, width - 28, 10);
          ctx.globalAlpha = 1;
        } else if (outcome.precipitate.present) {
          precipitateParticles.current.forEach(p => {
            const dark = isDarkColor(p.color);
            ctx.fillStyle = p.color;
            ctx.strokeStyle = dark ? 'rgba(237, 243, 239, 0.28)' : 'rgba(15, 23, 20, 0.15)';
            ctx.lineWidth = dark ? 0.7 : 0.4;
            ctx.beginPath();

            if (outcome.precipitate.type === 'gelatinous') {
              ctx.globalAlpha = 0.65;
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (outcome.precipitate.type === 'curdy') {
              ctx.globalAlpha = 0.92;
              ctx.rect(p.x - p.size / 2, p.y - p.size / 2, p.size * 1.4, p.size * 1.2);
              ctx.fill();
              ctx.stroke();
            } else {
              ctx.globalAlpha = 0.95;
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }

            if (p.y < p.targetY) {
              p.y += p.speed;
              if (isStirring) {
                p.x += Math.sin(Date.now() * 0.01 + p.y) * 1.2;
                p.y -= 0.3;
              }
            } else if (isStirring) {
              p.y -= 0.5 + Math.random() * 1.8;
            }
          });
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        // 5b. Gas fumes / steam above meniscus
        if (outcome.gas.present || temperatureRef.current > 70) {
          ctx.save();
          const coloredGas = outcome.gas.present && outcome.gas.color && !outcome.gas.color.includes('255, 255, 255');
          const vaporColor = coloredGas ? outcome.gas.color : '#cbd8d1';
          const t = Date.now() * 0.0022;
          for (let i = 0; i < 4; i++) {
            const vx = width / 2 + Math.sin(t + i * 1.7) * 16;
            const progress = (t * 0.6 + i * 0.25) % 1;
            const vy = topY - 12 - progress * 40;
            const radius = 8 + progress * 12;
            ctx.globalAlpha = (1 - progress) * (coloredGas ? 0.35 : 0.2);
            ctx.fillStyle = vaporColor;
            ctx.beginPath();
            ctx.arc(vx, vy, radius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 6. Glassware outline & graduation marks
      ctx.strokeStyle = '#7e9b8e';
      ctx.lineWidth = 2;

      if (type === 'test_tube') {
        ctx.beginPath();
        ctx.moveTo(14, 14);
        ctx.lineTo(14, height - 30);
        ctx.arc(width / 2, height - 30, width / 2 - 14, Math.PI, 0, true);
        ctx.lineTo(width - 14, 14);
        ctx.stroke();

        // Rim lip
        ctx.beginPath();
        ctx.moveTo(9, 14);
        ctx.lineTo(19, 14);
        ctx.moveTo(width - 19, 14);
        ctx.lineTo(width - 9, 14);
        ctx.stroke();
      } else if (type === 'beaker') {
        ctx.beginPath();
        ctx.moveTo(9, 10);
        ctx.lineTo(14, 14);
        ctx.lineTo(14, height - 14);
        ctx.lineTo(width - 14, height - 14);
        ctx.lineTo(width - 14, 14);
        ctx.lineTo(width - 9, 10);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(181, 199, 190, 0.45)';
        ctx.fillStyle = 'rgba(181, 199, 190, 0.72)';
        ctx.lineWidth = 1;
        ctx.font = '9px "IBM Plex Mono", monospace';
        [20, 40, 60, 80].forEach((mark, i) => {
          const ty = height - 14 - (mark / 100) * (height - 38);
          ctx.beginPath();
          ctx.moveTo(20, ty);
          ctx.lineTo(i % 2 === 0 ? 32 : 26, ty);
          ctx.stroke();
          if (i % 2 === 0) {
            ctx.fillText(`${mark * 2.5}mL`, 35, ty + 3);
          }
        });
      } else {
        ctx.beginPath();
        ctx.moveTo(width / 2 - 8, 8);
        ctx.lineTo(width / 2 - 8, height - 34);
        ctx.lineTo(width / 2 - 2, height - 12);
        ctx.lineTo(width / 2 + 2, height - 12);
        ctx.lineTo(width / 2 + 8, height - 34);
        ctx.lineTo(width / 2 + 8, 8);
        ctx.stroke();

        // Stopcock bar
        ctx.fillStyle = '#2f9e6f';
        ctx.fillRect(width / 2 - 14, height - 30, 28, 4);

        ctx.strokeStyle = 'rgba(181, 199, 190, 0.55)';
        ctx.lineWidth = 1;
        for (let t = 22; t < height - 42; t += 14) {
          ctx.beginPath();
          ctx.moveTo(width / 2 - 8, t);
          ctx.lineTo(width / 2 - 2, t);
          ctx.stroke();
        }
      }

      // 7. Pouring stream
      if (isPouring && pouringColor) {
        const streamColor = resolveLiquidColor(pouringColor);
        ctx.save();
        ctx.strokeStyle = streamColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        const liquidTopY = fillLevel > 0
          ? (height - 14) - (fillLevel / 100) * (height - 38)
          : height - 14;
        ctx.lineTo(width / 2, liquidTopY);
        ctx.stroke();

        ctx.fillStyle = streamColor;
        ctx.beginPath();
        ctx.arc(width / 2, liquidTopY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [type, outcome, fillLevel, isHeating, isStirring, isPouring, pouringColor]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block'
        }}
      />
      {fillLevel > 0 && (
        <div
          style={{
            position: 'absolute',
            right: '-32px',
            top: '36%',
            transform: 'translateY(-50%)',
            background: 'var(--bg-main)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '8px 6px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.25)',
            pointerEvents: 'none'
          }}
        >
          <div
            style={{
              width: '4px',
              height: '58px',
              background: '#2a3f36',
              borderRadius: '999px',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                width: '100%',
                height: `${Math.min(100, Math.max(10, ((temperature - 20) / 80) * 100))}%`,
                background: temperature > 50 ? '#ef4444' : '#2f9e6f',
                transition: 'height 0.4s ease, background-color 0.4s ease'
              }}
            />
          </div>
          <span style={{ fontSize: '10px', fontWeight: 600, fontFamily: 'var(--mono)', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)' }}>
            {Math.round(temperature)}°C
          </span>
        </div>
      )}
    </div>
  );
};
