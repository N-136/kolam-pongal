/* =========================================================
   js/levels.js
   Reusable level definitions for all six pulli kolam patterns.
   Coordinates are normalized around (0, 0) so every pattern
   scales crisply to desktop and mobile viewports.
   ========================================================= */

(function (global) {
  'use strict';

  /**
   * Generates points along a smooth polar closed curve.
   * `turns` allows multi-revolution braided (sikku) paths that
   * still form one continuous closed stroke.
   */
  function samplePolarPath(radiusFn, sampleCount, startAngle, turns) {
    const pts = [];
    const offset = startAngle !== undefined ? startAngle : -Math.PI / 2;
    const totalAngle = (turns || 1) * Math.PI * 2;
    for (let i = 0; i <= sampleCount; i++) {
      const t = (i / sampleCount) * totalAngle;
      const angle = offset + t;
      const r = radiusFn(angle, t);
      pts.push({
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r
      });
    }
    return pts;
  }

  /**
   * Generates points along a smooth parametric closed curve
   * (used for interwoven hypotrochoid / temple kolam braids).
   */
  function sampleParametricPath(pointFn, sampleCount, turns) {
    const pts = [];
    const totalAngle = (turns || 1) * Math.PI * 2;
    for (let i = 0; i <= sampleCount; i++) {
      const t = (i / sampleCount) * totalAngle;
      pts.push(pointFn(t));
    }
    return pts;
  }

  /**
   * Generates a symmetrical ring of pulli dots at a fixed radius.
   */
  function makeRadialDots(count, radius, role, startAngle) {
    const dots = [];
    const offset = startAngle !== undefined ? startAngle : -Math.PI / 2;
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2;
      dots.push({
        x: Math.cos(a) * radius,
        y: Math.sin(a) * radius,
        role: role || 'outer'
      });
    }
    return dots;
  }

  /**
   * Complete 6-level roster — every pattern is guaranteed to be
   * drawable in one continuous closed stroke.
   *
   * Difficulty scales via curve complexity, symmetry, multi-turn
   * braiding, route length, and tracing precision tolerances.
   */
  const LEVELS = [
    {
      id: 1,
      name: 'Udayam',
      difficulty: 'BEGINNER',
      theme: 'dawn',
      subtitle: 'Dawn Lotus · 5 Dots',
      description: 'A single-stroke four-petal kolam welcoming the morning sun of Pongal.',
      hintDuration: 2.8,
      dots: [
        { x: 0, y: -1, role: 'outer' },
        { x: 1, y: 0, role: 'outer' },
        { x: 0, y: 1, role: 'outer' },
        { x: -1, y: 0, role: 'outer' },
        { x: 0, y: 0, role: 'center' }
      ],
      viewRadius: 1.92,
      scoring: {
        perfectDistRatio: 0.12,
        maxDistRatio: 0.36,
        overdrawGraceRatio: 1.32
      },
      referencePath: samplePolarPath(function (theta) {
        return 1.07 + 0.46 * Math.cos(4 * theta) - 0.045 * Math.cos(8 * theta);
      }, 220, -Math.PI / 2, 1),
      closed: true
    },

    {
      id: 2,
      name: 'Floral Harmony',
      difficulty: 'EASY',
      theme: 'floral',
      subtitle: '8-Petal Mandala · 9 Dots',
      description: 'A balanced eight-petal floral kolam weaving smoothly around a radial dot grid.',
      hintDuration: 3.6,
      dots: [
        { x: 0, y: 0, role: 'center' }
      ].concat(makeRadialDots(8, 1.24, 'outer', -Math.PI / 2)),
      viewRadius: 2.02,
      scoring: {
        perfectDistRatio: 0.12,
        maxDistRatio: 0.34,
        overdrawGraceRatio: 1.32
      },
      // Symmetrical 8-petal floral wave (single continuous loop)
      referencePath: samplePolarPath(function (theta) {
        return 1.24 + 0.48 * Math.cos(8 * theta) - 0.03 * Math.cos(16 * theta);
      }, 320, -Math.PI / 2, 1),
      closed: true
    },

    {
      id: 3,
      name: 'Pongal Celebration',
      difficulty: 'MEDIUM',
      theme: 'pongal',
      subtitle: 'Braided Surya Star · 16 Dots',
      description: 'An intricate two-turn interlaced Pongal star drawn in one continuous festive stroke.',
      hintDuration: 5.0,
      dots: [
        { x: 0, y: 0, role: 'center' }
      ]
        .concat(makeRadialDots(5, 1.28, 'outer', -Math.PI / 2))
        .concat(makeRadialDots(5, 0.56, 'inner', -Math.PI / 2 + Math.PI / 5))
        .concat(makeRadialDots(5, 1.65, 'accent', -Math.PI / 2 + Math.PI / 5)),
      viewRadius: 2.15,
      scoring: {
        perfectDistRatio: 0.11,
        maxDistRatio: 0.31,
        overdrawGraceRatio: 1.32
      },
      // True interlaced 5-pointed Pongal Surya Star (2 revolutions = 1 braided continuous stroke)
      referencePath: samplePolarPath(function (_angle, t) {
        return 1.20 + 0.64 * Math.cos(2.5 * t);
      }, 440, -Math.PI / 2, 2),
      closed: true
    },

    {
      id: 4,
      name: 'Malligai Poo',
      difficulty: 'HARD',
      theme: 'malligai',
      subtitle: 'Jasmine Garland · 13 Dots',
      description: 'A delicate twelve-petal alternating jasmine kolam with brisk scalloped curves.',
      hintDuration: 5.6,
      // Fewer dots than Level 3: difficulty comes from intricate 12-petal geometry & tighter precision
      dots: [
        { x: 0, y: 0, role: 'center' }
      ]
        .concat(makeRadialDots(6, 1.32, 'outer', -Math.PI / 2))
        .concat(makeRadialDots(6, 1.18, 'inner', -Math.PI / 2 + Math.PI / 6)),
      viewRadius: 2.12,
      scoring: {
        perfectDistRatio: 0.095,
        maxDistRatio: 0.27,
        overdrawGraceRatio: 1.28
      },
      // 12-petal alternating scalloped jasmine blossom (single continuous loop)
      referencePath: samplePolarPath(function (_angle, t) {
        return 1.24 + 0.46 * Math.cos(12 * t) + 0.14 * Math.cos(6 * t) - 0.03 * Math.cos(24 * t);
      }, 480, -Math.PI / 2, 1),
      closed: true
    },

    {
      id: 5,
      name: 'Neli Kolam',
      difficulty: 'EXPERT',
      theme: 'neli',
      subtitle: 'Interwoven Sikku Weave · 8 Dots',
      description: 'A challenging three-turn interwoven sikku kolam looping endlessly around seven pulli dots.',
      hintDuration: 6.8,
      // Compact 8-dot pulli core: high difficulty through 3-turn crossing loops & route length
      dots: [
        { x: 0, y: 0, role: 'center' }
      ].concat(makeRadialDots(7, 1.36, 'outer', -Math.PI / 2)),
      viewRadius: 2.10,
      scoring: {
        perfectDistRatio: 0.088,
        maxDistRatio: 0.25,
        overdrawGraceRatio: 1.24
      },
      // Three-revolution 7-loop braided sikku kolam (one continuous closed stroke)
      referencePath: samplePolarPath(function (_angle, t) {
        return 1.18 + 0.58 * Math.cos((7 / 3) * t);
      }, 600, -Math.PI / 2, 3),
      closed: true
    },

    {
      id: 6,
      name: 'Thai Thirunaal',
      difficulty: 'EXTREME',
      theme: 'thirunaal',
      subtitle: 'Grand Pongal Mandala · 17 Dots',
      description: 'The crowning five-turn interwoven eight-pointed Pongal mandala — a master test of flow and precision.',
      hintDuration: 8.6,
      dots: [
        { x: 0, y: 0, role: 'center' }
      ]
        .concat(makeRadialDots(8, 1.32, 'outer', -Math.PI / 2))
        .concat(makeRadialDots(8, 1.68, 'accent', -Math.PI / 2 + Math.PI / 8)),
      viewRadius: 2.16,
      scoring: {
        perfectDistRatio: 0.08,
        maxDistRatio: 0.23,
        overdrawGraceRatio: 1.20
      },
      // Grand 5-turn hypotrochoid temple mandala (gcd(5, 3) = 1 -> 8 interlaced loops, 1 continuous stroke)
      referencePath: sampleParametricPath(function (t) {
        const ang = -Math.PI / 2 + t;
        const inner = -Math.PI / 2 - 0.6 * t;
        return {
          x: 1.05 * Math.cos(ang) + 0.76 * Math.cos(inner),
          y: 1.05 * Math.sin(ang) + 0.76 * Math.sin(inner)
        };
      }, 720, 5),
      closed: true
    }
  ];

  global.KolamApp = global.KolamApp || {};
  global.KolamApp.LEVELS = LEVELS;
})(window);
