import React, { useEffect, useRef, useState } from 'react';

interface PortalCanvasProps {
  gesture: string;
  pointerPos: { x: number; y: number } | null;
  theme: 'cyan' | 'magenta' | 'amber' | 'emerald' | 'gold';
  onConfettiTriggered?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  angle: number;
  speed: number;
  orbitRadius: number;
  baseRadius: number;
  life: number;
  maxLife: number;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  alpha: number;
  gravity: number;
  life: number;
  maxLife: number;
}

export default function PortalCanvas({
  gesture,
  pointerPos,
  theme,
  onConfettiTriggered
}: PortalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  
  // Keep track of particles and confetti in refs to avoid React re-renders on animation frames
  const particlesRef = useRef<Particle[]>([]);
  const confettiRef = useRef<Confetti[]>([]);
  
  // Theme color maps for glowing effects
  const themeColors = {
    cyan: { primary: '#06b6d4', secondary: '#0891b2', glow: 'rgba(6, 182, 212, 0.4)', bgGrad: '#020617' },
    magenta: { primary: '#ec4899', secondary: '#db2777', glow: 'rgba(236, 72, 153, 0.4)', bgGrad: '#0f051d' },
    amber: { primary: '#f59e0b', secondary: '#d97706', glow: 'rgba(245, 158, 11, 0.4)', bgGrad: '#1c0d02' },
    emerald: { primary: '#10b981', secondary: '#059669', glow: 'rgba(16, 185, 129, 0.4)', bgGrad: '#021c10' },
    gold: { primary: '#eab308', secondary: '#ca8a04', glow: 'rgba(234, 179, 8, 0.4)', bgGrad: '#1c1c02' }
  };

  const colors = themeColors[theme] || themeColors.cyan;

  // Initialize base portal particles
  const initParticles = (width: number, height: number) => {
    const arr: Particle[] = [];
    const count = 180;
    const centerX = width / 2;
    const centerY = height / 2;
    
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const baseRadius = 60 + Math.random() * 120;
      const speed = 0.01 + Math.random() * 0.015;
      const size = 1.5 + Math.random() * 3;
      
      arr.push({
        x: centerX + Math.cos(angle) * baseRadius,
        y: centerY + Math.sin(angle) * baseRadius,
        vx: 0,
        vy: 0,
        size,
        color: '', // set dynamically based on theme
        alpha: 0.3 + Math.random() * 0.7,
        angle,
        speed,
        orbitRadius: baseRadius,
        baseRadius,
        life: Math.random() * 100,
        maxLife: 100 + Math.random() * 100
      });
    }
    particlesRef.current = arr;
  };

  // Trigger confetti burst
  const triggerConfetti = (width: number, height: number) => {
    const arr: Confetti[] = [...confettiRef.current];
    const count = 100;
    const centerX = width / 2;
    const centerY = height / 2;
    
    const confettiColors = [
      '#ff007f', '#00f0ff', '#ffee00', '#00ff66', '#a020f0', 
      '#ff7f00', '#ffffff', colors.primary, colors.secondary
    ];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const force = 4 + Math.random() * 10;
      const size = 4 + Math.random() * 6;
      
      arr.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force - 3, // slightly upward initial force
        size,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.3,
        alpha: 1,
        gravity: 0.15 + Math.random() * 0.1,
        life: 0,
        maxLife: 80 + Math.random() * 60
      });
    }
    confettiRef.current = arr;
    if (onConfettiTriggered) {
      onConfettiTriggered();
    }
  };

  // Watch for Victory gesture to trigger confetti
  useEffect(() => {
    if (gesture === 'Victory' && canvasRef.current) {
      triggerConfetti(canvasRef.current.width, canvasRef.current.height);
    }
  }, [gesture]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.parentElement?.getBoundingClientRect();
      canvas.width = rect?.width || 600;
      canvas.height = rect?.height || 500;
      
      if (particlesRef.current.length === 0) {
        initParticles(canvas.width, canvas.height);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // run once immediately

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Main canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localOrbX = canvas.width / 2;
    let localOrbY = canvas.height / 2;
    let pulseScale = 1;
    let pulseDirection = 1;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      // Draw background with subtle radial gradient
      ctx.fillStyle = colors.bgGrad;
      ctx.fillRect(0, 0, w, h);
      
      const radialGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.6);
      radialGrad.addColorStop(0, `${colors.glow}`);
      radialGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = radialGrad;
      ctx.fillRect(0, 0, w, h);

      // Pulse calculations for central portal ring
      pulseScale += 0.008 * pulseDirection;
      if (pulseScale > 1.15) pulseDirection = -1;
      if (pulseScale < 0.95) pulseDirection = 1;

      // 1. Draw Portal Core Circle / Glow Rings
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 100 * pulseScale, 0, Math.PI * 2);
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = gesture === 'Closed_Fist' ? 1.5 : 3;
      ctx.shadowBlur = gesture === 'Open_Palm' ? 40 : 20;
      ctx.shadowColor = colors.primary;
      ctx.stroke();

      // Additional inner ring for depth
      ctx.beginPath();
      ctx.arc(cx, cy, 80 * (2 - pulseScale), 0, Math.PI * 2);
      ctx.strokeStyle = colors.secondary;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Draw HUD rings
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 15]);
      ctx.beginPath();
      ctx.arc(cx, cy, 220, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2. Update and draw portal particles
      particlesRef.current.forEach((p) => {
        p.life += 1;
        if (p.life > p.maxLife) {
          p.life = 0;
          p.orbitRadius = p.baseRadius;
        }

        // Adjust behavior based on hand gesture
        if (gesture === 'Closed_Fist') {
          // Freeze state: don't rotate, particles dim and turn cold/ice white-blue
          p.color = `rgba(186, 230, 253, ${p.alpha * 0.5})`; // ice blue
        } else if (gesture === 'Open_Palm') {
          // Expansion state: expand orbit radius outward rapidly
          p.orbitRadius += 6;
          if (p.orbitRadius > Math.max(w, h)) {
            p.orbitRadius = p.baseRadius * 0.5;
          }
          p.angle += p.speed * 2.5; // spin faster
          p.color = `rgba(255, 255, 255, ${p.alpha * 0.9})`; // brilliant bright
        } else {
          // Normal state: circular rotation around portal gate
          p.angle += p.speed;
          // Smoothly return to base orbit radius if modified
          if (Math.abs(p.orbitRadius - p.baseRadius) > 1) {
            p.orbitRadius += (p.baseRadius - p.orbitRadius) * 0.1;
          }
          p.color = p.orbitRadius < 110 ? colors.secondary : colors.primary;
        }

        // Calculate Cartesian coordinates
        const targetX = cx + Math.cos(p.angle) * p.orbitRadius;
        const targetY = cy + Math.sin(p.angle) * p.orbitRadius;

        p.x += (targetX - p.x) * 0.12;
        p.y += (targetY - p.y) * 0.12;

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = gesture === 'Open_Palm' ? 12 : 5;
        ctx.shadowColor = colors.primary;
        ctx.fill();

        // Connect lines for structural sci-fi lattice when fist is made (crystal structure)
        if (gesture === 'Closed_Fist') {
          particlesRef.current.forEach((other) => {
            const dist = Math.hypot(p.x - other.x, p.y - other.y);
            if (dist < 45) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(other.x, other.y);
              ctx.strokeStyle = `rgba(186, 230, 253, ${0.1 * (1 - dist / 45)})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          });
        }
      });

      // 3. Draw pointer orb if Pointing_Up is active and pointer position is provided
      if (gesture === 'Pointing_Up' && pointerPos) {
        // Map normalized coordinates to canvas width/height
        // Note: pointerPos has x and y in 0..1 range. We smoothly interpolate the position.
        const targetOrbX = pointerPos.x * w;
        const targetOrbY = pointerPos.y * h;
        
        localOrbX += (targetOrbX - localOrbX) * 0.25;
        localOrbY += (targetOrbY - localOrbY) * 0.25;

        // Draw energy trail from portal center to pointer
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo((cx + localOrbX) / 2 + Math.sin(Date.now() / 100) * 20, (cy + localOrbY) / 2 + Math.cos(Date.now() / 100) * 20, localOrbX, localOrbY);
        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 15;
        ctx.shadowColor = colors.primary;
        ctx.stroke();
        ctx.restore();

        // Draw glowing core orb
        ctx.save();
        ctx.shadowBlur = 30;
        ctx.shadowColor = colors.primary;
        
        // Outer glowing ring
        ctx.beginPath();
        ctx.arc(localOrbX, localOrbY, 20 + Math.sin(Date.now() / 200) * 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, 0.25)`;
        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        // Inner absolute core
        ctx.beginPath();
        ctx.arc(localOrbX, localOrbY, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();

        // Draw HUD alignment crosshairs
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        // Horizontal line
        ctx.beginPath();
        ctx.moveTo(localOrbX - 35, localOrbY);
        ctx.lineTo(localOrbX + 35, localOrbY);
        // Vertical line
        ctx.moveTo(localOrbX, localOrbY - 35);
        ctx.lineTo(localOrbX, localOrbY + 35);
        ctx.stroke();
        // Index coordinate indicator text
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '9px monospace';
        ctx.fillText(`X:${Math.round(pointerPos.x * 100)} Y:${Math.round(pointerPos.y * 100)}`, localOrbX + 15, localOrbY - 15);
        ctx.restore();
      }

      // 4. Update and draw Confetti
      confettiRef.current.forEach((c, index) => {
        c.life += 1;
        if (c.life > c.maxLife) {
          confettiRef.current.splice(index, 1);
          return;
        }

        // Apply physics
        c.vy += c.gravity;
        c.vx *= 0.98;
        c.vy *= 0.98;
        c.x += c.vx;
        c.y += c.vy;
        c.rotation += c.rotationSpeed;
        c.alpha = 1 - c.life / c.maxLife;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.fillStyle = c.color;
        ctx.globalAlpha = c.alpha;
        ctx.shadowBlur = 8;
        ctx.shadowColor = c.color;
        
        // Draw a diamond or ribbon confetti
        ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size);
        ctx.restore();
      });

      // Simple scanline overlay to make it look futuristic/analog
      ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1);
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gesture, colors, pointerPos]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)]">
      <canvas ref={canvasRef} className="block w-full h-full" id="portal_canvas_stage" />
      
      {/* Decorative Grid Overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:30px_30px]" />

      {/* Cybernetic Corners */}
      <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 pointer-events-none" style={{ borderColor: colors.primary }} />
      <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 pointer-events-none" style={{ borderColor: colors.primary }} />
      <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 pointer-events-none" style={{ borderColor: colors.primary }} />
      <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 pointer-events-none" style={{ borderColor: colors.primary }} />

      {/* Portal Status overlay */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/50 text-[10px] font-mono tracking-widest text-slate-400 flex items-center gap-2 shadow-lg">
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75`} style={{ backgroundColor: colors.primary }}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2`} style={{ backgroundColor: colors.primary }}></span>
        </span>
        PORTAL STATE: <span style={{ color: colors.primary }} className="font-bold uppercase">{gesture || 'STABLE'}</span>
      </div>
    </div>
  );
}
