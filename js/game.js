/* =========================================================
   js/game.js
   Core game loop, pointer/touch input handling, one-stroke
   state machine, hint animation, and resize management.
   ========================================================= */

(function (global) {
  'use strict';

  function createGameController(options) {
    const canvas = options.canvas;
    const ctx = canvas.getContext('2d');
    const onStatus = options.onStatus || function () {};
    const onResult = options.onResult || function () {};
    const onReset = options.onReset || function () {};

    const Kolam = global.KolamApp.Kolam;
    const Effects = global.KolamApp.Effects;
    const boardEffects = Effects.createBoardEffects();

    let level = null;
    let width = 0;
    let height = 0;
    let transform = null;
    let refCanvasPoints = [];
    let dotCanvasPoints = [];

    // Interaction state: 'idle' | 'drawing' | 'scored'
    let state = 'idle';
    let activePointerId = null;
    let playerNormPoints = []; // stored normalized so resizes preserve the stroke
    let playerCanvasPoints = [];
    let evaluation = null;
    let lastSparkPoint = null;

    // Hint animation state
    let hintActive = false;
    let hintElapsed = 0;
    const HINT_DURATION = 2.8; // seconds

    // Render loop bookkeeping
    let rafId = null;
    let lastTime = 0;
    let resultTimer = null;

    function rebuildGeometry() {
      if (!level || width === 0 || height === 0) return;
      transform = Kolam.createTransform(level, width, height);
      refCanvasPoints = level.referencePath.map(transform.toCanvas);
      dotCanvasPoints = level.dots.map(function (d) {
        const pt = transform.toCanvas(d);
        return { x: pt.x, y: pt.y, role: d.role };
      });
      playerCanvasPoints = playerNormPoints.map(transform.toCanvas);

      // Re-evaluate if a completed stroke is on screen during resize
      if (state === 'scored' && playerCanvasPoints.length >= 2) {
        evaluation = Kolam.evaluateStroke(
          playerCanvasPoints,
          refCanvasPoints,
          level,
          transform.gridUnit
        );
      }
    }

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildGeometry();
    }

    function toNorm(pt) {
      return {
        x: (pt.x - transform.cx) / transform.gridUnit,
        y: (pt.y - transform.cy) / transform.gridUnit
      };
    }

    function getCanvasPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      };
    }

    function clearPendingResult() {
      if (resultTimer !== null) {
        window.clearTimeout(resultTimer);
        resultTimer = null;
      }
    }

    function loadLevel(nextLevel) {
      level = nextLevel;
      clearPendingResult();
      state = 'idle';
      activePointerId = null;
      playerNormPoints = [];
      playerCanvasPoints = [];
      evaluation = null;
      lastSparkPoint = null;
      hintActive = false;
      hintElapsed = 0;
      boardEffects.clear();
      resizeCanvas();
      onStatus('Trace from the golden ring in one stroke', 'default');
      onReset();
    }

    function resetStroke() {
      clearPendingResult();
      state = 'idle';
      activePointerId = null;
      playerNormPoints = [];
      playerCanvasPoints = [];
      evaluation = null;
      lastSparkPoint = null;
      hintActive = false;
      hintElapsed = 0;
      boardEffects.clear();
      onStatus('Trace from the golden ring in one stroke', 'default');
      onReset();
    }

    function triggerHint() {
      if (!level) return;
      hintActive = true;
      hintElapsed = 0;
      const dotCount = level.dots.length;
      if (state === 'scored') {
        onStatus('Watch the golden guide, then press Reset or draw again', 'drawing');
      } else {
        onStatus('Follow the golden spark around all ' + dotCount + ' dots', 'drawing');
      }
    }

    function finishStroke() {
      const len = Kolam.pathLength(playerCanvasPoints);
      const minLen = Math.max(36, transform.gridUnit * 0.42);

      if (len < minLen) {
        // Ignore tiny accidental taps/clicks
        playerNormPoints = [];
        playerCanvasPoints = [];
        lastSparkPoint = null;
        state = 'idle';
        onStatus('Hold and drag around the pattern in one continuous stroke', 'warn');
        return;
      }

      evaluation = Kolam.evaluateStroke(
        playerCanvasPoints,
        refCanvasPoints,
        level,
        transform.gridUnit
      );
      state = 'scored';

      if (evaluation.passed) {
        boardEffects.spawnCelebration(transform.cx, transform.cy, evaluation.stars);
        onStatus('Score: ' + evaluation.accuracy + '% · Beautiful kolam!', 'success');
      } else {
        boardEffects.spawnRetryPulse(transform.cx, transform.cy);
        onStatus('Score: ' + evaluation.accuracy + '% · Keep tracing closer to the guide', 'warn');
      }

      // Brief pause so players enjoy the sparkle burst & stroke coloring before modal
      clearPendingResult();
      resultTimer = window.setTimeout(function () {
        resultTimer = null;
        onResult(evaluation, level);
      }, 650);
    }

    function handlePointerDown(event) {
      if (!level || !transform) return;
      // Only primary mouse button (touch/pen always have button 0 or -1)
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (activePointerId !== null) return;

      // Clear any previous scored drawing so starting a new continuous stroke feels effortless
      if (state === 'scored') {
        clearPendingResult();
        evaluation = null;
        onReset();
      }

      hintActive = false;
      hintElapsed = 0;
      activePointerId = event.pointerId;
      state = 'drawing';

      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        // Some synthetic events may not support pointer capture
      }

      const pt = getCanvasPoint(event);
      playerCanvasPoints = [pt];
      playerNormPoints = [toNorm(pt)];
      lastSparkPoint = pt;
      boardEffects.spawnTrailSpark(pt.x, pt.y);
      onStatus('Tracing… keep going without lifting', 'drawing');
      event.preventDefault();
    }

    function handlePointerMove(event) {
      if (state !== 'drawing' || event.pointerId !== activePointerId) return;

      const pt = getCanvasPoint(event);
      const prev = playerCanvasPoints[playerCanvasPoints.length - 1];
      // Skip ultra-tiny jitter to keep polyline clean and fast
      if (prev && Kolam.dist(prev, pt) < 2.5) return;

      playerCanvasPoints.push(pt);
      playerNormPoints.push(toNorm(pt));

      if (!lastSparkPoint || Kolam.dist(lastSparkPoint, pt) >= 12) {
        boardEffects.spawnTrailSpark(pt.x, pt.y);
        lastSparkPoint = pt;
      }
      event.preventDefault();
    }

    function handlePointerEnd(event) {
      if (state !== 'drawing' || event.pointerId !== activePointerId) return;

      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch (err) {
        // Ignore if already released
      }
      activePointerId = null;
      finishStroke();
    }

    function render(now) {
      const timeSec = now * 0.001;
      const dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
      lastTime = now;

      if (level && transform && width > 0 && height > 0) {
        ctx.clearRect(0, 0, width, height);

        // 1. Subtle Pongal aura & theme-specific ornaments
        Kolam.drawBackgroundOrnament(ctx, transform, timeSec, level);

        // 2. Reference kolam guide (and missed segments after scoring)
        Kolam.drawReferencePath(ctx, refCanvasPoints, evaluation);

        // 3. Starting ring pulse while idle or showing hint
        const showStart = state === 'idle' || hintActive;
        Kolam.drawStartMarker(ctx, refCanvasPoints[0], timeSec, showStart);

        // 4. Hint animated comet (duration scales per level complexity)
        if (hintActive) {
          hintElapsed += dt;
          const duration = (level && level.hintDuration) || HINT_DURATION;
          const progress = hintElapsed / duration;
          if (progress >= 1) {
            hintActive = false;
            hintElapsed = 0;
          } else {
            Kolam.drawHintAnimation(ctx, refCanvasPoints, progress);
          }
        }

        // 5. Pulli dot grid (with gentle center glow breathing)
        Kolam.drawDots(ctx, dotCanvasPoints, transform.gridUnit, timeSec);

        // 6. Player stroke (live or color-graded with soft shimmer after evaluation)
        if (state === 'scored' && evaluation) {
          Kolam.drawEvaluatedStroke(ctx, evaluation, timeSec);
        } else if (playerCanvasPoints.length >= 2) {
          Kolam.drawActiveStroke(ctx, playerCanvasPoints);
        }

        // 7. Sparks & celebration particles
        boardEffects.updateAndDraw(ctx, dt);
      }

      rafId = window.requestAnimationFrame(render);
    }

    function startLoop() {
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(render);
      }
    }

    // Bind events once
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerEnd);
    canvas.addEventListener('pointercancel', handlePointerEnd);
    window.addEventListener('resize', resizeCanvas);

    startLoop();

    return {
      loadLevel: loadLevel,
      resetStroke: resetStroke,
      triggerHint: triggerHint,
      triggerCelebration: function () {
        if (transform) boardEffects.spawnCelebration(transform.cx, transform.cy, 3);
      },
      resize: resizeCanvas,
      getLastEvaluation: function () { return evaluation; },
      isScored: function () { return state === 'scored' && evaluation !== null; }
    };
  }

  global.KolamApp = global.KolamApp || {};
  global.KolamApp.createGameController = createGameController;
})(window);
