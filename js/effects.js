/* =========================================================
   js/effects.js
   Lightweight particle systems for:
   1. Ambient background floating rice-flour / golden motes
   2. Foreground tracing sparkles & Pongal celebration bursts
   ========================================================= */

(function (global) {
  'use strict';

  const PALETTE = ['#E8DCC6', '#D6A64D', '#B96C79', '#78977C'];

  /**
   * Subtle full-viewport floating particles behind the game.
   */
  function createAmbientBackground(canvas) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let motes = [];
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(46, Math.max(22, Math.floor((width * height) / 28000)));
      motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.9 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -0.08 - Math.random() * 0.22,
          alpha: 0.12 + Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() < 0.65 ? '#E8DCC6' : (Math.random() < 0.6 ? '#D6A64D' : '#B96C79')
        });
      }
    }

    function tick(now) {
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx + Math.sin(t * 0.6 + m.phase) * 0.08;
        m.y += m.vy;

        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const twinkle = m.alpha * (0.65 + 0.35 * Math.sin(t * 1.4 + m.phase));
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    resize();
    rafId = window.requestAnimationFrame(tick);

    return {
      destroy: function () {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      }
    };
  }

  /**
   * Manages sparkles, expanding golden shockwave rings, and
   * celebratory petal/diamond bursts directly on the kolam canvas.
   */
  function createBoardEffects() {
    let particles = [];
    let rings = [];

    function spawnTrailSpark(x, y) {
      if (particles.length > 260) return;
      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 32,
        vy: (Math.random() - 0.5) * 32 - 8,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 1.3 + Math.random() * 2.1,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 4,
        color: Math.random() < 0.55 ? '#D6A64D' : '#E8DCC6',
        shape: 'dot'
      });
    }

    function spawnCelebration(cx, cy, stars) {
      // Expanding golden shockwave halo rings
      const ringCount = Math.max(1, stars);
      for (let r = 0; r < ringCount; r++) {
        rings.push({
          x: cx,
          y: cy,
          radius: 18 + r * 14,
          maxRadius: 180 + r * 45,
          delay: r * 0.14,
          life: 0,
          maxLife: 0.95,
          color: r === 1 ? '#B96C79' : (r === 2 ? '#E8DCC6' : '#D6A64D')
        });
      }

      // Layered diamond/petal/dot particle burst
      const count = 34 + stars * 24;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 55 + Math.random() * 190;
        const shapePick = i % 5 === 0 ? 'petal' : (i % 2 === 0 ? 'diamond' : 'dot');
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 28,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.9,
          size: shapePick === 'petal' ? 3.5 + Math.random() * 3.5 : 2.1 + Math.random() * 3.6,
          rotation: angle,
          spin: (Math.random() - 0.5) * 5,
          color: PALETTE[i % PALETTE.length],
          shape: shapePick
        });
      }
    }

    function spawnRetryPulse(cx, cy) {
      rings.push({
        x: cx,
        y: cy,
        radius: 20,
        maxRadius: 130,
        delay: 0,
        life: 0,
        maxLife: 0.65,
        color: '#B96C79'
      });

      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18;
        const speed = 40 + Math.random() * 65;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          size: 1.8 + Math.random() * 1.8,
          rotation: 0,
          spin: 0,
          color: '#B96C79',
          shape: 'dot'
        });
      }
    }

    function updateAndDraw(ctx, dt) {
      if (rings.length > 0) {
        const aliveRings = [];
        ctx.save();
        for (let i = 0; i < rings.length; i++) {
          const rg = rings[i];
          if (rg.delay > 0) {
            rg.delay -= dt;
            aliveRings.push(rg);
            continue;
          }
          rg.life += dt;
          if (rg.life >= rg.maxLife) continue;
          const t = rg.life / rg.maxLife;
          const eased = 1 - Math.pow(1 - t, 3);
          const rad = rg.radius + (rg.maxRadius - rg.radius) * eased;
          ctx.globalAlpha = (1 - t) * 0.55;
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = Math.max(0.8, 3.2 * (1 - t));
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
          ctx.stroke();
          aliveRings.push(rg);
        }
        ctx.restore();
        rings = aliveRings;
      }

      if (particles.length === 0) return;

      const alive = [];
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) continue;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 24 * dt;
        p.rotation += p.spin * dt;

        const ratio = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, ratio);
        ctx.fillStyle = p.color;

        if (p.shape === 'diamond') {
          const s = p.size * (0.6 + ratio * 0.5);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.72, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (p.shape === 'petal') {
          const s = p.size * (0.65 + ratio * 0.45);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.5 + ratio * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        alive.push(p);
      }
      ctx.restore();
      particles = alive;
    }

    function clear() {
      particles = [];
      rings = [];
    }

    return {
      spawnTrailSpark: spawnTrailSpark,
      spawnCelebration: spawnCelebration,
      spawnRetryPulse: spawnRetryPulse,
      updateAndDraw: updateAndDraw,
      clear: clear
    };
  }

  global.KolamApp = global.KolamApp || {};
  global.KolamApp.Effects = {
    createAmbientBackground: createAmbientBackground,
    createBoardEffects: createBoardEffects
  };
})(window);
