/* =========================================================
   js/main.js
   Wires screens, modals, level progression & unlocks (60%+),
   localStorage best stars, final completion celebration,
   keyboard shortcuts, ambient background, and game loop.
   ========================================================= */

(function () {
  'use strict';

  const App = window.KolamApp;
  const LEVELS = App.LEVELS;
  const STORAGE_KEY = 'kolam_pongal_progress_v1';
  const MAX_TOTAL_STARS = LEVELS.length * 3;

  // Screen elements
  const menuScreen = document.getElementById('menu-screen');
  const gameScreen = document.getElementById('game-screen');
  const bgCanvas = document.getElementById('bg-canvas');
  const kolamCanvas = document.getElementById('kolam-canvas');

  // Header & HUD
  const levelBadge = document.getElementById('level-badge');
  const levelTitle = document.getElementById('level-title');
  const levelSubtitle = document.getElementById('level-subtitle');
  const journeyDots = document.getElementById('journey-dots');
  const statusPill = document.getElementById('status-pill');

  // Menu & control buttons
  const btnStart = document.getElementById('btn-start');
  const btnStartLabel = document.getElementById('btn-start-label');
  const btnOpenLevels = document.getElementById('btn-open-levels');
  const btnInstructions = document.getElementById('btn-instructions');
  const menuProgressNote = document.getElementById('menu-progress-note');
  const btnBackMenu = document.getElementById('btn-back-menu');
  const btnGameLevels = document.getElementById('btn-game-levels');
  const btnGameHelp = document.getElementById('btn-game-help');
  const btnHint = document.getElementById('btn-hint');
  const btnReset = document.getElementById('btn-reset');
  const btnShowResults = document.getElementById('btn-show-results');

  // Instructions modal
  const instructionsModal = document.getElementById('instructions-modal');
  const btnCloseInstructions = document.getElementById('btn-close-instructions');
  const btnInstructionsPlay = document.getElementById('btn-instructions-play');
  const btnInstructionsBack = document.getElementById('btn-instructions-back');

  // Results modal
  const resultsModal = document.getElementById('results-modal');
  const resultsEyebrow = document.getElementById('results-eyebrow');
  const resultsTitle = document.getElementById('results-title');
  const resultsStars = Array.from(document.querySelectorAll('#results-stars .star-svg'));
  const resultsAccuracy = document.getElementById('results-accuracy');
  const metricCoverage = document.getElementById('metric-coverage');
  const metricPrecision = document.getElementById('metric-precision');
  const barCoverage = document.getElementById('bar-coverage');
  const barPrecision = document.getElementById('bar-precision');
  const resultsFeedback = document.getElementById('results-feedback');
  const btnNextLevel = document.getElementById('btn-next-level');
  const btnRetry = document.getElementById('btn-retry');
  const btnViewKolam = document.getElementById('btn-view-kolam');
  const btnResultsMenu = document.getElementById('btn-results-menu');

  // Level Select modal
  const levelsModal = document.getElementById('levels-modal');
  const levelsList = document.getElementById('levels-list');
  const btnCloseLevels = document.getElementById('btn-close-levels');
  const btnLevelsCloseBtn = document.getElementById('btn-levels-close-btn');

  // Final Completion modal
  const completionModal = document.getElementById('completion-modal');
  const completionTotalStars = document.getElementById('completion-total-stars');
  const completionTotalStarsMax = document.getElementById('completion-total-stars-max');
  const completionBreakdown = document.getElementById('completion-breakdown');
  const btnCompletionReplay = document.getElementById('btn-completion-replay');
  const btnCompletionLevels = document.getElementById('btn-completion-levels');
  const btnCompletionMenu = document.getElementById('btn-completion-menu');

  if (completionTotalStarsMax) {
    completionTotalStarsMax.textContent = '/ ' + MAX_TOTAL_STARS;
  }

  let currentLevelIndex = 0;
  let lastEvaluation = null;
  let accuracyAnimId = null;

  // ==================== PROGRESS & UNLOCKS ====================
  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed.unlockedCount === 'number' &&
          parsed.best &&
          typeof parsed.best === 'object' &&
          !Array.isArray(parsed.best)
        ) {
          let unlockedCount = Math.max(1, Math.min(LEVELS.length, parsed.unlockedCount));
          // Preserve & migrate progress cleanly when upgrading from 3 levels to 6 levels:
          // if the highest unlocked level already has a passing score (>= 60%), unlock the next.
          while (
            unlockedCount < LEVELS.length &&
            parsed.best[LEVELS[unlockedCount - 1].id] &&
            parsed.best[LEVELS[unlockedCount - 1].id].accuracy >= 60
          ) {
            unlockedCount++;
          }
          return {
            unlockedCount: unlockedCount,
            best: parsed.best
          };
        }
      }
    } catch (err) {
      // localStorage may be unavailable in restricted contexts
    }
    return { unlockedCount: 1, best: {} };
  }

  let progress = loadProgress();

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (err) {
      // Ignore storage write errors gracefully
    }
  }

  function getTotalStars() {
    let sum = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      const rec = progress.best[LEVELS[i].id];
      if (rec && rec.stars) sum += rec.stars;
    }
    return sum;
  }

  function updateMenuProgress() {
    const totalStars = getTotalStars();
    menuProgressNote.textContent =
      LEVELS.length + ' Levels · ' + totalStars + ' / ' + MAX_TOTAL_STARS + ' Stars';

    if (progress.unlockedCount > 1 && totalStars < MAX_TOTAL_STARS) {
      btnStartLabel.textContent = 'Continue (Level ' + progress.unlockedCount + ')';
    } else if (totalStars > 0 && progress.unlockedCount === LEVELS.length && progress.best[LEVELS[LEVELS.length - 1].id]) {
      btnStartLabel.textContent = 'Play Again';
    } else {
      btnStartLabel.textContent = 'Start Game';
    }
  }

  function buildStarsMarkup(earned) {
    let html = '';
    for (let i = 0; i < 3; i++) {
      html += i < earned ? '★' : '<span class="dim">★</span>';
    }
    return html;
  }

  function renderLevelSelect() {
    levelsList.innerHTML = '';
    LEVELS.forEach(function (lvl, idx) {
      const unlocked = idx < progress.unlockedCount;
      const rec = progress.best[lvl.id];
      const stars = rec ? rec.stars : 0;
      const bestAcc = rec ? rec.accuracy : null;
      const diffKey = String(lvl.difficulty || '').toUpperCase();
      const diffClassMap = {
        BEGINNER: 'diff-beginner',
        EASY: 'diff-easy',
        MEDIUM: 'diff-medium',
        HARD: 'diff-hard',
        EXPERT: 'diff-expert',
        EXTREME: 'diff-extreme'
      };
      const diffClass = diffClassMap[diffKey] || 'diff-easy';

      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'level-row';
      if (gameScreen.classList.contains('active') && idx === currentLevelIndex) {
        row.classList.add('current');
      }
      row.disabled = !unlocked;

      const metaHtml = unlocked
        ? '<span class="level-row-stars" aria-label="' + stars + ' of 3 stars">' +
            buildStarsMarkup(stars) +
          '</span>' +
          '<span class="level-row-best">' +
            (bestAcc !== null ? 'Best: ' + bestAcc + '%' : 'Ready to trace') +
          '</span>'
        : '<span class="level-lock-badge">Locked</span>' +
          '<span class="level-row-best">Pass Level ' + idx + ' (60%+)</span>';

      row.innerHTML =
        '<div class="level-row-info">' +
          '<div class="level-row-top">' +
            '<span class="level-row-num">Level ' + lvl.id + '</span>' +
            '<span class="difficulty-pill ' + diffClass + '">' + lvl.difficulty + '</span>' +
          '</div>' +
          '<div class="level-row-name">' + lvl.name + '</div>' +
          '<div class="level-row-sub">' + lvl.subtitle + '</div>' +
        '</div>' +
        '<div class="level-row-meta">' + metaHtml + '</div>';

      if (unlocked) {
        row.addEventListener('click', function () {
          closeLevelsModal();
          startLevel(idx);
        });
      }
      levelsList.appendChild(row);
    });
  }

  function renderJourneyDots() {
    if (!journeyDots) return;
    journeyDots.innerHTML = '';
    LEVELS.forEach(function (lvl, idx) {
      const dot = document.createElement('span');
      dot.className = 'journey-dot';
      const rec = progress.best[lvl.id];
      if (rec && rec.stars === 3) {
        dot.classList.add('mastered');
      } else if (rec && rec.stars >= 1) {
        dot.classList.add('passed');
      }
      if (idx === currentLevelIndex) {
        dot.classList.add('active');
      }
      journeyDots.appendChild(dot);
    });
  }

  function recordLevelResult(level, evaluation) {
    const prev = progress.best[level.id];
    const improved =
      !prev ||
      evaluation.accuracy > prev.accuracy ||
      evaluation.stars > prev.stars;

    if (improved) {
      progress.best[level.id] = {
        stars: Math.max(prev ? prev.stars : 0, evaluation.stars),
        accuracy: Math.max(prev ? prev.accuracy : 0, evaluation.accuracy)
      };
    }

    if (evaluation.passed && currentLevelIndex + 1 < LEVELS.length) {
      progress.unlockedCount = Math.max(progress.unlockedCount, currentLevelIndex + 2);
    }

    saveProgress();
    updateMenuProgress();
    renderJourneyDots();
  }

  // ==================== START AMBIENT BACKGROUND ====================
  App.Effects.createAmbientBackground(bgCanvas);
  updateMenuProgress();

  function setStatus(message, tone) {
    statusPill.textContent = message;
    statusPill.className = 'status-pill';
    if (tone && tone !== 'default') {
      statusPill.classList.add(tone);
    }
  }

  function showScreen(target) {
    menuScreen.classList.toggle('active', target === 'menu');
    gameScreen.classList.toggle('active', target === 'game');
    if (target === 'game') {
      window.requestAnimationFrame(function () {
        game.resize();
      });
    } else {
      updateMenuProgress();
    }
  }

  function openInstructions() {
    instructionsModal.hidden = false;
    btnCloseInstructions.focus();
  }

  function closeInstructions() {
    instructionsModal.hidden = true;
  }

  function openLevelsModal() {
    closeResults();
    closeCompletionModal();
    renderLevelSelect();
    levelsModal.hidden = false;
    btnCloseLevels.focus();
  }

  function closeLevelsModal() {
    levelsModal.hidden = true;
  }

  function closeResults() {
    resultsModal.hidden = true;
    if (accuracyAnimId !== null) {
      window.cancelAnimationFrame(accuracyAnimId);
      accuracyAnimId = null;
    }
  }

  function openCompletionModal() {
    closeResults();
    const total = getTotalStars();
    completionTotalStars.textContent = String(total);
    if (completionTotalStarsMax) {
      completionTotalStarsMax.textContent = '/ ' + MAX_TOTAL_STARS;
    }

    completionBreakdown.innerHTML = '';
    LEVELS.forEach(function (lvl) {
      const rec = progress.best[lvl.id] || { stars: 0, accuracy: 0 };
      const row = document.createElement('div');
      row.className = 'completion-row';
      row.innerHTML =
        '<div class="completion-row-name">' +
          'L' + lvl.id + ' · ' + lvl.name +
          '<small>' + lvl.difficulty + '</small>' +
        '</div>' +
        '<div class="completion-row-score">' +
          '<span class="completion-row-stars">' + buildStarsMarkup(rec.stars) + '</span>' +
          '<span class="completion-row-pct">' + rec.accuracy + '%</span>' +
        '</div>';
      completionBreakdown.appendChild(row);
    });

    completionModal.hidden = false;
    game.triggerCelebration();
    btnCompletionReplay.focus();
  }

  function closeCompletionModal() {
    completionModal.hidden = true;
  }

  function animateAccuracyNumber(target) {
    if (accuracyAnimId !== null) window.cancelAnimationFrame(accuracyAnimId);
    const start = performance.now();
    const duration = 680;

    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      resultsAccuracy.textContent = Math.round(eased * target) + '%';
      if (t < 1) {
        accuracyAnimId = window.requestAnimationFrame(step);
      } else {
        accuracyAnimId = null;
      }
    }
    accuracyAnimId = window.requestAnimationFrame(step);
  }

  function showResultsModal(evaluation, level) {
    lastEvaluation = evaluation;
    const isLastLevel = currentLevelIndex === LEVELS.length - 1;

    if (evaluation.stars === 3) {
      resultsEyebrow.textContent = 'MASTERFUL KOLAM · LEVEL PASSED';
      resultsTitle.textContent = 'Radiant Perfection!';
      resultsFeedback.textContent = isLastLevel
        ? 'Incredible mastery of the grand Thai Thirunaal kolam! Iniya Pongal!'
        : 'Your rice-flour stroke flowed gracefully around every pulli dot. Next level unlocked!';
    } else if (evaluation.stars === 2) {
      resultsEyebrow.textContent = 'LOVELY KOLAM · LEVEL PASSED';
      resultsTitle.textContent = 'Beautiful Work!';
      resultsFeedback.textContent = isLastLevel
        ? 'A grand festive finish! View your total stars or replay for all 3 stars.'
        : 'Great balance and flow! Move on to the next level or replay for 3 stars.';
    } else if (evaluation.stars === 1) {
      resultsEyebrow.textContent = 'LEVEL PASSED';
      resultsTitle.textContent = 'Well Traced!';
      resultsFeedback.textContent = evaluation.overdrawn
        ? 'You passed! Try completing the pattern in one clean pass without backtracking for more stars.'
        : (isLastLevel
            ? 'You completed all six Pongal kolams! View your celebration summary.'
            : 'Next level unlocked! Rose highlights show where to hug the guide closer next time.');
    } else {
      resultsEyebrow.textContent = 'ALMOST THERE · RETRY';
      resultsTitle.textContent = 'Give It Another Go';
      resultsFeedback.textContent = evaluation.overdrawn
        ? 'Extra scribbling lowered your score. Trace smoothly once around all ' + level.dots.length + ' dots.'
        : (evaluation.underdrawn
            ? 'You stopped early! Keep tracing through the full continuous loop until you return to the start.'
            : 'Aim for at least 60% to unlock the next level. Watch the Hint spark and follow the dotted guide.');
    }

    // Update stars with staggered animation
    resultsStars.forEach(function (starEl, idx) {
      starEl.classList.remove('earned');
      if (idx < evaluation.stars) {
        window.setTimeout(function () {
          starEl.classList.add('earned');
        }, 140 + idx * 140);
      }
    });

    // Update metric bars
    barCoverage.style.width = '0%';
    barPrecision.style.width = '0%';
    metricCoverage.textContent = evaluation.coverage + '%';
    metricPrecision.textContent = evaluation.precision + '%';
    resultsAccuracy.textContent = '0%';

    // Configure Next Level / View Celebration button
    if (evaluation.passed) {
      btnNextLevel.classList.remove('hidden');
      btnNextLevel.textContent = isLastLevel ? 'View Celebration' : 'Next Level';
      btnRetry.className = 'btn btn-secondary';
      btnRetry.textContent = 'Play Again';
    } else {
      btnNextLevel.classList.add('hidden');
      btnRetry.className = 'btn btn-primary';
      btnRetry.textContent = 'Try Again';
    }

    btnShowResults.classList.remove('hidden');

    resultsModal.hidden = false;
    animateAccuracyNumber(evaluation.accuracy);

    window.requestAnimationFrame(function () {
      window.setTimeout(function () {
        barCoverage.style.width = evaluation.coverage + '%';
        barPrecision.style.width = evaluation.precision + '%';
      }, 60);
    });
  }

  function startLevel(index) {
    currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[currentLevelIndex];
    levelBadge.textContent = 'Level ' + lvl.id + ' · ' + lvl.difficulty;
    levelTitle.textContent = lvl.name;
    levelSubtitle.textContent = lvl.subtitle;
    renderJourneyDots();
    btnShowResults.classList.add('hidden');
    closeResults();
    closeInstructions();
    closeLevelsModal();
    closeCompletionModal();
    showScreen('game');
    game.loadLevel(lvl);
  }

  const game = App.createGameController({
    canvas: kolamCanvas,
    onStatus: setStatus,
    onResult: function (evaluation, level) {
      recordLevelResult(level, evaluation);
      showResultsModal(evaluation, level);
    },
    onReset: function () {
      btnShowResults.classList.add('hidden');
      lastEvaluation = null;
    }
  });

  // ==================== BUTTON HANDLERS ====================
  btnStart.addEventListener('click', function () {
    const startIdx = Math.min(progress.unlockedCount - 1, LEVELS.length - 1);
    const allCompleted =
      progress.unlockedCount === LEVELS.length &&
      Boolean(progress.best[LEVELS[LEVELS.length - 1].id]);
    startLevel(allCompleted ? 0 : startIdx);
  });

  btnOpenLevels.addEventListener('click', openLevelsModal);
  btnInstructions.addEventListener('click', openInstructions);

  btnBackMenu.addEventListener('click', function () {
    closeResults();
    closeLevelsModal();
    closeCompletionModal();
    showScreen('menu');
  });

  btnGameLevels.addEventListener('click', openLevelsModal);
  btnGameHelp.addEventListener('click', openInstructions);

  btnHint.addEventListener('click', function () {
    closeResults();
    game.triggerHint();
  });

  btnReset.addEventListener('click', function () {
    closeResults();
    game.resetStroke();
  });

  btnShowResults.addEventListener('click', function () {
    if (lastEvaluation) {
      showResultsModal(lastEvaluation, LEVELS[currentLevelIndex]);
    }
  });

  // Instructions modal
  btnCloseInstructions.addEventListener('click', closeInstructions);
  btnInstructionsBack.addEventListener('click', closeInstructions);
  btnInstructionsPlay.addEventListener('click', function () {
    if (!gameScreen.classList.contains('active')) {
      startLevel(0);
    } else {
      closeInstructions();
    }
  });
  instructionsModal.addEventListener('click', function (e) {
    if (e.target === instructionsModal) closeInstructions();
  });

  // Level select modal
  btnCloseLevels.addEventListener('click', closeLevelsModal);
  btnLevelsCloseBtn.addEventListener('click', closeLevelsModal);
  levelsModal.addEventListener('click', function (e) {
    if (e.target === levelsModal) closeLevelsModal();
  });

  // Results modal
  btnNextLevel.addEventListener('click', function () {
    if (currentLevelIndex + 1 < LEVELS.length) {
      startLevel(currentLevelIndex + 1);
    } else {
      openCompletionModal();
    }
  });

  btnRetry.addEventListener('click', function () {
    closeResults();
    game.resetStroke();
  });

  btnViewKolam.addEventListener('click', function () {
    closeResults();
    setStatus(
      'Admire your kolam — draw anytime or click Results',
      lastEvaluation && lastEvaluation.passed ? 'success' : 'default'
    );
  });

  btnResultsMenu.addEventListener('click', function () {
    closeResults();
    showScreen('menu');
  });

  resultsModal.addEventListener('click', function (e) {
    if (e.target === resultsModal) closeResults();
  });

  // Final Completion modal
  btnCompletionReplay.addEventListener('click', function () {
    closeCompletionModal();
    startLevel(0);
  });

  btnCompletionLevels.addEventListener('click', function () {
    closeCompletionModal();
    openLevelsModal();
  });

  btnCompletionMenu.addEventListener('click', function () {
    closeCompletionModal();
    showScreen('menu');
  });

  completionModal.addEventListener('click', function (e) {
    if (e.target === completionModal) closeCompletionModal();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!instructionsModal.hidden) closeInstructions();
      if (!levelsModal.hidden) closeLevelsModal();
      if (!resultsModal.hidden) closeResults();
      if (!completionModal.hidden) closeCompletionModal();
      return;
    }

    if (!gameScreen.classList.contains('active')) return;
    if (
      !instructionsModal.hidden ||
      !levelsModal.hidden ||
      !resultsModal.hidden ||
      !completionModal.hidden
    ) {
      return;
    }

    const k = e.key.toLowerCase();
    if (k === 'r') {
      game.resetStroke();
    } else if (k === 'h') {
      game.triggerHint();
    }
  });
})();
