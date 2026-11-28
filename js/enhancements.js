
(() => {
  const playground   = document.querySelector('.playground');
  const select        = document.querySelector('.select-cells-number');
  const modal          = document.querySelector('.modal');
  const timerEl        = document.querySelector('.features .timer');
  const wrongEl        = document.querySelector('.wrong');
  const appShell       = document.querySelector('.app-shell');
  const layout         = document.querySelector('.layout');

  const finalScoreEl  = document.getElementById('finalScore');
  const bestScoreEl   = document.getElementById('bestScoreDisplay');
  const bestTimeEl    = document.getElementById('bestTimeDisplay');
  const nextDifficultyBtn = document.getElementById('nextDifficultyBtn');
  const shareScoreBtn     = document.getElementById('shareScoreBtn');

  if (!playground || !select || !modal) return; 

  
  const HISTORY_KEY = 'mm_history';
  const STARTED_KEY = 'mm_games_started';
  const COMBO_KEY = 'mm_highest_combo';

  const POINTS_PER_MATCH = 100;

  let score = 0;
  let combo = 0;
  let moves = 0;
  let pendingPair = null;      
  let hasCollapsedThisRound = false;

  function renderHud() { /* no on-screen HUD anymore — kept as a no-op call site */ }

  function resetRound() {
    score = 0;
    combo = 0;
    moves = 0;
    pendingPair = null;
    hasCollapsedThisRound = false;
    renderHud();
    expandPanels();
    incrementGamesStarted();
  }

  function bestKey(kind) {
    return `mm_best_${kind}_${select.value}`;
  }
  function getBest(kind) {
    const raw = localStorage.getItem(bestKey(kind));
    return raw === null ? null : Number(raw);
  }
  function setBestIfBetter(kind, value, higherIsBetter) {
    const current = getBest(kind);
    if (current === null || (higherIsBetter ? value > current : value < current)) {
      localStorage.setItem(bestKey(kind), String(value));
      return value;
    }
    return current;
  }
  function timeElapsedSeconds() {
    if (!timerEl || timerEl.children.length < 2) return 0;
    const mins = Number(timerEl.children[0].textContent) || 0;
    const secs = Number(timerEl.children[1].textContent) || 0;
    return mins * 60 + secs;
  }
  function formatTime(totalSeconds) {
    if (totalSeconds === null || totalSeconds === undefined || Number.isNaN(totalSeconds)) return '--:--';
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  playground.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    if (card.classList.contains('change') || card.classList.contains('stop')) return;

    if (!hasCollapsedThisRound) {
      collapsePanels();
      hasCollapsedThisRound = true;
    }

    if (!pendingPair) {
      pendingPair = [card];
    } else if (pendingPair.length === 1) {
      pendingPair.push(card);
      const [cardA, cardB] = pendingPair;
      moves++;
      renderHud();

      setTimeout(() => {
        const matched = cardA.classList.contains('stop') && cardB.classList.contains('stop');
        if (matched) {
          combo++;
          score += POINTS_PER_MATCH * combo;
          if (combo > getHighestCombo()) setHighestCombo(combo);
        } else {
          combo = 0;
        }
        renderHud();
      }, 1100); // slightly after the game's own 1000ms resolution

      pendingPair = null;
    }
  }, true);

  select.addEventListener('change', resetRound);

  const modalObserver = new MutationObserver(() => {
    const isVisible = modal.style.visibility === 'visible';
    if (isVisible) onWin();
  });
  modalObserver.observe(modal, { attributes: true, attributeFilter: ['style'] });

  function onWin() {
    const elapsed = timeElapsedSeconds();
    const wrongAttempts = wrongEl ? Number(wrongEl.textContent) || 0 : 0;
    const gridSize = Number(select.value);

    finalScoreEl.textContent = String(score);
    const bestScore = setBestIfBetter('score', score, true);
    const bestTime = setBestIfBetter('time', elapsed, false);
    bestScoreEl.textContent = String(bestScore);
    bestTimeEl.textContent = formatTime(bestTime);

    modal.classList.add('is-win');

    recordCompletedGame({
      timestamp: Date.now(),
      gridSize,
      moves,
      wrongAttempts,
      time: elapsed,
      score,
      combo,
    });
  }

  /* ---------------- Next Difficulty ---------------- */
  if (nextDifficultyBtn) {
    nextDifficultyBtn.addEventListener('click', () => {
      const values = Array.from(select.options).map((o) => o.value);
      const idx = values.indexOf(select.value);
      const next = values[(idx + 1) % values.length];
      select.value = next;
      select.dispatchEvent(new Event('change'));
      modal.style.cssText = 'visibility: hidden; opacity: 0;';
      modal.classList.remove('is-win');
    });
  }

  if (shareScoreBtn) {
    shareScoreBtn.addEventListener('click', async () => {
      const text = `I scored ${score} points in Memory Match (grid: ${select.options[select.selectedIndex].text})!`;
      try {
        if (navigator.share) {
          await navigator.share({ text });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(text);
          shareScoreBtn.textContent = 'Copied!';
          setTimeout(() => { shareScoreBtn.textContent = 'Share Score'; }, 1800);
        }
      } catch (err) {
        
      }
    });
  }

  function collapsePanels() {
    if (layout) layout.classList.add('panels-collapsed');
    if (appShell) appShell.classList.add('panels-collapsed');
  }
  function expandPanels() {
    if (layout) layout.classList.remove('panels-collapsed');
    if (appShell) appShell.classList.remove('panels-collapsed');
  }
  document.querySelectorAll('.panel-collapse-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const isCollapsed = layout.classList.contains('panels-collapsed');
      if (isCollapsed) expandPanels(); else collapsePanels();
    });
  });

  const fullscreenBtn = document.getElementById('fullscreenBtn');
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen();
      }
    });
  }

  

  const difficultyPreset = document.getElementById('difficultyPreset');
  if (difficultyPreset) {
    difficultyPreset.addEventListener('change', () => {
      select.value = difficultyPreset.value;
      select.dispatchEvent(new Event('change'));
    });
    // keep the preset in sync if Grid Size is changed directly
    select.addEventListener('change', () => {
      const match = Array.from(difficultyPreset.options).find((o) => o.value === select.value);
      if (match) difficultyPreset.value = select.value;
    });
  }

  const cardBackSelect = document.getElementById('cardBackSelect');
  function applyCardBack(value) {
    document.body.classList.remove('cardback-gradient', 'cardback-solid', 'cardback-dots', 'cardback-stripes');
    document.body.classList.add('cardback-' + value);
    localStorage.setItem('mm_cardback', value);
  }
  if (cardBackSelect) {
    const saved = localStorage.getItem('mm_cardback');
    if (saved) { cardBackSelect.value = saved; }
    applyCardBack(cardBackSelect.value);
    cardBackSelect.addEventListener('change', () => applyCardBack(cardBackSelect.value));
  }

  /* ---------------- Card Size ---------------- */
  const cardSizeSlider = document.getElementById('cardSizeSlider');
  const cardSizeLabel = document.getElementById('cardSizeLabel');
  const CARD_SIZE_SCALES = [0.75, 1, 1.25];
  const CARD_SIZE_NAMES = { en: ['Small', 'Medium', 'Large'], so: ['Yar', 'Dhexdhexaad', 'Weyn'], ar: ['صغير', 'متوسط', 'كبير'] };
  function applyCardSize(step) {
    document.documentElement.style.setProperty('--board-scale', String(CARD_SIZE_SCALES[step]));
    const lang = getLanguage();
    if (cardSizeLabel) cardSizeLabel.textContent = (CARD_SIZE_NAMES[lang] || CARD_SIZE_NAMES.en)[step];
    localStorage.setItem('mm_cardsize', String(step));
  }
  if (cardSizeSlider) {
    const saved = localStorage.getItem('mm_cardsize');
    if (saved !== null) cardSizeSlider.value = saved;
    applyCardSize(Number(cardSizeSlider.value));
    cardSizeSlider.addEventListener('input', () => applyCardSize(Number(cardSizeSlider.value)));
  }

  /* ---------------- Card Shape ---------------- */
  const cardShapeSelect = document.getElementById('cardShapeSelect');
  function applyCardShape(value) {
    document.body.classList.remove('cardshape-rounded', 'cardshape-square', 'cardshape-pill');
    document.body.classList.add('cardshape-' + value);
    localStorage.setItem('mm_cardshape', value);
  }
  if (cardShapeSelect) {
    const savedShape = localStorage.getItem('mm_cardshape');
    if (savedShape) cardShapeSelect.value = savedShape;
    applyCardShape(cardShapeSelect.value);
    cardShapeSelect.addEventListener('change', () => applyCardShape(cardShapeSelect.value));
  }

  /* ---------------- Animation Speed + master Animation toggle ---------------- */
  const animSpeedSelect = document.getElementById('animSpeedSelect');
  const animationToggle = document.getElementById('animationToggle');
  function applyAnimationSpeed() {
    if (animationToggle && !animationToggle.checked) {
      document.documentElement.style.setProperty('--time', '0.001s');
      return;
    }
    const speed = animSpeedSelect ? animSpeedSelect.value : '0.5';
    document.documentElement.style.setProperty('--time', speed + 's');
  }
  if (animSpeedSelect) {
    const saved = localStorage.getItem('mm_animspeed');
    if (saved) animSpeedSelect.value = saved;
    animSpeedSelect.addEventListener('change', () => {
      localStorage.setItem('mm_animspeed', animSpeedSelect.value);
      applyAnimationSpeed();
    });
  }
  if (animationToggle) {
    animationToggle.addEventListener('change', applyAnimationSpeed);
  }
  applyAnimationSpeed();

  /* ---------------- Accessibility Mode ---------------- */
  const accessibilityToggle = document.getElementById('accessibilityToggle');
  function applyAccessibility(on) {
    document.body.classList.toggle('a11y-mode', on);
    document.documentElement.classList.toggle('a11y-html', on);
    localStorage.setItem('mm_a11y', on ? '1' : '0');
  }
  if (accessibilityToggle) {
    accessibilityToggle.checked = localStorage.getItem('mm_a11y') === '1';
    applyAccessibility(accessibilityToggle.checked);
    accessibilityToggle.addEventListener('change', () => applyAccessibility(accessibilityToggle.checked));
  }

  
  function makeCardsFocusable() {
    playground.querySelectorAll('.card').forEach((card) => {
      if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');
    });
  }
  makeCardsFocusable();
  new MutationObserver(makeCardsFocusable).observe(playground, { childList: true });

  playground.addEventListener('keydown', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const cards = Array.from(playground.querySelectorAll('.card'));
    const idx = cards.indexOf(card);
    const cols = Math.round(Math.sqrt(cards.length)) || 1;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      card.click();
    } else if (e.key === 'ArrowRight' && cards[idx + 1]) {
      cards[idx + 1].focus();
    } else if (e.key === 'ArrowLeft' && cards[idx - 1]) {
      cards[idx - 1].focus();
    } else if (e.key === 'ArrowDown' && cards[idx + cols]) {
      cards[idx + cols].focus();
    } else if (e.key === 'ArrowUp' && cards[idx - cols]) {
      cards[idx - cols].focus();
    }
  });

  /* ---------------- Language / i18n ---------------- */
  const I18N = {
    en: {
      appName: 'Memory Match', newGame: 'New Game', restart: 'Restart', settings: 'Settings',
      stats: 'Stats', howToPlay: 'How to Play', goPro: 'Go Pro',
      settingsTitle: 'Settings', gridSize: 'Grid Size', difficulty: 'Difficulty Preset',
      cardTheme: 'Card Theme', cardBack: 'Card Back Design', cardSize: 'Card Size', cardShape: 'Card Shape',
      animSpeed: 'Animation Speed', timeLimit: 'Time Limit', moveLimit: 'Move Limit',
      showMoves: 'Show Moves', showTimer: 'Show Timer', animation: 'Animation',
      soundEffects: 'Sound Effects', bgMusic: 'Background Music', language: 'Language',
      accessibility: 'Accessibility Mode', darkMode: 'Dark Mode', resetSettings: 'Reset Settings',
      gameplay: 'Gameplay', allowHints: 'Allow Hints', hintPenalty: 'Hint Penalty',
      shuffleCards: 'Shuffle Cards', preventImmediate: 'Prevent Immediate Match', autoSave: 'Auto Save Progress',
      visuals: 'Visuals', cardStyle: 'Card Style', boardStyle: 'Board Style', background: 'Background',
      highlightMatches: 'Highlight Matches', confettiOnWin: 'Confetti on Win',
      about: 'About', version: 'Version', mode: 'Mode', restoreDefaults: 'Restore Defaults',
      statsTitle: 'Statistics', winRate: 'Win Rate', bestTimeStat: 'Best Time', avgMoves: 'Average Moves',
      fastestMatch: 'Fastest Match', totalGames: 'Total Games', accuracy: 'Accuracy',
      highestCombo: 'Highest Combo', gamesByDifficulty: 'Games by Difficulty',
      localLeaderboard: 'Local Leaderboard', globalLeaderboard: 'Global Leaderboard',
      demoLabel: '(demo data — no backend connected)', noGamesYet: 'No games completed yet — finish a round to appear here.',
      noGamesPlayedYet: 'No games played yet — complete a round to see your stats here.',
      clearStats: 'Clear My Stats',
      howToPlayTitle: 'How to Play',
      howto1: 'Pick a grid size above the board — bigger grids mean more pairs.',
      howto2: 'Click any card to flip it face up.',
      howto3: 'Click a second card. If the two match, they stay flipped.',
      howto4: "If they don't match, both flip back after a moment.",
      howto5: 'Keep going until every pair is matched.',
      howto6: 'When the board is complete, a summary shows your time and wrong attempts.',
    },
    so: {
      appName: 'Memory Match', newGame: 'Ciyaar Cusub', restart: 'Dib u bilow', settings: 'Dejinta',
      stats: 'Tirakoob', howToPlay: 'Sida loo ciyaaro', goPro: 'Hel Pro',
      settingsTitle: 'Dejinta', gridSize: 'Cabbirka Grid-ka', difficulty: 'Heerka Adkaanta',
      cardTheme: 'Naqshadda Kaararka', cardBack: 'Naqshadda Dhabarka Kaarka', cardSize: 'Cabbirka Kaarka', cardShape: 'Qaabka Kaarka',
      animSpeed: 'Xawaaraha Dhaqdhaqaaqa', timeLimit: 'Xadka Waqtiga', moveLimit: 'Xadka Dhaqdhaqaaqa',
      showMoves: 'Muuji Dhaqdhaqaaqyada', showTimer: 'Muuji Saacadda', animation: 'Dhaqdhaqaaq',
      soundEffects: 'Dhawaaqyada', bgMusic: 'Muusigga Asalka', language: 'Luqadda',
      accessibility: 'Habka Gaarsiinta', darkMode: 'Habka Madow', resetSettings: 'Dib u dejinta',
      gameplay: 'Ciyaarta', allowHints: 'Ogolow Talooyinka', hintPenalty: 'Ganaaxa Talada',
      shuffleCards: 'Qas Kaararka', preventImmediate: 'Ka hortag Isku-mid Degdeg ah', autoSave: 'Kaydinta Otomaatig',
      visuals: 'Muuqaalka', cardStyle: 'Qaabka Kaarka', boardStyle: 'Qaabka Board-ka', background: 'Asalka',
      highlightMatches: 'Iftiimi Isku-midyada', confettiOnWin: 'Confetti markii la Guulaysto',
      about: 'Ku saabsan', version: 'Nooca', mode: 'Habka', restoreDefaults: 'Dib u celi Asalka',
      statsTitle: 'Tirakoobyada', winRate: 'Heerka Guusha', bestTimeStat: 'Waqtiga ugu Fiican', avgMoves: 'Celceliska Dhaqdhaqaaqa',
      fastestMatch: 'Isku-midka ugu Dheereeya', totalGames: 'Wadarta Ciyaaraha', accuracy: 'Saxsanaanta',
      highestCombo: 'Combo ugu Sarreeya', gamesByDifficulty: 'Ciyaaraha Heerka kasta',
      localLeaderboard: 'Liiska Guusha Gudaha', globalLeaderboard: 'Liiska Guusha Caalamiga',
      demoLabel: '(xog tijaabo ah — server lagama xidhin)', noGamesYet: 'Weli ciyaar lama dhamaystirin — dhammaystir hal round si aad halkan uga soo muuqato.',
      noGamesPlayedYet: 'Weli ciyaar lama dhammaystirin — dhammaystir hal round si aad u aragto tirakoobyadaada.',
      clearStats: 'Nadiifi Tirakoobyadayda',
      howToPlayTitle: 'Sida loo Ciyaaro',
      howto1: 'Dooro cabbirka grid-ka board-ka kore — grid weyn waxay macnaheedu yahay lammaane badan.',
      howto2: 'Riix kaar kasta si aad u rogto.',
      howto3: 'Riix kaar labaad. Haddii labaduba is le\'egyihiin, way sii rogan doonaan.',
      howto4: "Haddii aysan is le'egeyn, labaduba dib ayay ugu rogmi doonaan wax yar ka dib.",
      howto5: 'Sii wad ilaa dhammaan lammaanaha la helo.',
      howto6: 'Marka board-ku dhammaado, waxaa la muujin doonaa waqtigaaga iyo isku-daygii qaldanaa.',
    },
    ar: {
      appName: 'ميموري ماتش', newGame: 'لعبة جديدة', restart: 'إعادة التشغيل', settings: 'الإعدادات',
      stats: 'الإحصائيات', howToPlay: 'كيفية اللعب', goPro: 'الترقية',
      settingsTitle: 'الإعدادات', gridSize: 'حجم الشبكة', difficulty: 'مستوى الصعوبة',
      cardTheme: 'سمة البطاقات', cardBack: 'تصميم ظهر البطاقة', cardSize: 'حجم البطاقة', cardShape: 'شكل البطاقة',
      animSpeed: 'سرعة الحركة', timeLimit: 'الوقت المحدد', moveLimit: 'حد الحركات',
      showMoves: 'إظهار الحركات', showTimer: 'إظهار المؤقت', animation: 'الحركة',
      soundEffects: 'المؤثرات الصوتية', bgMusic: 'موسيقى الخلفية', language: 'اللغة',
      accessibility: 'وضع إمكانية الوصول', darkMode: 'الوضع الداكن', resetSettings: 'إعادة ضبط الإعدادات',
      gameplay: 'أسلوب اللعب', allowHints: 'السماح بالتلميحات', hintPenalty: 'عقوبة التلميح',
      shuffleCards: 'خلط البطاقات', preventImmediate: 'منع التطابق الفوري', autoSave: 'الحفظ التلقائي',
      visuals: 'المرئيات', cardStyle: 'نمط البطاقة', boardStyle: 'نمط اللوحة', background: 'الخلفية',
      highlightMatches: 'إبراز التطابقات', confettiOnWin: 'قصاصات عند الفوز',
      about: 'حول', version: 'الإصدار', mode: 'الوضع', restoreDefaults: 'استعادة الافتراضي',
      statsTitle: 'الإحصائيات', winRate: 'نسبة الفوز', bestTimeStat: 'أفضل وقت', avgMoves: 'متوسط الحركات',
      fastestMatch: 'أسرع تطابق', totalGames: 'إجمالي الألعاب', accuracy: 'الدقة',
      highestCombo: 'أعلى تتابع', gamesByDifficulty: 'الألعاب حسب الصعوبة',
      localLeaderboard: 'لوحة المتصدرين المحلية', globalLeaderboard: 'لوحة المتصدرين العالمية',
      demoLabel: '(بيانات تجريبية — لا يوجد خادم متصل)', noGamesYet: 'لم تكتمل أي لعبة بعد — أنهِ جولة لتظهر هنا.',
      noGamesPlayedYet: 'لم يتم لعب أي مباراة بعد — أكمل جولة لرؤية إحصائياتك هنا.',
      clearStats: 'مسح إحصائياتي',
      howToPlayTitle: 'كيفية اللعب',
      howto1: 'اختر حجم الشبكة أعلى اللوحة — الشبكات الأكبر تعني أزواجًا أكثر.',
      howto2: 'انقر على أي بطاقة لقلبها.',
      howto3: 'انقر على بطاقة ثانية. إذا تطابقتا، تبقيان مقلوبتين.',
      howto4: 'إذا لم تتطابقا، تعودان خلال لحظة.',
      howto5: 'استمر حتى يتم العثور على كل زوج.',
      howto6: 'عند اكتمال اللوحة، يظهر ملخص بوقتك ومحاولاتك الخاطئة.',
    },
  };

  const languageSelect = document.getElementById('languageSelect');
  function getLanguage() {
    return localStorage.getItem('mm_lang') || 'en';
  }
  function applyLanguage(lang) {
    const dict = I18N[lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('mm_lang', lang);
    if (cardSizeSlider) applyCardSize(Number(cardSizeSlider.value)); // refresh Small/Medium/Large text
    renderStatsDashboard(); // refresh any already-rendered dynamic labels
  }
  if (languageSelect) {
    const saved = getLanguage();
    languageSelect.value = saved;
    applyLanguage(saved);
    languageSelect.addEventListener('change', () => applyLanguage(languageSelect.value));
  }

  /* =========================================================
     STATISTICS: history, aggregates, leaderboards, dashboard
     ========================================================= */

  function getHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch (e) { /* storage full */ }
  }
  function recordCompletedGame(entry) {
    const list = getHistory();
    list.push(entry);
    if (list.length > 200) list.shift(); // cap growth
    saveHistory(list);
    renderStatsDashboard();
  }
  function incrementGamesStarted() {
    const n = Number(localStorage.getItem(STARTED_KEY)) || 0;
    localStorage.setItem(STARTED_KEY, String(n + 1));
  }
  function getGamesStarted() {
    return Number(localStorage.getItem(STARTED_KEY)) || 0;
  }
  function getHighestCombo() {
    return Number(localStorage.getItem(COMBO_KEY)) || 0;
  }
  function setHighestCombo(n) {
    localStorage.setItem(COMBO_KEY, String(n));
  }

  function computeStats() {
    const history = getHistory();
    const gamesWon = history.length;
    const gamesStarted = Math.max(getGamesStarted(), gamesWon);
    const winRate = gamesStarted ? Math.round((gamesWon / gamesStarted) * 100) : 0;

    const bestTime = history.length ? Math.min(...history.map((h) => h.time)) : null;
    const avgMoves = history.length ? Math.round(history.reduce((s, h) => s + h.moves, 0) / history.length) : 0;

    const smallGridGames = history.filter((h) => h.gridSize === 16);
    const fastestMatch = smallGridGames.length ? Math.min(...smallGridGames.map((h) => h.time)) : null;

    const totalPairs = history.reduce((s, h) => s + h.gridSize / 2, 0);
    const totalWrong = history.reduce((s, h) => s + h.wrongAttempts, 0);
    const accuracy = (totalPairs + totalWrong) > 0 ? Math.round((totalPairs / (totalPairs + totalWrong)) * 100) : 0;

    const highestCombo = getHighestCombo();

    const byDifficulty = {};
    history.forEach((h) => { byDifficulty[h.gridSize] = (byDifficulty[h.gridSize] || 0) + 1; });

    return { gamesWon, gamesStarted, winRate, bestTime, avgMoves, fastestMatch, accuracy, highestCombo, byDifficulty, history };
  }

  
  function fetchGlobalLeaderboard() {
    return Promise.resolve([
      { name: 'Amina', score: 4200, gridSize: 64 },
      { name: 'Yusuf', score: 3600, gridSize: 64 },
      { name: 'Sara', score: 3100, gridSize: 36 },
      { name: 'Omar', score: 2800, gridSize: 36 },
      { name: 'Zahra', score: 2400, gridSize: 16 },
    ]);
  }

  function renderStatsDashboard() {
    const s = computeStats();
    const lang = getLanguage();
    const dict = I18N[lang] || I18N.en;

    const banner = document.getElementById('noStatsBanner');
    const statGrid = document.getElementById('statGrid');
    const chartSection = document.getElementById('difficultyChartSection');
    const hasData = s.gamesWon > 0;

    if (banner) banner.style.display = hasData ? 'none' : 'block';
    if (statGrid) statGrid.style.display = hasData ? '' : 'none';
    if (chartSection) chartSection.style.display = hasData ? '' : 'none';

    if (!hasData) {
      // Still clear out any stale numbers so nothing misleading lingers in the DOM.
      const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      set('statWinRate', '0%'); set('statBestTime', '--:--'); set('statAvgMoves', '0');
      set('statFastestMatch', '--:--'); set('statTotalGames', '0'); set('statAccuracy', '0%');
      set('statHighestCombo', 'x0');
    } else {
      const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
      set('statWinRate', s.winRate + '%');
      set('statBestTime', formatTime(s.bestTime));
      set('statAvgMoves', String(s.avgMoves));
      set('statFastestMatch', formatTime(s.fastestMatch));
      set('statTotalGames', String(s.gamesWon));
      set('statAccuracy', s.accuracy + '%');
      set('statHighestCombo', 'x' + s.highestCombo);

      const winBar = document.getElementById('statWinRateBar');
      if (winBar) winBar.style.width = s.winRate + '%';
      const accBar = document.getElementById('statAccuracyBar');
      if (accBar) accBar.style.width = s.accuracy + '%';

      const chart = document.getElementById('difficultyChart');
      if (chart) {
        const sizes = [16, 36, 64, 100];
        const max = Math.max(1, ...sizes.map((sz) => s.byDifficulty[sz] || 0));
        chart.innerHTML = sizes.map((sz) => {
          const count = s.byDifficulty[sz] || 0;
          const heightPct = Math.round((count / max) * 100);
          return `<div class="bar-col"><div class="bar-fill" style="height:${heightPct}%"></div><div class="bar-label">${sz}</div></div>`;
        }).join('');
      }
    }

    const localList = document.getElementById('localLeaderboardList');
    if (localList) {
      const top = s.history.slice().sort((a, b) => b.score - a.score).slice(0, 5);
      if (!top.length) {
        localList.innerHTML = `<li class="leaderboard-empty">${dict.noGamesYet}</li>`;
      } else {
        localList.innerHTML = top.map((h, i) => `
          <li><span><span class="lb-rank">#${i + 1}</span>${h.score} pts</span>
          <span class="lb-meta">${h.gridSize} cards · ${formatTime(h.time)} · ${h.moves} moves</span></li>
        `).join('');
      }
    }

    const globalList = document.getElementById('globalLeaderboardList');
    if (globalList) {
      fetchGlobalLeaderboard().then((entries) => {
        globalList.innerHTML = entries.map((e, i) => `
          <li><span><span class="lb-rank">#${i + 1}</span>${e.name}</span>
          <span class="lb-meta">${e.score} pts · ${e.gridSize} cards</span></li>
        `).join('');
      });
    }
  }

  window.addEventListener('hashchange', () => {
    if (location.hash === '#statsModal') renderStatsDashboard();
  });
  if (location.hash === '#statsModal') renderStatsDashboard();

  const clearStatsBtn = document.getElementById('clearStatsBtn');
  if (clearStatsBtn) {
    clearStatsBtn.addEventListener('click', () => {
      if (!confirm('Clear all local statistics? This cannot be undone.')) return;
      localStorage.removeItem(HISTORY_KEY);
      localStorage.removeItem(STARTED_KEY);
      localStorage.removeItem(COMBO_KEY);
      renderStatsDashboard();
    });
  }

  incrementGamesStarted(); // count the initial game the page loads with
  renderHud();
  renderStatsDashboard();
})();