/* =========================================================
   js/kolam.js
   Geometry helpers, coordinate transforms, path resampling,
   scoring algorithm (Coverage + Precision + anti-scribble),
   and layered Canvas rendering for the kolam board.
   ========================================================= */

(function (global) {
  'use strict';

  const COLORS = {
    bg: '#171923',
    ivory: '#E8DCC6',
    gold: '#D6A64D',
    rose: '#B96C79',
    sage: '#78977C'
  };

  function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /**
   * Computes total polyline length of an array of {x, y} points.
   */
  function pathLength(points) {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += dist(points[i - 1], points[i]);
    }
    return total;
  }

  /**
   * Resamples a polyline to evenly spaced points so scoring is
   * independent of how fast or slowly the player drags.
   */
  function resamplePath(points, spacing) {
    if (!points || points.length < 2) return points ? points.slice() : [];
    const total = pathLength(points);
    if (total === 0) return [points[0]];

    const count = Math.max(2, Math.min(500, Math.round(total / spacing)));
    const step = total / (count - 1);
    const out = [{ x: points[0].x, y: points[0].y }];

    let segIdx = 0;
    let segStart = points[0];
    let accum = 0;

    for (let i = 1; i < count - 1; i++) {
      const target = i * step;
      while (segIdx < points.length - 1) {
        const segEnd = points[segIdx + 1];
        const segLen = dist(segStart, segEnd);
        if (accum + segLen >= target && segLen > 0) {
          const t = (target - accum) / segLen;
          out.push({
            x: segStart.x + (segEnd.x - segStart.x) * t,
            y: segStart.y + (segEnd.y - segStart.y) * t
          });
          break;
        }
        accum += segLen;
        segIdx++;
        segStart = points[segIdx];
      }
    }

    out.push({
      x: points[points.length - 1].x,
      y: points[points.length - 1].y
    });
    return out;
  }

  /**
   * Maps normalized level coordinates to canvas CSS pixel space.
   */
  function createTransform(level, width, height) {
    const minSide = Math.min(width, height);
    const usable = minSide * 0.88;
    const gridUnit = usable / (level.viewRadius * 2);
    const cx = width / 2;
    const cy = height / 2;

    return {
      cx: cx,
      cy: cy,
      gridUnit: gridUnit,
      toCanvas: function (p) {
        return {
          x: cx + p.x * gridUnit,
          y: cy + p.y * gridUnit
        };
      }
    };
  }

  /**
   * Smooth falloff converting point-to-path distance into [0, 1].
   * Inside perfectDist -> full score (1.0).
   * Beyond maxDist -> zero score (0.0).
   */
  function distanceCredit(d, perfectDist, maxDist) {
    if (d <= perfectDist) return 1;
    if (d >= maxDist) return 0;
    const t = (d - perfectDist) / (maxDist - perfectDist);
    // Cosine easing feels noticeably fairer than a hard linear cutoff
    return 0.5 * (1 + Math.cos(Math.PI * t));
  }

  function nearestDistance(point, path) {
    let best = Infinity;
    for (let i = 0; i < path.length; i++) {
      const d = dist(point, path[i]);
      if (d < best) best = d;
    }
    return best;
  }

  /**
   * Evaluates a player's single continuous stroke against the reference path.
   * Returns fair, transparent metrics:
   *  - accuracy (0..100 integer)
   *  - coverage (0..100 integer): how much of the kolam was traced
   *  - precision (0..100 integer): how closely the player stayed on the guide
   *  - stars (0..3)
   *  - passed (boolean, true when accuracy >= 60)
   *  - playerPointScores: per-point [0..1] quality for color-coded visual feedback
   *  - missedRefMask: boolean array indicating reference segments left untraced
   */
  function evaluateStroke(rawPlayerPoints, refCanvasPoints, level, gridUnit) {
    const perfectDist = gridUnit * level.scoring.perfectDistRatio;
    const maxDist = gridUnit * level.scoring.maxDistRatio;

    const refSpacing = Math.max(4, gridUnit * 0.045);
    const refSampled = resamplePath(refCanvasPoints, refSpacing);
    const playerSampled = resamplePath(rawPlayerPoints, Math.max(4, gridUnit * 0.045));

    const refLen = pathLength(refCanvasPoints);
    const playerLen = pathLength(rawPlayerPoints);

    // 1. Coverage: did the player visit the entire reference path?
    let covSum = 0;
    const missedRefMask = [];
    for (let i = 0; i < refSampled.length; i++) {
      const d = nearestDistance(refSampled[i], playerSampled);
      const c = distanceCredit(d, perfectDist, maxDist);
      covSum += c;
      missedRefMask.push(c < 0.45);
    }
    const coverage = covSum / refSampled.length;

    // 2. Precision: did every part of the player's stroke stay near the guide?
    let precSum = 0;
    const playerPointScores = [];
    for (let i = 0; i < playerSampled.length; i++) {
      const d = nearestDistance(playerSampled[i], refSampled);
      const c = distanceCredit(d, perfectDist, maxDist);
      precSum += c;
      playerPointScores.push(c);
    }
    const precision = precSum / playerSampled.length;

    // 3. Anti-scribble & completeness checks:
    //    - Penalize extreme overdrawing / backtracking above `grace`.
    //    - Penalize stopping far short (`< 0.82` of route length) so partial
    //      passes on multi-turn braids (L3, L5, L6) cannot earn passing scores
    //      merely by passing near crossing lanes of untraced loops.
    const lenRatio = refLen > 0 ? playerLen / refLen : 0;
    const grace = level.scoring.overdrawGraceRatio || 1.32;
    const overdrawFactor = lenRatio > grace
      ? clamp(1 - (lenRatio - grace) * 0.55, 0.25, 1)
      : 1;
    const minLenGrace = 0.82;
    const underdrawFactor = lenRatio < minLenGrace
      ? clamp(lenRatio / minLenGrace, 0.25, 1)
      : 1;

    // 4. Combined fair accuracy: Coverage * Precision * overdrawFactor * underdrawFactor
    const accuracyFloat = clamp(coverage * precision * overdrawFactor * underdrawFactor, 0, 1);

    const accuracy = Math.round(accuracyFloat * 100);
    const stars = accuracy >= 90 ? 3 : accuracy >= 75 ? 2 : accuracy >= 60 ? 1 : 0;

    return {
      accuracy: accuracy,
      coverage: Math.round(coverage * 100),
      precision: Math.round(precision * 100),
      lenRatio: lenRatio,
      stars: stars,
      passed: accuracy >= 60,
      overdrawn: lenRatio > grace,
      underdrawn: lenRatio < minLenGrace,
      playerSampled: playerSampled,
      playerPointScores: playerPointScores,
      refSampled: refSampled,
      missedRefMask: missedRefMask
    };
  }

  /**
   * Traces a polyline path onto a 2D canvas context.
   */
  function tracePolyline(ctx, points) {
    if (!points || points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
  }

  /**
   * Traces a polyline path using smooth quadratic midpoint curves
   * so hand-drawn strokes look fluid like poured rice flour.
   */
  function traceSmoothPolyline(ctx, points) {
    if (!points || points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    if (points.length === 2) {
      ctx.lineTo(points[1].x, points[1].y);
      return;
    }
    for (let i = 1; i < points.length - 1; i++) {
      const mx = (points[i].x + points[i + 1].x) * 0.5;
      const my = (points[i].y + points[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  /**
   * Renders delicate corner diamond inlays on the kolam slate board.
   */
  function drawCornerInlays(ctx, width, height) {
    const pad = 16;
    const arm = 12;
    const corners = [
      { x: pad, y: pad, sx: 1, sy: 1 },
      { x: width - pad, y: pad, sx: -1, sy: 1 },
      { x: pad, y: height - pad, sx: 1, sy: -1 },
      { x: width - pad, y: height - pad, sx: -1, sy: -1 }
    ];

    ctx.save();
    ctx.strokeStyle = 'rgba(214, 166, 77, 0.24)';
    ctx.fillStyle = 'rgba(214, 166, 77, 0.34)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < corners.length; i++) {
      const c = corners[i];
      ctx.beginPath();
      ctx.moveTo(c.x, c.y + c.sy * arm);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(c.x + c.sx * arm, c.y);
      ctx.stroke();

      // Tiny inner diamond dot
      const dx = c.x + c.sx * 6;
      const dy = c.y + c.sy * 6;
      ctx.beginPath();
      ctx.moveTo(dx, dy - 2);
      ctx.lineTo(dx + 2, dy);
      ctx.lineTo(dx, dy + 2);
      ctx.lineTo(dx - 2, dy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Renders the subtle ornamental frame rings behind the dot grid.
   * Adapts visual accents for each level theme ('dawn', 'floral', 'pongal').
   */
  function drawBackgroundOrnament(ctx, transform, timeSec, level) {
    const cx = transform.cx;
    const cy = transform.cy;
    const u = transform.gridUnit;
    const theme = (level && level.theme) || 'dawn';

    ctx.save();
    // Subtle corner slate inlays
    drawCornerInlays(ctx, ctx.canvas.clientWidth || cx * 2, ctx.canvas.clientHeight || cy * 2);

    // Outer soft aura (warm oil-lamp glow)
    const aura = ctx.createRadialGradient(cx, cy, u * 0.12, cx, cy, u * 2.12);
    if (theme === 'thirunaal') {
      aura.addColorStop(0, 'rgba(214, 166, 77, 0.2)');
      aura.addColorStop(0.42, 'rgba(185, 108, 121, 0.085)');
      aura.addColorStop(0.76, 'rgba(120, 151, 124, 0.055)');
      aura.addColorStop(1, 'rgba(23, 25, 35, 0)');
    } else if (theme === 'neli') {
      aura.addColorStop(0, 'rgba(185, 108, 121, 0.13)');
      aura.addColorStop(0.48, 'rgba(214, 166, 77, 0.065)');
      aura.addColorStop(0.82, 'rgba(120, 151, 124, 0.035)');
      aura.addColorStop(1, 'rgba(23, 25, 35, 0)');
    } else if (theme === 'malligai') {
      aura.addColorStop(0, 'rgba(232, 220, 198, 0.12)');
      aura.addColorStop(0.46, 'rgba(120, 151, 124, 0.075)');
      aura.addColorStop(0.8, 'rgba(214, 166, 77, 0.04)');
      aura.addColorStop(1, 'rgba(23, 25, 35, 0)');
    } else if (theme === 'pongal') {
      aura.addColorStop(0, 'rgba(214, 166, 77, 0.16)');
      aura.addColorStop(0.48, 'rgba(185, 108, 121, 0.065)');
      aura.addColorStop(0.8, 'rgba(120, 151, 124, 0.045)');
      aura.addColorStop(1, 'rgba(23, 25, 35, 0)');
    } else if (theme === 'floral') {
      aura.addColorStop(0, 'rgba(120, 151, 124, 0.13)');
      aura.addColorStop(0.5, 'rgba(214, 166, 77, 0.06)');
      aura.addColorStop(1, 'rgba(23, 25, 35, 0)');
    } else {
      aura.addColorStop(0, 'rgba(214, 166, 77, 0.11)');
      aura.addColorStop(0.55, 'rgba(185, 108, 121, 0.04)');
      aura.addColorStop(1, 'rgba(23, 25, 35, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, u * 2.12, 0, Math.PI * 2);
    ctx.fill();

    // Soft hairline double ring
    const ringRadius = theme === 'thirunaal' || theme === 'pongal'
      ? u * 1.94
      : (theme === 'neli' || theme === 'malligai' ? u * 1.90 : (theme === 'floral' ? u * 1.82 : u * 1.72));
    ctx.strokeStyle = 'rgba(232, 220, 198, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, ringRadius - u * 0.06, 0, Math.PI * 2);
    ctx.stroke();

    // Dashed brass compass ring
    ctx.strokeStyle = theme === 'thirunaal'
      ? 'rgba(214, 166, 77, 0.28)'
      : (theme === 'pongal' ? 'rgba(214, 166, 77, 0.24)' : 'rgba(214, 166, 77, 0.14)');
    ctx.lineWidth = theme === 'thirunaal' || theme === 'pongal' ? 1.25 : 1;
    ctx.setLineDash([4, 9]);
    ctx.beginPath();
    ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Level 2: subtle sage floral harmony petals around the outer ring
    if (theme === 'floral') {
      const pulse = 0.24 + 0.08 * Math.sin(timeSec * 1.5);
      ctx.strokeStyle = 'rgba(120, 151, 124, ' + pulse.toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        const r1 = u * 1.76;
        const r2 = u * 1.88;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();

        // Tiny ivory floral bead between petals
        const ba = a + Math.PI / 8;
        ctx.fillStyle = 'rgba(232, 220, 198, 0.26)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ba) * u * 1.82, cy + Math.sin(ba) * u * 1.82, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Level 3: Festive Pongal Surya rays, marigold garland beads, and sugarcane arcs
    if (theme === 'pongal') {
      const rayPulse = 0.22 + 0.1 * Math.sin(timeSec * 2.0);
      // 10 golden Surya (sun) rays aligned with the 5-pointed star symmetry
      ctx.lineCap = 'round';
      for (let i = 0; i < 20; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 10;
        const isMajor = i % 2 === 0;
        const r1 = u * 1.91;
        const r2 = isMajor ? u * 2.06 : u * 1.98;
        ctx.strokeStyle = isMajor
          ? 'rgba(214, 166, 77, ' + (rayPulse + 0.16).toFixed(3) + ')'
          : 'rgba(232, 220, 198, ' + (rayPulse * 0.7).toFixed(3) + ')';
        ctx.lineWidth = isMajor ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }

      // Alternating marigold (gold) & rose garland beads along outer halo
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.PI / 10;
        const bx = cx + Math.cos(a) * u * 1.94;
        const by = cy + Math.sin(a) * u * 1.94;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(214, 166, 77, 0.55)' : 'rgba(185, 108, 121, 0.55)';
        ctx.beginPath();
        ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle sugarcane-leaf sage arcs flanking left & right
      ctx.strokeStyle = 'rgba(120, 151, 124, 0.34)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, u * 2.09, Math.PI * 0.78, Math.PI * 1.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, u * 2.09, -Math.PI * 0.22, Math.PI * 0.22);
      ctx.stroke();

      // Tiny inner lotus diamond framing the center pulli
      ctx.strokeStyle = 'rgba(185, 108, 121, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, u * 0.34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
      return;
    }

    // Level 4 (malligai): delicate 12-bud ivory & sage jasmine garland ring
    if (theme === 'malligai') {
      const budPulse = 0.32 + 0.1 * Math.sin(timeSec * 1.7);
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 6;
        const isMajor = i % 2 === 0;
        const bx = cx + Math.cos(a) * u * 1.9;
        const by = cy + Math.sin(a) * u * 1.9;
        ctx.fillStyle = isMajor
          ? 'rgba(232, 220, 198, ' + (budPulse + 0.18).toFixed(3) + ')'
          : 'rgba(120, 151, 124, ' + (budPulse + 0.08).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(bx, by, isMajor ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();

        const r1 = u * 1.94;
        const r2 = isMajor ? u * 2.02 : u * 1.98;
        ctx.strokeStyle = isMajor ? 'rgba(232, 220, 198, 0.26)' : 'rgba(120, 151, 124, 0.24)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Level 5 (neli): 7-fold interwoven brass diamonds & subtle inner halo
    if (theme === 'neli') {
      const neliPulse = 0.26 + 0.09 * Math.sin(timeSec * 1.9);
      ctx.strokeStyle = 'rgba(185, 108, 121, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, u * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 7;
        const dx = cx + Math.cos(a) * u * 1.9;
        const dy = cy + Math.sin(a) * u * 1.9;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(a + Math.PI / 4);
        ctx.fillStyle = 'rgba(214, 166, 77, ' + (neliPulse + 0.2).toFixed(3) + ')';
        ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
        ctx.restore();

        const ba = a + Math.PI / 7;
        ctx.fillStyle = 'rgba(185, 108, 121, 0.38)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ba) * u * 1.9, cy + Math.sin(ba) * u * 1.9, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Level 6 (thirunaal): grand 16-ray royal Surya crown, tri-tone garland & sugarcane arcs
    if (theme === 'thirunaal') {
      const glowPulse = 0.26 + 0.1 * Math.sin(timeSec * 2.1);

      // Inner triple sanctuary ring
      ctx.strokeStyle = 'rgba(214, 166, 77, 0.18)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, u * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      // 16 alternating royal Surya rays (aligned with 8-fold mandala)
      ctx.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 8;
        const isMajor = i % 2 === 0;
        const r1 = u * 1.92;
        const r2 = isMajor ? u * 2.09 : u * 2.0;
        ctx.strokeStyle = isMajor
          ? 'rgba(214, 166, 77, ' + (glowPulse + 0.22).toFixed(3) + ')'
          : 'rgba(185, 108, 121, ' + (glowPulse + 0.08).toFixed(3) + ')';
        ctx.lineWidth = isMajor ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }

      // Alternating marigold (gold), rose, and sage festive garland beads
      const beadColors = [
        'rgba(214, 166, 77, 0.65)',
        'rgba(185, 108, 121, 0.6)',
        'rgba(120, 151, 124, 0.6)',
        'rgba(232, 220, 198, 0.5)'
      ];
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 8 + Math.PI / 16;
        ctx.fillStyle = beadColors[i % beadColors.length];
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * u * 1.94, cy + Math.sin(a) * u * 1.94, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer celebratory sugarcane-leaf sage arcs (4 symmetric quadrants)
      ctx.strokeStyle = 'rgba(120, 151, 124, 0.36)';
      ctx.lineWidth = 2.4;
      for (let q = 0; q < 4; q++) {
        const mid = -Math.PI / 2 + (q * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, u * 2.11, mid + 0.24, mid + Math.PI / 2 - 0.24);
        ctx.stroke();
      }

      ctx.restore();
      return;
    }

    // Level 1 (dawn): 4 tiny cardinal lotus ticks
    const tickPulse = 0.25 + 0.08 * Math.sin(timeSec * 1.8);
    ctx.strokeStyle = 'rgba(120, 151, 124, ' + tickPulse.toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const r1 = u * 1.66;
      const r2 = u * 1.79;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Renders the reference kolam guide pattern with recessed slate groove.
   */
  function drawReferencePath(ctx, refCanvasPoints, evaluation) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Subtle recessed chalk groove under the guide
    traceSmoothPolyline(ctx, refCanvasPoints);
    ctx.strokeStyle = 'rgba(232, 220, 198, 0.065)';
    ctx.lineWidth = 11;
    ctx.stroke();

    // Soft hairline ribbon framing the dotted guide
    traceSmoothPolyline(ctx, refCanvasPoints);
    ctx.strokeStyle = evaluation ? 'rgba(214, 166, 77, 0.08)' : 'rgba(214, 166, 77, 0.14)';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Crisp dotted ivory guide
    traceSmoothPolyline(ctx, refCanvasPoints);
    ctx.strokeStyle = evaluation ? 'rgba(232, 220, 198, 0.2)' : 'rgba(232, 220, 198, 0.44)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 9]);
    ctx.stroke();
    ctx.setLineDash([]);

    // After scoring, gently highlight missed guide segments in muted rose
    if (evaluation && evaluation.missedRefMask && evaluation.refSampled) {
      const pts = evaluation.refSampled;
      const mask = evaluation.missedRefMask;
      ctx.strokeStyle = 'rgba(185, 108, 121, 0.82)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([5, 6]);
      for (let i = 1; i < pts.length; i++) {
        if (mask[i]) {
          ctx.beginPath();
          ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
          ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /**
   * Draws the pulsing starting marker so players immediately see where to begin.
   */
  function drawStartMarker(ctx, startPoint, timeSec, visible) {
    if (!visible || !startPoint) return;
    const pulse = (Math.sin(timeSec * 3.6) + 1) * 0.5;

    ctx.save();
    // Outer pulsing halo
    ctx.beginPath();
    ctx.arc(startPoint.x, startPoint.y, 11 + pulse * 9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(214, 166, 77, ' + (0.65 - pulse * 0.45).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner gold ring
    ctx.beginPath();
    ctx.arc(startPoint.x, startPoint.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(214, 166, 77, 0.25)';
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tiny core dot
    ctx.beginPath();
    ctx.arc(startPoint.x, startPoint.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ivory;
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws the traditional pulli dot grid with crisp bevel rings,
   * soft radiant glows, and specular highlights.
   */
  function drawDots(ctx, dotCanvasPoints, gridUnit, timeSec) {
    const outerR = clamp(gridUnit * 0.065, 4.5, 8.5);
    const centerR = clamp(gridUnit * 0.084, 5.8, 10.6);
    const accentR = clamp(gridUnit * 0.05, 3.6, 6.4);
    const breath = timeSec !== undefined ? 0.5 + 0.5 * Math.sin(timeSec * 2.2) : 0.5;

    ctx.save();
    for (let i = 0; i < dotCanvasPoints.length; i++) {
      const d = dotCanvasPoints[i];
      const isCenter = d.role === 'center';
      const isInner = d.role === 'inner';
      const isAccent = d.role === 'accent';
      const r = isCenter ? centerR : (isInner || isAccent ? accentR : outerR);

      const dotColor = isCenter
        ? COLORS.rose
        : (isInner ? COLORS.sage : (isAccent ? COLORS.ivory : COLORS.gold));
      const glowAlpha = isCenter ? 0.32 + breath * 0.14 : 0.25;
      const glowColor = isCenter
        ? 'rgba(185, 108, 121, ' + glowAlpha.toFixed(3) + ')'
        : (isInner ? 'rgba(120, 151, 124, 0.3)' : 'rgba(214, 166, 77, 0.27)');

      // Subtle warm glow behind each pulli dot
      const glow = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r * 3.2);
      glow.addColorStop(0, glowColor);
      glow.addColorStop(1, 'rgba(23, 25, 35, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Delicate dark contact halo so dots sit crisply over any stroke
      ctx.beginPath();
      ctx.arc(d.x, d.y, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(23, 25, 35, 0.55)';
      ctx.fill();

      // Pulli dot body
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();

      // Crisp ivory/gold highlight ring
      ctx.lineWidth = isAccent ? 1.25 : 1.6;
      ctx.strokeStyle = isAccent ? COLORS.gold : COLORS.ivory;
      ctx.stroke();

      // Tiny specular glint for handcrafted bead finish
      ctx.beginPath();
      ctx.arc(d.x - r * 0.28, d.y - r * 0.28, Math.max(1, r * 0.24), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 250, 240, 0.55)';
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws the player's live smooth glowing rice-flour stroke.
   */
  function drawActiveStroke(ctx, points) {
    if (!points || points.length < 2) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Wide soft golden bloom
    traceSmoothPolyline(ctx, points);
    ctx.strokeStyle = 'rgba(214, 166, 77, 0.24)';
    ctx.lineWidth = 15;
    ctx.stroke();

    // Mid warm cream halo
    traceSmoothPolyline(ctx, points);
    ctx.strokeStyle = 'rgba(232, 220, 198, 0.34)';
    ctx.lineWidth = 7.6;
    ctx.stroke();

    // Inner bright ivory rice-flour line
    traceSmoothPolyline(ctx, points);
    ctx.strokeStyle = COLORS.ivory;
    ctx.lineWidth = 4.5;
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 14;
    ctx.stroke();

    // Luminous rice-flour stylus tip at the active drawing point
    const tip = points[points.length - 1];
    ctx.shadowBlur = 0;
    const tipGlow = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 13);
    tipGlow.addColorStop(0, 'rgba(255, 250, 238, 0.95)');
    tipGlow.addColorStop(0.4, 'rgba(214, 166, 77, 0.55)');
    tipGlow.addColorStop(1, 'rgba(214, 166, 77, 0)');
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws the evaluated stroke color-coded by accuracy:
   *  - Ivory/Gold glow for accurate segments
   *  - Sage for slightly drifting segments
   *  - Muted Rose for segments well off the guide
   */
  function drawEvaluatedStroke(ctx, evaluation, timeSec) {
    const pts = evaluation.playerSampled;
    const scores = evaluation.playerPointScores;
    if (!pts || pts.length < 2) return;

    const shimmer = timeSec !== undefined ? 0.24 + 0.08 * Math.sin(timeSec * 2.6) : 0.26;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Soft celebratory bloom behind the entire stroke
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = evaluation.passed
      ? 'rgba(214, 166, 77, ' + shimmer.toFixed(3) + ')'
      : 'rgba(185, 108, 121, 0.22)';
    ctx.lineWidth = evaluation.passed ? 14 : 11;
    ctx.stroke();

    // Color-coded segments
    for (let i = 1; i < pts.length; i++) {
      const s = scores[i];
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
      ctx.lineTo(pts[i].x, pts[i].y);

      if (s >= 0.72) {
        ctx.strokeStyle = COLORS.ivory;
        ctx.shadowColor = COLORS.gold;
        ctx.shadowBlur = 11;
        ctx.lineWidth = 4.6;
      } else if (s >= 0.4) {
        ctx.strokeStyle = COLORS.sage;
        ctx.shadowColor = COLORS.sage;
        ctx.shadowBlur = 7;
        ctx.lineWidth = 4.2;
      } else {
        ctx.strokeStyle = COLORS.rose;
        ctx.shadowColor = COLORS.rose;
        ctx.shadowBlur = 7;
        ctx.lineWidth = 4;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws the animated golden comet used by the Hint button.
   */
  function drawHintAnimation(ctx, refCanvasPoints, progress) {
    if (progress <= 0 || progress >= 1 || refCanvasPoints.length < 2) return;

    const total = refCanvasPoints.length - 1;
    const headIdx = progress * total;
    // Cap comet tail length so multi-turn braids (L5, L6) stay easy to read
    const tailLength = Math.min(115, Math.max(18, Math.floor(total * 0.22)));
    const startIdx = Math.max(0, Math.floor(headIdx) - tailLength);
    const endIdx = Math.min(total, Math.ceil(headIdx));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Luminous trailing ribbon
    for (let i = startIdx + 1; i <= endIdx; i++) {
      const alpha = (i - startIdx) / Math.max(1, endIdx - startIdx);
      ctx.beginPath();
      ctx.moveTo(refCanvasPoints[i - 1].x, refCanvasPoints[i - 1].y);
      ctx.lineTo(refCanvasPoints[i].x, refCanvasPoints[i].y);
      ctx.strokeStyle = 'rgba(214, 166, 77, ' + (alpha * 0.9).toFixed(3) + ')';
      ctx.lineWidth = 2.5 + alpha * 5;
      ctx.stroke();
    }

    // Glowing comet head
    const hi = Math.floor(headIdx);
    const next = Math.min(total, hi + 1);
    const frac = headIdx - hi;
    const hx = refCanvasPoints[hi].x + (refCanvasPoints[next].x - refCanvasPoints[hi].x) * frac;
    const hy = refCanvasPoints[hi].y + (refCanvasPoints[next].y - refCanvasPoints[hi].y) * frac;

    const grad = ctx.createRadialGradient(hx, hy, 0, hx, hy, 20);
    grad.addColorStop(0, 'rgba(232, 220, 198, 1)');
    grad.addColorStop(0.35, 'rgba(214, 166, 77, 0.9)');
    grad.addColorStop(1, 'rgba(214, 166, 77, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(hx, hy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  global.KolamApp = global.KolamApp || {};
  global.KolamApp.Kolam = {
    COLORS: COLORS,
    dist: dist,
    pathLength: pathLength,
    resamplePath: resamplePath,
    createTransform: createTransform,
    evaluateStroke: evaluateStroke,
    drawBackgroundOrnament: drawBackgroundOrnament,
    drawReferencePath: drawReferencePath,
    drawStartMarker: drawStartMarker,
    drawDots: drawDots,
    drawActiveStroke: drawActiveStroke,
    drawEvaluatedStroke: drawEvaluatedStroke,
    drawHintAnimation: drawHintAnimation
  };
})(window);
