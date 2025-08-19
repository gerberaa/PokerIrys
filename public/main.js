import * as THREE from 'https://esm.sh/three@0.161.0';
import { OrbitControls } from 'https://esm.sh/three@0.161.0/examples/jsm/controls/OrbitControls.js';

// Enhanced Socket Connection
const socket = io({
  transports: ['websocket', 'polling'],
  upgrade: true,
  rememberUpgrade: true
});

// Global State Management
const GameState = {
  currentRoom: null,
  currentPlayer: null,
  gamePhase: 'waiting',
  players: [],
  communityCards: [],
  playerCards: [],
  pot: 0,
  currentBet: 0,
  minBet: 0,
  maxBet: 0,
  isMyTurn: false,
  isPlayerTurn: false,
  playerChips: 1000,
  playerLevel: 1,
  soundEnabled: true,
  musicEnabled: true,
  animationsEnabled: true,
  achievements: [],
  statistics: {},
  
  // Tutorial and hints system
  tutorialEnabled: localStorage.getItem('tutorialCompleted') !== 'true',
  currentHint: null,
  showingHint: false,
  
  // Game flow tracking
  gameStarted: false,
  cardsDealt: false,
  firstBet: true,
  
  updateFromServer(state) {
    Object.assign(this, state);
  },
  
  reset() {
    this.gamePhase = 'waiting';
    this.communityCards = [];
    this.playerCards = [];
    this.pot = 0;
    this.currentBet = 0;
    this.isMyTurn = false;
    this.gameStarted = false;
    this.cardsDealt = false;
  }
};

// Enhanced UI Elements
const intro = document.getElementById('intro-overlay');
const btnStart = document.getElementById('btn-start');
const btnTournament = document.getElementById('btn-tournament');
const btnJoinTeam = document.getElementById('btn-join-team');
const btnCreateRoomIntro = document.getElementById('btn-create-room');
const leaderboardEl = document.getElementById('leaderboard');
const themeToggleInput = document.getElementById('theme-toggle-input');
const roomBadge = document.getElementById('room-badge');

// Enhanced Registration
const registerForm = document.getElementById('register-form');
const nicknameInput = document.getElementById('nickname');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const avatarUrlInput = document.getElementById('avatar-url');

// Enhanced Room Controls
const roomCodeInput = document.getElementById('room-code');
const joinRoomBtn = document.getElementById('join-room');
const spectateRoomBtn = document.getElementById('spectate-room');
const quickJoinBtn = document.getElementById('quick-join');
const createRoomBtn = document.getElementById('create-room');
const createTournamentBtn = document.getElementById('create-tournament');
const startGameBtn = document.getElementById('start-game');

// Bot controls
const addEasyBotsBtn = document.getElementById('add-easy-bots');
const addMediumBotsBtn = document.getElementById('add-medium-bots');
const addHardBotsBtn = document.getElementById('add-hard-bots');
const botCountSelect = document.getElementById('bot-count');

// Room settings
const roomNameInput = document.getElementById('room-name');
const gameTypeSelect = document.getElementById('game-type');
const maxPlayersSelect = document.getElementById('max-players');
const buyInInput = document.getElementById('buy-in');
const smallBlindInput = document.getElementById('small-blind');
const bigBlindInput = document.getElementById('big-blind');

// Enhanced Chat
const chatLog = document.getElementById('chat-log');
const chatInput = document.getElementById('chat-input');
const chatSend = document.getElementById('chat-send');
const emojiBtn = document.getElementById('emoji-btn');
const emojiPanel = document.getElementById('emoji-panel');

// Player stats and UI
const statusbar = document.getElementById('statusbar');
const connectionStatus = document.getElementById('statusbar'); // Using statusbar as connection status
const playersList = document.getElementById('players-list');
const toggleReadyBtn = document.getElementById('toggle-ready');
const playerChips = document.getElementById('player-chips');
const playerLevel = document.getElementById('player-level');
const playerCount = document.getElementById('player-count');

// Game UI
const communityCardsEl = document.getElementById('community-cards');
const potAmountEl = document.getElementById('pot-amount');
const gamePhaseEl = document.getElementById('game-phase');
const phaseTimerEl = document.getElementById('phase-timer');
const betControlsEl = document.getElementById('bet-controls');
const betSlider = document.getElementById('bet-slider');
const betDisplay = document.getElementById('bet-display');
const handCardsEl = document.getElementById('hand-cards');
const handStrengthEl = document.getElementById('hand-strength');

// Modals and overlays
const modalOverlay = document.getElementById('modal-overlay');
const inviteBtn = document.getElementById('invite-btn');
const achievementsBtn = document.getElementById('achievements-btn');
const settingsBtn = document.getElementById('settings-btn');
const loadingScreen = document.getElementById('loading-screen');

// Toast system
const toasts = document.getElementById('toasts');
const nameTagsLayer = document.getElementById('name-tags');

// Accessories
const accessoryType = document.getElementById('accessory-type');
const accessorySeat = document.getElementById('accessory-seat');
const addAccessoryBtn = document.getElementById('add-accessory');
const customizeAvatarBtn = document.getElementById('customize-avatar');

// Enhanced Audio System
const AudioManager = {
  bgm: document.getElementById('bgm'),
  sfxCoin: document.getElementById('sfx-coin'),
  sfxCard: document.getElementById('sfx-card'),
  sfxWin: document.getElementById('sfx-win'),
  sfxLose: document.getElementById('sfx-lose'),
  sfxBet: document.getElementById('sfx-bet'),
  sfxFold: document.getElementById('sfx-fold'),
  sfxShuffle: document.getElementById('sfx-shuffle'),
  sfxNotification: document.getElementById('sfx-notification'),
  
  sounds: [
    'bgm', 'coin', 'card', 'win', 'lose', 'bet', 'fold', 'shuffle', 
    'notification', 'achievement', 'button_click', 'timer_tick',
    'royal_flush', 'straight_flush', 'four_of_kind', 'big_win'
  ],
  
  async init() {
    for (const sound of this.sounds) {
      await this.trySetAudioSrc(this[`sfx${sound.charAt(0).toUpperCase() + sound.slice(1)}`] || document.getElementById(`sfx-${sound}`), `/sounds/${sound}.mp3`);
    }
    
    // Set volume levels
    if (this.bgm) this.bgm.volume = 0.3;
    Object.keys(this).forEach(key => {
      if (key.startsWith('sfx') && this[key]) {
        this[key].volume = 0.7;
      }
    });
  },
  
  async trySetAudioSrc(el, path) {
    if (!el) return;
    try {
      const res = await fetch(path, { method: 'HEAD' });
      if (res.ok && res.status !== 204) {
        el.src = path;
        el.preload = 'auto';
      }
    } catch (e) {
      console.debug(`Audio file not found: ${path}`);
    }
  },
  
  play(soundName, volume = null) {
    if (!GameState.soundEnabled && soundName !== 'bgm') return;
    if (!GameState.musicEnabled && soundName === 'bgm') return;
    
    const audio = this[`sfx${soundName.charAt(0).toUpperCase() + soundName.slice(1)}`] || this[soundName];
    if (!audio || !audio.src) return;
    
    if (volume !== null) audio.volume = volume;
    
    const playPromise = audio.play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(() => {}); // Ignore autoplay policy errors
    }
  }
};

// Initialize audio
AudioManager.init();

// Enhanced Tutorial and Hints System
const TutorialManager = {
  currentStep: 0,
  isActive: false,
  overlay: null,
  arrow: null,
  
  init() {
    this.overlay = document.getElementById('tutorial-overlay');
    this.arrow = document.getElementById('tutorial-arrow');
    return this.overlay && this.arrow;
  },
  
  steps: [
    {
      id: 'welcome',
      title: '🎰 Ласкаво просимо до Poker Irys!',
      text: 'Це інтерактивний туторіал, який навчить вас основам гри. Натисніть "Далі" щоб продовжити.',
      target: null,
      position: 'center'
    },
    {
      id: 'cards',
      title: '🃏 Ваші карти',
      text: 'Це ваші дві стартові карти (pocket cards). Тримайте їх в секреті! Комбінуйте їх зі спільними картами для найкращої комбінації.',
      target: '#hand-cards',
      position: 'top'
    },
    {
      id: 'community',
      title: '🏛️ Спільні карти',
      text: 'Це спільні карти на столі. Всі гравці можуть їх використовувати. Спочатку з\'являються 3 (флоп), потім ще одна (терн), і остання (рівер).',
      target: '#community-cards',
      position: 'bottom'
    },
    {
      id: 'pot',
      title: '💰 Банк (Pot)',
      text: 'Тут зберігаються всі ставки гравців. Переможець забирає весь банк!',
      target: '#pot-amount',
      position: 'bottom'
    },
    {
      id: 'actions',
      title: '🎮 Дії гравця',
      text: 'Коли настане ваш хід, ви можете: Фолд (скинути), Чек (пропустити), Колл (зрівняти ставку), Рейз (підвищити), All-In (все включено).',
      target: '.action-group',
      position: 'top'
    },
    {
      id: 'betting',
      title: '💸 Система ставок',
      text: 'Використовуйте слайдер для вибору розміру ставки. Швидкі кнопки допоможуть поставити половину банку, банк або подвійний банк.',
      target: '.bet-controls',
      position: 'top'
    },
    {
      id: 'phase',
      title: '📊 Фаза гри',
      text: 'Тут відображається поточна фаза: Префлоп, Флоп, Терн, Рівер або Розкриття. Кожна фаза має свої особливості.',
      target: '#game-phase',
      position: 'bottom'
    },
    {
      id: 'complete',
      title: '🎉 Готові грати!',
      text: 'Тепер ви знаєте основи! Не забувайте: найкраща комбінація з 7 карт (2 ваші + 5 спільних) перемагає. Удачі за столом!',
      target: null,
      position: 'center'
    }
  ],
  
  init() {
    // Дозволяємо ініціалізацію навіть якщо туторіал вже пройдений (для повторного запуску)
    
    const overlayFound = this.createOverlay();
    const arrowFound = this.createArrow();
    
    return overlayFound && arrowFound;
  },
  
  createOverlay() {
    // Використовуємо існуючий HTML елемент замість створення нового
    this.overlay = document.getElementById('tutorial-overlay');
    
    if (!this.overlay) {
      console.warn('Tutorial overlay element not found in HTML');
      return false;
    }
    
    console.log('Tutorial overlay found successfully');
    return true;
  },
  
  createArrow() {
    // Використовуємо існуючий HTML елемент
    this.arrow = document.getElementById('tutorial-arrow');
    
    if (!this.arrow) {
      console.warn('Tutorial arrow element not found in HTML');
      return false;
    }
    
    console.log('Tutorial arrow found successfully');
    return true;
  },
  
  start() {
    this.isActive = true;
    this.currentStep = 0;
    this.showStep();
  },
  
  showStep() {
    const step = this.steps[this.currentStep];
    if (!step || !this.overlay || !this.arrow) return;
    
    // Update content
    const titleEl = document.getElementById('tutorial-title');
    const textEl = document.getElementById('tutorial-text');
    const progressEl = document.getElementById('tutorial-progress');
    const prevEl = document.getElementById('tutorial-prev');
    const nextEl = document.getElementById('tutorial-next');
    
    if (titleEl) titleEl.textContent = step.title;
    if (textEl) textEl.textContent = step.text;
    if (progressEl) progressEl.textContent = `${this.currentStep + 1} / ${this.steps.length}`;
    
    // Update navigation
    if (prevEl) prevEl.style.display = this.currentStep > 0 ? 'block' : 'none';
    if (nextEl) nextEl.textContent = this.currentStep === this.steps.length - 1 ? 'Завершити' : 'Далі';
    
    // Position tutorial card and arrow
    this.positionElements(step);
    
    // Show overlay
    this.overlay.style.display = 'flex';
    this.overlay.classList.add('active');
    
    // Highlight target element
    this.highlightTarget(step.target);
  },
  
  positionElements(step) {
    if (!this.overlay) {
      console.warn('Tutorial overlay not found');
      return;
    }
    
    const card = this.overlay.querySelector('.tutorial-content');
    
    if (!card) {
      console.warn('Tutorial content element not found');
      return;
    }
    
    if (step.target && step.position !== 'center') {
      const target = document.querySelector(step.target);
      if (target && card) {
        const rect = target.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        
        let top, left;
        
        switch (step.position) {
          case 'top':
            top = rect.top - cardRect.height - 60;
            left = rect.left + (rect.width - cardRect.width) / 2;
            if (this.arrow) {
              this.arrow.style.top = rect.top - 20 + 'px';
              this.arrow.innerHTML = '▼';
            }
            break;
          case 'bottom':
            top = rect.bottom + 20;
            left = rect.left + (rect.width - cardRect.width) / 2;
            if (this.arrow) {
              this.arrow.style.top = rect.bottom + 'px';
              this.arrow.innerHTML = '▲';
            }
            break;
          case 'left':
            top = rect.top + (rect.height - cardRect.height) / 2;
            left = rect.left - cardRect.width - 20;
            if (this.arrow) {
              this.arrow.innerHTML = '▶';
            }
            break;
          case 'right':
            top = rect.top + (rect.height - cardRect.height) / 2;
            left = rect.right + 20;
            this.arrow.innerHTML = '◀';
            break;
        }
        
        // Keep within viewport
        if (cardRect && cardRect.height && cardRect.width) {
          top = Math.max(20, Math.min(top, window.innerHeight - cardRect.height - 20));
          left = Math.max(20, Math.min(left, window.innerWidth - cardRect.width - 20));
          
          card.style.position = 'fixed';
          card.style.top = top + 'px';
          card.style.left = left + 'px';
          card.style.transform = 'none';
        }
        
        if (this.arrow) {
          this.arrow.style.left = rect.left + rect.width / 2 - 10 + 'px';
          this.arrow.style.display = 'block';
        }
      }
    } else if (card) {
      // Center position
      card.style.position = 'fixed';
      card.style.top = '50%';
      card.style.left = '50%';
      card.style.transform = 'translate(-50%, -50%)';
      if (this.arrow) {
        this.arrow.style.display = 'none';
      }
    }
  },
  
  highlightTarget(selector) {
    // Remove previous highlights
    document.querySelectorAll('.tutorial-highlight').forEach(el => {
      el.classList.remove('tutorial-highlight');
    });
    
    if (selector) {
      const target = document.querySelector(selector);
      if (target) {
        target.classList.add('tutorial-highlight');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  },
  
  next() {
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep++;
      this.showStep();
    } else {
      this.complete();
    }
  },
  
  prev() {
    if (this.currentStep > 0) {
      this.currentStep--;
      this.showStep();
    }
  },
  
  skip() {
    this.complete();
  },
  
  start() {
    console.log('Starting tutorial...');
    
    // Перевіряємо чи готовий DOM
    if (document.readyState !== 'complete') {
      console.log('DOM not ready, waiting...');
      setTimeout(() => this.start(), 100);
      return;
    }
    
    // Ініціалізуємо елементи якщо вони ще не ініціалізовані
    if (!this.overlay || !this.arrow) {
      console.log('Initializing tutorial elements...');
      if (!this.init()) {
        console.warn('Failed to initialize tutorial elements');
        return;
      }
    }
    
    console.log('Tutorial elements ready, starting...');
    this.currentStep = 0;
    this.isActive = true;
    
    if (this.overlay) {
      this.overlay.style.display = 'flex';
      this.showStep();
    } else {
      console.error('Overlay is null after initialization');
    }
  },
  
  previous() {
    this.prev();
  },
  
  complete() {
    this.isActive = false;
    if (this.overlay) {
      this.overlay.style.display = 'none';
    }
    if (this.arrow) {
      this.arrow.style.display = 'none';
    }
    
    // Remove highlights
    document.querySelectorAll('.tutorial-highlight').forEach(el => {
      el.classList.remove('tutorial-highlight');
    });
    
    // Mark tutorial as completed
    localStorage.setItem('tutorialCompleted', 'true');
    GameState.tutorialEnabled = false;
    
    ToastManager.success('Туторіал завершено! Готові грати!');
  }
};

// Smart Hints System
const HintSystem = {
  hints: {
    first_cards: {
      condition: () => GameState.cardsDealt && GameState.firstBet,
      title: '🃏 Ваші стартові карти',
      text: 'Оцініть силу ваших стартових карт. Пара, туз-король, або дві старші карти - хороший початок!',
      priority: 10
    },
    
    your_turn: {
      condition: () => GameState.isPlayerTurn,
      title: '⏰ Ваш хід!',
      text: 'Настав ваш хід. Оберіть дію: Фолд (скинути карти), Чек/Колл (залишитися в грі), або Рейз (підвищити ставку).',
      priority: 15,
      urgent: true
    },
    
    weak_hand_advice: {
      condition: () => GameState.isPlayerTurn && GameState.gamePhase === 'preflop',
      title: '💡 Порада щодо стартових карт',
      text: 'Якщо у вас слабкі карти (наприклад, 2-7 різних мастей), краще зробити фолд. Не витрачайте фішки на слабкі комбінації!',
      priority: 8
    },
    
    flop_strategy: {
      condition: () => GameState.gamePhase === 'flop' && GameState.communityCards.length === 3,
      title: '🏛️ Стратегія на флопі',
      text: 'З\'явилися перші 3 спільні карти! Подивіться, чи покращилася ваша рука. Шукайте пари, дро, або сильніші комбінації.',
      priority: 7
    },
    
    betting_advice: {
      condition: () => GameState.isPlayerTurn && GameState.currentBet > 0,
      title: '💸 Розмір ставки',
      text: 'Підберіть правильний розмір ставки. Великі ставки залякують суперників, маленькі - заохочують до колу.',
      priority: 6
    },
    
    pot_odds: {
      condition: () => GameState.isPlayerTurn && GameState.pot > GameState.currentBet * 3,
      title: '📊 Шанси банку',
      text: 'Банк великий відносно ставки - це може бути вигідний кол навіть з середньою рукою!',
      priority: 9
    },
    
    all_in_warning: {
      condition: () => GameState.currentBet >= GameState.playerChips * 0.8,
      title: '⚠️ Увага: All-In!',
      text: 'Ставка майже всі ваші фішки! Переконайтеся, що у вас дійсно сильна рука перед таким кроком.',
      priority: 12,
      urgent: true
    }
  },
  
  currentHint: null,
  hintElement: null,
  
  init() {
    this.createHintElement();
    this.startChecking();
  },
  
  createHintElement() {
    // Використовуємо існуючий HTML елемент замість створення нового
    this.hintElement = document.getElementById('smart-hint-container');
    
    if (!this.hintElement) {
      console.warn('Smart hint container not found in HTML');
      return false;
    }
    
    return true;
  },
  
  startChecking() {
    setInterval(() => {
      if (GameState.showingHint) return;
      this.checkHints();
    }, 2000);
  },
  
  checkHints() {
    if (!GameState.tutorialEnabled && localStorage.getItem('hintsDisabled') === 'true') return;
    
    let bestHint = null;
    let bestPriority = 0;
    
    for (const [id, hint] of Object.entries(this.hints)) {
      if (hint.condition() && hint.priority > bestPriority) {
        bestHint = { id, ...hint };
        bestPriority = hint.priority;
      }
    }
    
    if (bestHint && bestHint.id !== this.currentHint) {
      this.showHint(bestHint);
    }
  },
  
  showHint(hint) {
    if (!this.hintElement) return;
    
    this.currentHint = hint.id;
    GameState.showingHint = true;
    
    // Оновлюємо текст підказки
    const hintText = this.hintElement.querySelector('#smart-hint-text');
    if (hintText) {
      hintText.textContent = hint.text;
    }
    
    // Показуємо контейнер підказки
    this.hintElement.style.display = 'block';
    this.hintElement.classList.add('active');
    
    // Auto-hide non-urgent hints after 8 seconds
    if (!hint.urgent) {
      setTimeout(() => {
        if (this.currentHint === hint.id) {
          this.closeHint();
        }
      }, 8000);
    }
    
    // Play notification sound
    AudioManager.play('notification', 0.3);
  },
  
  closeHint() {
    if (this.hintElement) {
      this.hintElement.classList.remove('active');
      setTimeout(() => {
        this.hintElement.style.display = 'none';
      }, 300);
    }
    GameState.showingHint = false;
    this.currentHint = null;
  },
  
  disableHints() {
    localStorage.setItem('hintsDisabled', 'true');
    this.closeHint();
    ToastManager.show('Підказки вимкнено. Можете увімкнути їх у налаштуваннях.', 'info');
  },
  
  enableHints() {
    localStorage.setItem('hintsDisabled', 'false');
  },
  
  // New method for showing custom hints
  showCustomHint(text, id = 'custom', priority = 'normal') {
    const hint = {
      id: id,
      title: priority === 'high' ? '⚠️ Важливо!' : '💡 Підказка',
      text: text,
      urgent: priority === 'high',
      priority: priority === 'high' ? 15 : 5
    };
    
    this.showHint(hint);
  },
  
  // Method for showing hand analysis
  showHandAnalysis(analysis) {
    if (!analysis) return;
    
    const strengthEmoji = analysis.strength > 0.7 ? '💪' : 
                         analysis.strength > 0.4 ? '🤔' : '⚠️';
    
    const analysisText = `${strengthEmoji} ${analysis.handType}\n\n` +
                        `Сила: ${Math.round(analysis.strength * 100)}%\n\n` +
                        `${analysis.advice}`;
    
    this.showHint(analysisText, 'hand-analysis');
    
    // Update hand strength display
    this.updateHandStrengthDisplay(analysis);
  },
  
  // Update visual hand strength indicator
  updateHandStrengthDisplay(analysis) {
    const container = document.getElementById('hand-strength-container');
    const fill = document.getElementById('strength-fill');
    const label = document.getElementById('strength-label');
    
    if (container && fill && label) {
      container.style.display = 'block';
      fill.style.width = `${analysis.strength * 100}%`;
      
      if (analysis.strength > 0.7) {
        fill.className = 'strength-fill strong';
      } else if (analysis.strength > 0.4) {
        fill.className = 'strength-fill medium';
      } else {
        fill.className = 'strength-fill weak';
      }
      
      label.textContent = `${analysis.handType} (${Math.round(analysis.strength * 100)}%)`;
    }
    
    // Update analysis panel
    const analysisPanel = document.getElementById('hand-analysis');
    if (analysisPanel) {
      document.getElementById('hand-type').textContent = analysis.handType;
      document.getElementById('hand-power').textContent = `${Math.round(analysis.strength * 100)}%`;
      document.getElementById('hand-advice').textContent = analysis.advice;
      analysisPanel.style.display = 'block';
    }
  },
  
  dismiss() {
    this.closeHint();
  }
};

// Hand Strength Analyzer
const HandAnalyzer = {
  analyze(playerCards, communityCards) {
    const allCards = [...playerCards, ...communityCards];
    if (allCards.length < 2) return null;
    
    const analysis = {
      strength: this.calculateStrength(allCards),
      type: this.getHandType(allCards),
      advice: this.getAdvice(allCards, communityCards.length),
      outs: this.calculateOuts(playerCards, communityCards)
    };
    
    return analysis;
  },
  
  calculateStrength(cards) {
    // Simple strength calculation (0-100)
    const handType = this.getHandType(cards);
    const baseStrengths = {
      'royal_flush': 100,
      'straight_flush': 95,
      'four_of_a_kind': 90,
      'full_house': 85,
      'flush': 75,
      'straight': 65,
      'three_of_a_kind': 55,
      'two_pair': 45,
      'pair': 30,
      'high_card': 15
    };
    
    return baseStrengths[handType] || 15;
  },
  
  getHandType(cards) {
    if (cards.length < 5) return 'incomplete';
    
    // Simplified hand detection
    const values = cards.map(c => c.value).sort((a, b) => b - a);
    const suits = cards.map(c => c.suit);
    
    // Check for flush
    const suitCounts = {};
    suits.forEach(suit => suitCounts[suit] = (suitCounts[suit] || 0) + 1);
    const hasFlush = Object.values(suitCounts).some(count => count >= 5);
    
    // Check for straight
    const uniqueValues = [...new Set(values)];
    let hasStraight = false;
    for (let i = 0; i <= uniqueValues.length - 5; i++) {
      if (uniqueValues[i] - uniqueValues[i + 4] === 4) {
        hasStraight = true;
        break;
      }
    }
    
    // Count pairs
    const valueCounts = {};
    values.forEach(val => valueCounts[val] = (valueCounts[val] || 0) + 1);
    const counts = Object.values(valueCounts).sort((a, b) => b - a);
    
    if (hasFlush && hasStraight) return 'straight_flush';
    if (counts[0] === 4) return 'four_of_a_kind';
    if (counts[0] === 3 && counts[1] === 2) return 'full_house';
    if (hasFlush) return 'flush';
    if (hasStraight) return 'straight';
    if (counts[0] === 3) return 'three_of_a_kind';
    if (counts[0] === 2 && counts[1] === 2) return 'two_pair';
    if (counts[0] === 2) return 'pair';
    
    return 'high_card';
  },
  
  getAdvice(cards, communityCount) {
    const handType = this.getHandType(cards);
    const strength = this.calculateStrength(cards);
    
    if (strength >= 80) return 'Дуже сильна рука! Грайте агресивно.';
    if (strength >= 60) return 'Хороша рука. Можете ставити або колувати.';
    if (strength >= 40) return 'Середня рука. Будьте обережні з великими ставками.';
    if (strength >= 25) return 'Слабка рука. Розгляньте фолд при великих ставках.';
    return 'Дуже слабка рука. Краще зробити фолд.';
  },
  
  calculateOuts(playerCards, communityCards) {
    // Simplified outs calculation
    return Math.floor(Math.random() * 15); // Placeholder
  }
};

// Enhanced 3D Scene Setup
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ 
  canvas, 
  antialias: true, 
  alpha: true,
  powerPreference: 'high-performance'
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b0f12, 20, 100);

// Enhanced Camera Setup
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
camera.position.set(0, 12, 20);
scene.add(camera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enablePan = false;
controls.maxPolarAngle = Math.PI * 0.45;
controls.minDistance = 8;
controls.maxDistance = 30;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.5;

// Enhanced Lighting System
const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
mainLight.position.set(10, 15, 10);
mainLight.castShadow = true;
mainLight.shadow.mapSize.width = 2048;
mainLight.shadow.mapSize.height = 2048;
mainLight.shadow.camera.near = 0.5;
mainLight.shadow.camera.far = 50;
mainLight.shadow.camera.left = -20;
mainLight.shadow.camera.right = 20;
mainLight.shadow.camera.top = 20;
mainLight.shadow.camera.bottom = -20;
scene.add(mainLight);

// Turquoise accent lights
const accentLight1 = new THREE.PointLight(0x16e0c2, 0.8, 30);
accentLight1.position.set(-8, 8, 8);
scene.add(accentLight1);

const accentLight2 = new THREE.PointLight(0x8ad6ff, 0.6, 25);
accentLight2.position.set(8, 6, -8);
scene.add(accentLight2);

// Rim lighting
const rimLight = new THREE.DirectionalLight(0x16e0c2, 0.4);
rimLight.position.set(-10, 5, -10);
scene.add(rimLight);

// Enhanced Background
const bgGeometry = new THREE.SphereGeometry(80, 32, 32);
const bgMaterial = new THREE.MeshBasicMaterial({ 
  color: 0x0b0f12,
  side: THREE.BackSide,
  transparent: true,
  opacity: 0.8
});
const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
scene.add(bgMesh);

// Enhanced Poker Table
const tableGroup = new THREE.Group();
scene.add(tableGroup);

// Table base with better materials
const tableGeometry = new THREE.CylinderGeometry(8.5, 8.5, 0.8, 64);
const tableMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x2a1810,
  metalness: 0.1, 
  roughness: 0.8,
  normalScale: new THREE.Vector2(0.5, 0.5)
});
const tableBase = new THREE.Mesh(tableGeometry, tableMaterial);
tableBase.castShadow = true;
tableBase.receiveShadow = true;
tableGroup.add(tableBase);

// Felt surface with texture
const feltGeometry = new THREE.CylinderGeometry(7.8, 7.8, 0.05, 64);
const feltMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x16e0c2,
  metalness: 0.05, 
  roughness: 0.9,
  emissive: 0x053f36,
  emissiveIntensity: 0.1
});
const feltSurface = new THREE.Mesh(feltGeometry, feltMaterial);
feltSurface.position.y = 0.425;
feltSurface.receiveShadow = true;
tableGroup.add(feltSurface);

// Enhanced wooden ring with detail
const ringGeometry = new THREE.TorusGeometry(7.8, 0.4, 16, 128);
const ringMaterial = new THREE.MeshStandardMaterial({ 
  color: 0x8a5a44,
  metalness: 0.1, 
  roughness: 0.7,
  normalScale: new THREE.Vector2(1, 1)
});
const woodenRing = new THREE.Mesh(ringGeometry, ringMaterial);
woodenRing.position.y = 0.5;
woodenRing.rotation.x = Math.PI / 2;
woodenRing.castShadow = true;
woodenRing.receiveShadow = true;
tableGroup.add(woodenRing);

// Enhanced Player Seats with better positioning
const seats = [];
const seatGroup = new THREE.Group();
tableGroup.add(seatGroup);

for (let i = 0; i < 10; i++) {
  const angle = (i / 10) * Math.PI * 2;
  const r = 10.5;
  
  // Seat base
  const seatGeometry = new THREE.CylinderGeometry(0.8, 0.6, 0.3, 24);
  const seatMaterial = new THREE.MeshStandardMaterial({ 
    color: i === 0 ? 0x16e0c2 : 0x1a2732,
    metalness: 0.4, 
    roughness: 0.6,
    emissive: i === 0 ? 0x053f36 : 0x0a1419,
    emissiveIntensity: 0.2
  });
  
  const seat = new THREE.Mesh(seatGeometry, seatMaterial);
  seat.position.set(Math.cos(angle) * r, 0.15, Math.sin(angle) * r);
  seat.castShadow = true;
  seat.receiveShadow = true;
  
  // Seat cushion
  const cushionGeometry = new THREE.CylinderGeometry(0.7, 0.7, 0.1, 24);
  const cushionMaterial = new THREE.MeshStandardMaterial({
    color: 0x2a3440,
    metalness: 0.1,
    roughness: 0.9
  });
  const cushion = new THREE.Mesh(cushionGeometry, cushionMaterial);
  cushion.position.set(Math.cos(angle) * r, 0.35, Math.sin(angle) * r);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  
  seats.push({ base: seat, cushion, index: i, angle, position: seat.position.clone() });
  seatGroup.add(seat);
  seatGroup.add(cushion);
}

// Enhanced Materials for Game Objects
const MaterialLibrary = {
  coin: new THREE.MeshStandardMaterial({ 
    color: 0x16e0c2,
    metalness: 0.9, 
    roughness: 0.1,
    emissive: 0x053f36,
    emissiveIntensity: 0.3,
    envMapIntensity: 1
  }),
  
  chipBlack: new THREE.MeshStandardMaterial({ 
    color: 0x0b0f12,
    metalness: 0.6, 
    roughness: 0.4,
    emissive: 0x020406,
    emissiveIntensity: 0.1
  }),
  
  chipWhite: new THREE.MeshStandardMaterial({ 
    color: 0xffffff,
    metalness: 0.3, 
    roughness: 0.5,
    emissive: 0x404040,
    emissiveIntensity: 0.05
  }),
  
  chipBlue: new THREE.MeshStandardMaterial({ 
    color: 0x8ad6ff,
    metalness: 0.5, 
    roughness: 0.3,
    emissive: 0x1a3344,
    emissiveIntensity: 0.2
  }),
  
  chipRed: new THREE.MeshStandardMaterial({
    color: 0xff4444,
    metalness: 0.4,
    roughness: 0.4,
    emissive: 0x331111,
    emissiveIntensity: 0.2
  }),
  
  card: new THREE.MeshStandardMaterial({ 
    color: 0xffffff,
    metalness: 0.05, 
    roughness: 0.8,
    transparent: true,
    opacity: 0.95
  }),
  
  cardBack: new THREE.MeshStandardMaterial({
    color: 0x1a2732,
    metalness: 0.1,
    roughness: 0.9,
    transparent: true,
    opacity: 0.95
  })
};

// Game Objects Groups
const tableItems = new THREE.Group();
tableItems.position.y = 0.5;
tableGroup.add(tableItems);

const accessoriesGroup = new THREE.Group();
accessoriesGroup.position.y = 0.6;
tableGroup.add(accessoriesGroup);

const communityCardsGroup = new THREE.Group();
communityCardsGroup.position.set(0, 0.52, 0);
tableGroup.add(communityCardsGroup);

// Particle System for Enhanced Effects
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.geometry = new THREE.BufferGeometry();
    this.material = new THREE.PointsMaterial({
      color: 0x16e0c2,
      size: 0.1,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });
    this.points = new THREE.Points(this.geometry, this.material);
    scene.add(this.points);
  }
  
  addBurst(position, count = 20, color = 0x16e0c2) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        position: position.clone(),
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          Math.random() * 2 + 1,
          (Math.random() - 0.5) * 2
        ),
        life: 1.0,
        maxLife: 1.0,
        color: new THREE.Color(color)
      });
    }
  }
  
  update(deltaTime) {
    this.particles = this.particles.filter(particle => {
      particle.velocity.y -= 9.8 * deltaTime;
      particle.position.addScaledVector(particle.velocity, deltaTime);
      particle.life -= deltaTime;
      return particle.life > 0;
    });
    
    // Update geometry
    const positions = [];
    const colors = [];
    
    this.particles.forEach(particle => {
      positions.push(particle.position.x, particle.position.y, particle.position.z);
      const alpha = particle.life / particle.maxLife;
      colors.push(particle.color.r, particle.color.g, particle.color.b);
    });
    
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    this.material.vertexColors = true;
  }
}

const particleSystem = new ParticleSystem();

// Enhanced Game Functions
function spawnCoinBurst(center = new THREE.Vector3(0, 1, 0), count = 30, color = 0x16e0c2) {
  AudioManager.play('coin');
  particleSystem.addBurst(center, count, color);
  
  for (let i = 0; i < count; i++) {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), 
      MaterialLibrary.coin
    );
    coin.position.copy(center);
    coin.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    
    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 6,
      Math.random() * 4 + 2,
      (Math.random() - 0.5) * 6
    );
    
    coin.userData = {
      velocity,
      life: 2 + Math.random(),
      rotationSpeed: new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      )
    };
    
    coin.castShadow = true;
    tableItems.add(coin);
  }
}

function spawnChipStacks(center = new THREE.Vector3(0, 0.5, 0), stacks = 8) {
  AudioManager.play('bet');
  
  const chipTypes = [
    { material: MaterialLibrary.chipBlack, value: 100 },
    { material: MaterialLibrary.chipWhite, value: 25 },
    { material: MaterialLibrary.chipBlue, value: 50 },
    { material: MaterialLibrary.chipRed, value: 10 }
  ];
  
  for (let s = 0; s < stacks; s++) {
    const chipType = chipTypes[Math.floor(Math.random() * chipTypes.length)];
    const x = center.x + (Math.random() - 0.5) * 6;
    const z = center.z + (Math.random() - 0.5) * 6;
    const stackHeight = 3 + Math.floor(Math.random() * 6);
    
    for (let h = 0; h < stackHeight; h++) {
      const chip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32), 
        chipType.material
      );
      chip.position.set(x, 0.55 + h * 0.11, z);
      chip.castShadow = true;
      chip.receiveShadow = true;
      
      // Add slight rotation for realism
      chip.rotation.y = Math.random() * 0.2 - 0.1;
      
      tableItems.add(chip);
    }
  }
}

// Simple wrapper function for backward compatibility
function spawnChips(center, count = 5) {
  spawnChipStacks(center, count);
}

function dealCards(playerCount = 2, communityCount = 0) {
  AudioManager.play('shuffle');
  
  // Deal player cards
  for (let i = 0; i < 2; i++) {
    for (let p = 0; p < playerCount; p++) {
      setTimeout(() => {
        const card = createCard();
        const seat = seats[p];
        if (seat) {
          const targetPos = seat.position.clone();
          targetPos.y = 0.52;
          targetPos.x += (i - 0.5) * 0.4;
          
          card.userData.target = targetPos;
          card.userData.dealSound = true;
          tableItems.add(card);
        }
      }, (i * playerCount + p) * 100);
    }
  }
  
  // Deal community cards
  for (let i = 0; i < communityCount; i++) {
    setTimeout(() => {
      const card = createCard(true);
      const targetPos = new THREE.Vector3((i - 2) * 0.8, 0.52, -2);
      card.userData.target = targetPos;
      communityCardsGroup.add(card);
    }, (2 * playerCount + i) * 150);
  }
}

function createCard(faceUp = false) {
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.5),
    faceUp ? MaterialLibrary.card : MaterialLibrary.cardBack
  );
  
  card.rotation.x = -Math.PI / 2;
  card.position.set(-15, 2, 0); // Start off-table
  card.castShadow = true;
  card.receiveShadow = true;
  
  return card;
}

function revealCommunityCards(cards) {
  cards.forEach((cardData, index) => {
    const existingCard = communityCardsGroup.children[index];
    if (existingCard) {
      // Flip animation
      existingCard.material = MaterialLibrary.card;
      existingCard.userData.flip = true;
    } else {
      // Create new card
      const card = createCard(true);
      card.position.set((index - 2) * 0.8, 0.52, -2);
      communityCardsGroup.add(card);
    }
  });
  
  // Update UI
  updateCommunityCardsUI(cards);
  AudioManager.play('card');
}

function updateCommunityCardsUI(cards) {
  const cardSlots = document.querySelectorAll('.card-slot');
  cards.forEach((card, index) => {
    if (cardSlots[index]) {
      cardSlots[index].textContent = `${card.rank}${card.suit}`;
      cardSlots[index].classList.add('revealed');
    }
  });
}

function updatePlayerHand(cards) {
  GameState.playerCards = cards;
  
  // Update 3D hand display
  const handDisplay = document.getElementById('hand-cards');
  if (handDisplay) {
    handDisplay.innerHTML = '';
    cards.forEach(card => {
      const cardEl = document.createElement('div');
      cardEl.className = 'hand-card';
      cardEl.textContent = `${card.rank}${card.suit}`;
      cardEl.style.color = (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000';
      handDisplay.appendChild(cardEl);
    });
  }
  
  // Evaluate hand strength
  if (cards.length === 2 && GameState.communityCards.length > 0) {
    const allCards = [...cards, ...GameState.communityCards];
    const handStrength = evaluateHand(allCards);
    updateHandStrengthUI(handStrength);
  }
}

function evaluateHand(cards) {
  // Simplified hand evaluation for UI
  if (cards.length < 2) return { rank: 0, description: 'Недостатньо карт' };
  
  const ranks = cards.map(c => c.rank);
  const suits = cards.map(c => c.suit);
  
  // Check for pairs, flushes, etc.
  const rankCounts = {};
  ranks.forEach(rank => {
    rankCounts[rank] = (rankCounts[rank] || 0) + 1;
  });
  
  const counts = Object.values(rankCounts);
  const isFlush = suits.length >= 5 && suits.every(s => s === suits[0]);
  
  if (counts.includes(4)) return { rank: 7, description: 'Каре' };
  if (counts.includes(3) && counts.includes(2)) return { rank: 6, description: 'Фул-хаус' };
  if (isFlush) return { rank: 5, description: 'Флеш' };
  if (counts.includes(3)) return { rank: 3, description: 'Трійка' };
  if (counts.filter(c => c === 2).length === 2) return { rank: 2, description: 'Дві пари' };
  if (counts.includes(2)) return { rank: 1, description: 'Пара' };
  
  return { rank: 0, description: 'Старша карта' };
}

function updateHandStrengthUI(handStrength) {
  const handStrengthEl = document.getElementById('hand-strength');
  if (handStrengthEl) {
    handStrengthEl.textContent = handStrength.description;
    handStrengthEl.className = `hand-info strength-${handStrength.rank}`;
  }
}

// Enhanced Animation System
function createFloatingText(text, position, color = 0x16e0c2, size = 0.5) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.width = 256;
  canvas.height = 128;
  
  context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  context.font = 'bold 48px Urbanist';
  context.textAlign = 'center';
  context.fillText(text, 128, 64);
  
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  
  sprite.position.copy(position);
  sprite.scale.set(size * 4, size * 2, 1);
  
  scene.add(sprite);
  
  // Animate upward
  sprite.userData.startY = position.y;
  sprite.userData.life = 2;
  
  return sprite;
}

// Enhanced Intro Animations
function createEnhancedIntroEffects() {
  const cubesLayer = document.querySelector('.moving-cubes');
  const particlesLayer = document.querySelector('.particles');
  
  // Create floating cubes
  for (let i = 0; i < 40; i++) {
    const cube = document.createElement('div');
    const size = Math.random() * 80 + 30;
    const colors = ['#16e0c2', '#ffffff', '#8ad6ff', '#ff6b35'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    Object.assign(cube.style, {
      position: 'absolute',
      width: `${size}px`,
      height: `${size}px`,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      border: `2px solid ${color}`,
      borderRadius: '8px',
      background: `linear-gradient(45deg, ${color}20, transparent)`,
      boxShadow: `0 0 20px ${color}66, inset 0 0 20px ${color}33`,
      transform: `translate(-50%, -50%) rotate(${Math.random() * 360}deg)`,
      opacity: '0.7',
      transition: 'all 8s cubic-bezier(0.4, 0, 0.2, 1)',
      pointerEvents: 'none'
    });
    
    cubesLayer.appendChild(cube);
    
    // Animate
    setInterval(() => {
      const dx = (Math.random() - 0.5) * 300;
      const dy = (Math.random() - 0.5) * 300;
      const rotation = Math.random() * 720;
      cube.style.transform = `translate(${dx}%, ${dy}%) rotate(${rotation}deg)`;
    }, 4000 + Math.random() * 3000);
  }
  
  // Create floating particles
  for (let i = 0; i < 60; i++) {
    const particle = document.createElement('div');
    const size = Math.random() * 4 + 2;
    
    Object.assign(particle.style, {
      position: 'absolute',
      width: `${size}px`,
      height: `${size}px`,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      borderRadius: '50%',
      background: '#16e0c2',
      boxShadow: '0 0 10px #16e0c2',
      transform: 'translate(-50%, -50%)',
      opacity: '0.6',
      animation: `float-${i} ${3 + Math.random() * 4}s linear infinite`,
      pointerEvents: 'none'
    });
    
    particlesLayer.appendChild(particle);
    
    // Create unique animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes float-${i} {
        0% { transform: translate(-50%, -50%) translateY(0px); opacity: 0.6; }
        50% { opacity: 1; }
        100% { transform: translate(-50%, -50%) translateY(-100vh); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

// Initialize intro effects
createEnhancedIntroEffects();

// Enhanced Resize and Animation System
function handleResize() {
  const w = canvas.clientWidth || canvas.parentElement.clientWidth;
  const h = canvas.clientHeight || canvas.parentElement.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', handleResize);
handleResize();

// Enhanced Animation Loop
const clock = new THREE.Clock();
let lastTime = 0;

function animationLoop(currentTime) {
  const deltaTime = Math.min(clock.getDelta(), 0.033);
  lastTime = currentTime;
  
  // Update controls
  controls.update();
  
  // Update particle system
  particleSystem.update(deltaTime);
  
  // Update game objects
  updateGameObjects(deltaTime);
  
  // Update lighting effects
  updateLighting(currentTime);
  
  // Update floating text
  updateFloatingText(deltaTime);
  
  // Render scene
  renderer.render(scene, camera);
  requestAnimationFrame(animationLoop);
}

function updateGameObjects(deltaTime) {
  // Update coins and chips with physics
  for (const obj of [...tableItems.children]) {
    if (obj.userData?.velocity) {
      // Apply gravity
      obj.userData.velocity.y -= 9.8 * deltaTime;
      
      // Update position
      obj.position.addScaledVector(obj.userData.velocity, deltaTime);
      
      // Update rotation
      if (obj.userData.rotationSpeed) {
        obj.rotation.x += obj.userData.rotationSpeed.x * deltaTime;
        obj.rotation.y += obj.userData.rotationSpeed.y * deltaTime;
        obj.rotation.z += obj.userData.rotationSpeed.z * deltaTime;
      }
      
      // Bounce on table
      if (obj.position.y < 0.6) {
        obj.position.y = 0.6;
        obj.userData.velocity.y *= -0.4;
        obj.userData.velocity.x *= 0.8;
        obj.userData.velocity.z *= 0.8;
        
        // Play bounce sound occasionally
        if (Math.random() < 0.3) {
          AudioManager.play('coin', 0.3);
        }
      }
      
      // Remove objects that fall off table or expire
      obj.userData.life -= deltaTime;
      if (obj.userData.life <= 0 || obj.position.distanceToSquared(new THREE.Vector3(0, 0.6, 0)) > 200) {
        tableItems.remove(obj);
      }
    }
    
    // Handle card sliding animation
    if (obj.userData?.target) {
      const target = obj.userData.target;
      const distance = obj.position.distanceTo(target);
      
      if (distance > 0.05) {
        const direction = target.clone().sub(obj.position).normalize();
        const speed = Math.min(12 * deltaTime, distance);
        obj.position.addScaledVector(direction, speed);
        
        // Play deal sound once per card
        if (obj.userData.dealSound && distance < 2) {
          AudioManager.play('card', 0.4);
          obj.userData.dealSound = false;
        }
      } else {
        obj.position.copy(target);
        delete obj.userData.target;
      }
    }
    
    // Handle card flip animation
    if (obj.userData?.flip) {
      obj.rotation.y += deltaTime * 10;
      if (obj.rotation.y >= Math.PI) {
        obj.rotation.y = 0;
        delete obj.userData.flip;
      }
    }
  }
}

function updateLighting(time) {
  // Subtle light animation
  const t = time * 0.001;
  accentLight1.intensity = 0.8 + Math.sin(t * 0.5) * 0.2;
  accentLight2.intensity = 0.6 + Math.cos(t * 0.7) * 0.2;
  
  // Rotate accent lights slowly
  accentLight1.position.x = Math.cos(t * 0.1) * 8;
  accentLight1.position.z = Math.sin(t * 0.1) * 8;
  
  accentLight2.position.x = Math.cos(t * 0.15 + Math.PI) * 8;
  accentLight2.position.z = Math.sin(t * 0.15 + Math.PI) * 8;
}

function updateFloatingText(deltaTime) {
  scene.children.filter(child => child.isSprite && child.userData.life).forEach(sprite => {
    sprite.userData.life -= deltaTime;
    sprite.position.y = sprite.userData.startY + (2 - sprite.userData.life) * 2;
    sprite.material.opacity = sprite.userData.life / 2;
    
    if (sprite.userData.life <= 0) {
      scene.remove(sprite);
    }
  });
}

// Start animation loop
animationLoop(0);

// Enhanced Name Tags and Player Display
function renderNameTags(players) {
  if (!nameTagsLayer) return;
  nameTagsLayer.innerHTML = '';
  
  const rect = canvas.getBoundingClientRect();
  
  players.forEach(player => {
    if (player.seat == null) return;
    
    const seat = seats[player.seat];
    if (!seat) return;
    
    const worldPos = seat.position.clone();
    worldPos.y += 2;
    
    const screenPos = worldPos.clone().project(camera);
    const x = (screenPos.x * 0.5 + 0.5) * rect.width;
    const y = (-screenPos.y * 0.5 + 0.5) * rect.height;
    
    const tag = document.createElement('div');
    tag.className = 'name-tag';
    if (GameState.currentPlayer?.nickname === player.nickname) {
      tag.classList.add('glow-own');
    }
    
    tag.style.left = `${x}px`;
    tag.style.top = `${y}px`;
    
    // Enhanced tag content
    const statusIcon = getPlayerStatusIcon(player.state);
    const chipDisplay = formatChips(player.chips);
    const botIndicator = player.isBot ? `<span class="bot-indicator" title="${player.difficulty} bot">🤖</span>` : '';
    
    tag.innerHTML = `
      <div class="tag-name">${statusIcon} ${player.nickname} ${botIndicator}</div>
      <div class="tag-chips">💰 ${chipDisplay}</div>
      ${player.bet > 0 ? `<div class="tag-bet">Ставка: ${player.bet}</div>` : ''}
    `;
    
    nameTagsLayer.appendChild(tag);
  });
}

function getPlayerStatusIcon(state) {
  const icons = {
    waiting: '⏳',
    ready: '✅',
    acting: '🎯',
    folded: '❌',
    disconnected: '🔌',
    thinking: '🤔'
  };
  return icons[state] || '❓';
}

function formatChips(amount) {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(1)}K`;
  return amount.toString();
}

function updateSeatHighlights(players) {
  // Reset all seats
  seats.forEach((seat, index) => {
    const isOccupied = players.some(p => p.seat === index);
    const player = players.find(p => p.seat === index);
    const isOwn = GameState.currentPlayer && player?.nickname === GameState.currentPlayer.nickname;
    
    if (isOccupied) {
      if (isOwn) {
        // Own seat - bright turquoise
        seat.base.material.color.setHex(0x16e0c2);
        seat.base.material.emissive.setHex(0x0af5dc);
        seat.base.material.emissiveIntensity = 0.9;
        seat.cushion.material.emissive.setHex(0x0af5dc);
        seat.cushion.material.emissiveIntensity = 0.3;
      } else {
        // Other player's seat
        seat.base.material.color.setHex(0x2a3440);
        seat.base.material.emissive.setHex(0x1a3344);
        seat.base.material.emissiveIntensity = 0.4;
        seat.cushion.material.emissive.setHex(0x1a3344);
        seat.cushion.material.emissiveIntensity = 0.2;
      }
      
      // Special states
      if (player?.state === 'acting') {
        seat.base.material.emissive.setHex(0xff6b35);
        seat.base.material.emissiveIntensity = 0.8;
      } else if (player?.state === 'folded') {
        seat.base.material.color.setHex(0x444444);
        seat.base.material.emissive.setHex(0x222222);
        seat.base.material.emissiveIntensity = 0.2;
      }
    } else {
      // Empty seat
      seat.base.material.color.setHex(0x1a2732);
      seat.base.material.emissive.setHex(0x0a1419);
      seat.base.material.emissiveIntensity = 0.1;
      seat.cushion.material.emissive.setHex(0x0a1419);
      seat.cushion.material.emissiveIntensity = 0.1;
    }
  });
}

// Enhanced UI Management
const UIManager = {
  init() {
    this.setupEventListeners();
    this.setupTabSystem();
    this.setupModals();
    this.loadSettings();
  },
  
  setupEventListeners() {
    // Theme toggle
    themeToggleInput?.addEventListener('change', () => {
      document.body.classList.toggle('light', themeToggleInput.checked);
      this.saveSettings();
    });
    
    // Emoji panel toggle
    emojiBtn?.addEventListener('click', () => {
      emojiPanel.style.display = emojiPanel.style.display === 'none' ? 'grid' : 'none';
    });
    
    // Bet slider
    betSlider?.addEventListener('input', (e) => {
      const value = e.target.value;
      betDisplay.textContent = value;
      GameState.currentBet = parseInt(value);
    });
    
    // Quick bet buttons
    document.querySelectorAll('.quick-bet').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const multiplier = parseFloat(e.target.dataset.amount);
        const amount = Math.floor(GameState.pot * multiplier);
        betSlider.value = Math.min(amount, betSlider.max);
        betDisplay.textContent = betSlider.value;
        GameState.currentBet = parseInt(betSlider.value);
      });
    });
    
    // Settings and achievements buttons
    settingsBtn?.addEventListener('click', () => this.openModal('settings-modal'));
    achievementsBtn?.addEventListener('click', () => this.openModal('achievements-modal'));
    
    // Tournament button
    btnTournament?.addEventListener('click', () => this.openModal('tournament-modal'));
  },
  
  setupTabSystem() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.target.dataset.tab;
        
        // Update active tab
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        e.target.classList.add('active');
        document.getElementById(`tab-${tab}`)?.classList.add('active');
      });
    });
  },
  
  setupModals() {
    modalOverlay?.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        this.closeModal();
      }
    });
    
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeModal();
      }
    });
  },
  
  openModal(modalId) {
    modalOverlay.style.display = 'flex';
    document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
    document.getElementById(modalId).style.display = 'block';
    
    // Load modal content
    if (modalId === 'achievements-modal') {
      this.loadAchievements();
    } else if (modalId === 'tournament-modal') {
      this.loadTournaments();
    }
  },
  
  closeModal() {
    modalOverlay.style.display = 'none';
  },
  
  loadAchievements() {
    const content = document.getElementById('achievements-content');
    if (!content) return;
    
    const achievements = GameState.achievements || [];
    content.innerHTML = achievements.length > 0 ? 
      achievements.map(achievement => `
        <div class="achievement-item">
          <div class="achievement-icon">${achievement.icon}</div>
          <div class="achievement-info">
            <h4>${achievement.name}</h4>
            <p>${achievement.description}</p>
            <small>Отримано: ${new Date(achievement.unlockedAt).toLocaleDateString()}</small>
          </div>
        </div>
      `).join('') :
      '<p class="no-achievements">Досягнень поки немає. Грайте більше, щоб їх розблокувати!</p>';
  },
  
  loadTournaments() {
    fetch('/api/tournaments')
      .then(res => res.json())
      .then(tournaments => {
        const list = document.getElementById('tournaments-list');
        if (!list) return;
        
        list.innerHTML = tournaments.map(t => `
          <div class="tournament-item">
            <h4>${t.name}</h4>
            <p>Buy-in: ${t.buyIn} | Гравці: ${t.players}/${t.maxPlayers}</p>
            <p>Статус: ${this.getTournamentStatusText(t.status)}</p>
            <button class="btn outline btn-block" onclick="joinTournament('${t.id}')">
              Приєднатися
            </button>
          </div>
        `).join('');
      })
      .catch(() => {
        document.getElementById('tournaments-list').innerHTML = 
          '<p>Помилка завантаження турнірів</p>';
      });
  },
  
  getTournamentStatusText(status) {
    const statuses = {
      waiting: 'Очікування гравців',
      active: 'Активний',
      finished: 'Завершений'
    };
    return statuses[status] || status;
  },
  
  saveSettings() {
    const settings = {
      theme: document.body.classList.contains('light') ? 'light' : 'dark',
      soundEnabled: GameState.soundEnabled,
      musicEnabled: GameState.musicEnabled,
      animationsEnabled: GameState.animationsEnabled
    };
    localStorage.setItem('pokerIrysSettings', JSON.stringify(settings));
  },
  
  loadSettings() {
    try {
      const settings = JSON.parse(localStorage.getItem('pokerIrysSettings') || '{}');
      
      if (settings.theme === 'light') {
        document.body.classList.add('light');
        themeToggleInput.checked = true;
      }
      
      GameState.soundEnabled = settings.soundEnabled !== false;
      GameState.musicEnabled = settings.musicEnabled !== false;
      GameState.animationsEnabled = settings.animationsEnabled !== false;
      
    } catch (e) {
      console.debug('Failed to load settings:', e);
    }
  },
  
  showLoading(show = true) {
    loadingScreen.style.display = show ? 'flex' : 'none';
  },
  
  updateGamePhase(phase, pot = 0) {
    GameState.gamePhase = phase;
    GameState.pot = pot;
    
    if (gamePhaseEl) {
      const phaseTexts = {
        waiting: 'Очікування гравців...',
        preflop: 'Префлоп',
        flop: 'Флоп',
        turn: 'Терн',
        river: 'Рівер',
        showdown: 'Розкриття карт'
      };
      
      if (gamePhaseEl) {
        const phaseTextEl = gamePhaseEl.querySelector('.phase-text');
        if (phaseTextEl) {
          phaseTextEl.textContent = phaseTexts[phase] || phase;
        }
      }
    }
    
    if (potAmountEl) {
      potAmountEl.textContent = formatChips(pot);
    }
  },
  
  updatePlayerStats(chips, level = 1) {
    if (playerChips) {
      playerChips.textContent = `💰 ${formatChips(chips)}`;
    }
    if (playerLevel) {
      playerLevel.textContent = `⭐ ${level}`;
    }
  }
};

// Enhanced Toast System
const ToastManager = {
  show(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast ${type} slide-up`;
    toast.textContent = message;
    
    toasts.appendChild(toast);
    
    // Auto remove
    setTimeout(() => {
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
    
    // Play notification sound
    if (type === 'success') {
      AudioManager.play('achievement', 0.5);
    } else if (type === 'error') {
      AudioManager.play('notification', 0.3);
    }
  },
  
  success(message, duration) {
    this.show(message, 'success', duration);
  },
  
  error(message, duration) {
    this.show(message, 'error', duration);
  },
  
  warning(message, duration) {
    this.show(message, 'warning', duration);
  }
};

// Global functions for HTML onclick handlers
window.closeModal = () => UIManager.closeModal();
window.toast = (message, type, duration) => ToastManager.show(message, type, duration);
window.formatChips = formatChips;

window.joinTournament = (tournamentId) => {
  socket.emit('joinTournament', { tournamentId });
  UIManager.closeModal();
};

window.createTournament = () => {
  const name = document.getElementById('tournament-name').value;
  const buyIn = parseInt(document.getElementById('tournament-buyin').value);
  const maxPlayers = parseInt(document.getElementById('tournament-maxplayers').value);
  
  if (!name.trim()) {
    ToastManager.error('Введіть назву турніру');
    return;
  }
  
  fetch('/api/tournament/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, buyIn, maxPlayers })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      ToastManager.success('Турнір створено!');
      UIManager.closeModal();
    }
  })
  .catch(() => ToastManager.error('Помилка створення турніру'));
};

window.copyNetworkAddress = async () => {
  try {
    const host = window.location.hostname;
    const port = window.location.port || '3000';
    const address = `http://${host}:${port}`;
    
    await navigator.clipboard.writeText(address);
    ToastManager.success('Мережева адреса скопійована!');
  } catch (err) {
    // Fallback for browsers that don't support clipboard API
    const host = window.location.hostname;
    const port = window.location.port || '3000';
    const address = `http://${host}:${port}`;
    ToastManager.warning(`Скопіюйте адресу вручну: ${address}`);
  }
};

// Update network address in settings
async function updateNetworkAddress() {
  const networkAddressEl = document.getElementById('network-address');
  if (networkAddressEl) {
    try {
      const response = await fetch('/api/network');
      const data = await response.json();
      networkAddressEl.textContent = data.address;
    } catch (err) {
      // Fallback to current location
      const host = window.location.hostname;
      const port = window.location.port || '3000';
      networkAddressEl.textContent = `http://${host}:${port}`;
    }
  }
}

// Initialize UI
UIManager.init();
// Update network address on load
updateNetworkAddress();

// Register
registerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nickname = nicknameInput.value.trim() || `Гравець-${Math.floor(Math.random()*1000)}`;
  socket.emit('register', { nickname });
  toast(`Ласкаво просимо, ${nickname}!`);
  window.myNickname = nickname;
});

socket.on('registered', (payload) => {
  // enable bgm after user gesture
  safePlay(AudioManager.bgm, 0.4);
  if (payload && payload.id) window.myPlayerId = payload.id;
  if (payload && payload.nickname && !window.myNickname) window.myNickname = payload.nickname;
});

// Rooms
joinRoomBtn.addEventListener('click', () => {
  const code = (roomCodeInput.value || '').trim();
  if (!code) { toast('Введіть код кімнати'); return; }
  // ensure registered before join
  if (!window.myNickname || !window.myNickname.trim()) {
    const temp = nicknameInput.value.trim();
    if (!temp) { toast('Спочатку введіть нік у формі реєстрації'); return; }
    socket.emit('register', { nickname: temp });
    window.myNickname = temp;
  }
  socket.emit('joinRoom', { roomCode: code });
  const url = new URL(location.href);
  url.searchParams.set('room', code.toUpperCase());
  history.replaceState(null, '', url.toString());
  if (roomBadge) roomBadge.textContent = `ROOM ${code.toUpperCase()}`;
});

createRoomBtn.addEventListener('click', () => {
  socket.emit('createRoom', {});
});

btnCreateRoomIntro?.addEventListener('click', () => {
  // ensure registered before creating room
  if (!window.myNickname || !window.myNickname.trim()) {
    const temp = nicknameInput.value.trim() || `Гравець-${Math.floor(Math.random()*1000)}`;
    socket.emit('register', { nickname: temp });
    window.myNickname = temp;
  }
  socket.emit('createRoom', {});
});

// Bot control event listeners
let addingBots = false;

addEasyBotsBtn?.addEventListener('click', () => {
  if (addingBots) {
    ToastManager.warning('Зачекайте, боти додаються...');
    return;
  }
  addingBots = true;
  const count = parseInt(botCountSelect?.value || 3);
  console.log('Adding easy bots:', { count, difficulty: 'easy' });
  socket.emit('addBots', { count, difficulty: 'easy' });
  setTimeout(() => { addingBots = false; }, 2000);
});

addMediumBotsBtn?.addEventListener('click', () => {
  if (addingBots) {
    ToastManager.warning('Зачекайте, боти додаються...');
    return;
  }
  addingBots = true;
  const count = parseInt(botCountSelect?.value || 3);
  console.log('Adding medium bots:', { count, difficulty: 'medium' });
  socket.emit('addBots', { count, difficulty: 'medium' });
  setTimeout(() => { addingBots = false; }, 2000);
});

addHardBotsBtn?.addEventListener('click', () => {
  if (addingBots) {
    ToastManager.warning('Зачекайте, боти додаються...');
    return;
  }
  addingBots = true;
  const count = parseInt(botCountSelect?.value || 3);
  console.log('Adding hard bots:', { count, difficulty: 'hard' });
  socket.emit('addBots', { count, difficulty: 'hard' });
  setTimeout(() => { addingBots = false; }, 2000);
});

// Invite functionality
inviteBtn?.addEventListener('click', async () => {
  try {
    const url = location.href;
    await navigator.clipboard.writeText(url);
    ToastManager.success('Посилання скопійовано в буфер обміну!');
  } catch (err) {
    // Fallback for browsers that don't support clipboard API
    ToastManager.warning('Скопіюйте посилання вручну: ' + location.href);
  }
});

socket.on('roomCreated', ({ roomCode }) => {
  roomCodeInput.value = roomCode;
  toast(`Кімната створена: ${roomCode}`);
  const url = new URL(location.href);
  url.searchParams.set('room', roomCode);
  history.replaceState(null, '', url.toString());
  if (roomBadge) roomBadge.textContent = `ROOM ${roomCode}`;
});

socket.on('roomState', (state) => {
  renderLeaderboard();
  updateSeatHighlights(state.players || []);
  renderNameTags(state.players || []);
  if (playersList) renderPlayersPanel(state);
  if (statusbar) updateStatusbar(state);
});

socket.on('gameStarted', (data) => {
  GameState.gameStarted = true;
  if (data && data.message) {
    toast(data.message);
    setStatus(`${data.message} • Гравців: ${data.players} • Ботів: ${data.bots || 0}`);
  } else {
    toast('Гра розпочалась!');
    setStatus('Гра розпочалась!');
  }
  
  // Hide tutorial if it was showing
  const tutorialOverlay = document.querySelector('.tutorial-overlay');
  if (tutorialOverlay) {
    tutorialOverlay.style.display = 'none';
  }
  
  // Focus on game table
  if (camera) {
    camera.position.set(0, 15, 25);
    camera.lookAt(0, 0, 0);
  }
});

socket.on('chat', (entry) => {
  const div = document.createElement('div');
  div.className = 'msg';
  const d = new Date(entry.ts);
  div.textContent = `[${d.toLocaleTimeString()}] ${entry.nickname}: ${entry.message}`;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
});

chatSend.addEventListener('click', sendChat);
chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
function sendChat() {
  const msg = chatInput.value.trim();
  if (!msg) return;
  socket.emit('chat', { message: msg });
  chatInput.value = '';
}

// Table controls
document.querySelector('.controls').addEventListener('click', (e) => {
  if (e.target.matches('button[data-action]')) {
    const action = e.target.getAttribute('data-action');
    socket.emit('tableAction', { action, amount: action === 'raise' ? 50 : 0 });
    if (action === 'raise' || action === 'call' || action === 'check') spawnChips();
    if (statusbar) setStatus(`Хід: ${action.toUpperCase()}`);
  }
});

// Reactions UI
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-emoji]');
  if (!btn) return;
  const emoji = btn.getAttribute('data-emoji');
  socket.emit('reaction', { emoji });
});

socket.on('tableAction', ({ action, from, amount, isBot }) => {
  const actionText = amount > 0 ? `${action} (${amount})` : action;
  const botIcon = isBot ? '🤖 ' : '';
  toast(`${botIcon}${from}: ${actionText}`);
  if (statusbar) setStatus(`${botIcon}${from}: ${actionText}`);
  
  // Visual effect for bot actions
  if (isBot) {
    // Add subtle glow effect
    document.body.style.boxShadow = 'inset 0 0 20px rgba(22, 224, 194, 0.2)';
    setTimeout(() => {
      document.body.style.boxShadow = '';
    }, 500);
  }
});

socket.on('reaction', ({ seat, emoji }) => {
  // spawn floating emoji above seat
  const angle = (seat / 10) * Math.PI * 2;
  const r = 9.2;
  const pos = new THREE.Vector3(Math.cos(angle) * r, 1.5, Math.sin(angle) * r);
  const div = document.createElement('div');
  div.textContent = emoji;
  div.style.position = 'absolute';
  div.style.left = '50%';
  div.style.top = '50%';
  div.style.transform = 'translate(-50%, -50%)';
  const overlay = document.getElementById('overlay-layer');
  overlay.appendChild(div);
  // simple screen-space projection
  const v = pos.clone().project(camera);
  const x = (v.x * 0.5 + 0.5) * overlay.clientWidth;
  const y = (-v.y * 0.5 + 0.5) * overlay.clientHeight;
  div.style.left = `${x}px`;
  div.style.top = `${y}px`;
  div.animate([{ transform: `translate(-50%, -50%) translateY(0px)`, opacity: 1 }, { transform: `translate(-50%, -50%) translateY(-40px)`, opacity: 0 }], { duration: 1000, easing: 'ease' }).onfinish = () => div.remove();
});

// Win/Lose
socket.on('playerWin', ({ nickname, chips }) => {
  toast(`${nickname} виграв! +${chips}`);
  spawnCoinBurst();
  safePlay(AudioManager.sfxWin);
});

socket.on('playerLose', ({ nickname }) => {
  toast(`${nickname} програв`);
  // subtle dim flash
  document.body.animate([
    { filter: 'brightness(1)' },
    { filter: 'brightness(0.7)' },
    { filter: 'brightness(1)' }
  ], { duration: 600, easing: 'ease' });
  safePlay(AudioManager.sfxLose);
});

socket.on('playerFold', ({ seat, nickname, isBot }) => {
  const botIcon = isBot ? '🤖 ' : '';
  toast(`${botIcon}${nickname} скинув карти`);
  foldAnimation(seat);
});

// Fold animation helper
function foldAnimation(seatIndex) {
  const angle = (seatIndex / 10) * Math.PI * 2;
  const r = 9.2;
  const target = new THREE.Vector3(Math.cos(angle) * r, 0.61, Math.sin(angle) * r);
  for (let i = 0; i < 3; i++) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.4), cardMaterial);
    card.rotation.x = -Math.PI / 2;
    const tx = target.x + (Math.random() - 0.5) * 0.5;
    const tz = target.z + (Math.random() - 0.5) * 0.5;
    card.position.set(tx, 0.61, tz);
    // slide off table
    const out = new THREE.Vector3(tx * 1.3, 0.4, tz * 1.3);
    card.userData.target = out;
    tableItems.add(card);
  }
}

// Intro actions
btnStart.addEventListener('click', () => closeIntro());
btnJoinTeam.addEventListener('click', () => {
  toast('Заявка до команди відправлена (демо)');
  closeIntro();
});

function closeIntro() {
  intro.animate([
    { opacity: 1 }, { opacity: 0 }
  ], { duration: 600, easing: 'ease' }).onfinish = () => {
    intro.style.display = 'none';
    safePlay(AudioManager.bgm, 0.4);
    dealCards(8);
    spawnChips();
  };
}

// Leaderboard
async function renderLeaderboard() {
  try {
    const res = await fetch('/api/leaderboard');
    const data = await res.json();
    leaderboardEl.innerHTML = data.map((e, i) => `<span>#${i+1} ${e.nickname} (${e.wins})</span>`).join(' ');
  } catch {}
}
renderLeaderboard();
setInterval(renderLeaderboard, 5000);

// Prefill room from URL
(() => {
  const url = new URL(location.href);
  const r = url.searchParams.get('room');
  if (r) roomCodeInput.value = r.toUpperCase();
  if (r && roomBadge) roomBadge.textContent = `ROOM ${r.toUpperCase()}`;
  // auto-register guest if not provided yet for smoother join
  if (!window.myNickname) {
    const guess = nicknameInput.value.trim() || `Гравець-${Math.floor(Math.random()*1000)}`;
    window.myNickname = guess;
    socket.emit('register', { nickname: guess });
  }
})();

function renderPlayersPanel(state) {
  const players = state.players || [];
  const readyCount = state.readyCount || 0;
  const total = state.totalPlayers || players.length;
  const botsCount = state.botsCount || 0;
  
  if (playersList) {
    playersList.innerHTML = players.map((p) => {
      const me = window.myNickname && p.nickname === window.myNickname;
      const dot = p.ready ? '🟢' : '⚪';
      const botIcon = p.isBot ? '🤖' : '';
      const difficultyBadge = p.isBot && p.difficulty ? `<span style="background: ${getDifficultyColor(p.difficulty)}; color: white; padding: 1px 4px; border-radius: 3px; font-size: 0.7em; margin-left: 4px;">${p.difficulty.toUpperCase()}</span>` : '';
      
      return `<div style="display:flex;align-items:center;gap:6px;margin:4px 0;${me?'color:#16e0c2;':''}">${dot} <span style=\"opacity:.8\">#${p.seat}</span> ${botIcon}<strong>${p.nickname}</strong>${difficultyBadge} <span style=\"opacity:.6\">(${p.state||'waiting'})</span></div>`;
    }).join('');
  }
  setStatus(`Готові: ${readyCount}/${total} • Боти: ${botsCount}`);
}

function getDifficultyColor(difficulty) {
  switch(difficulty) {
    case 'easy': return '#4CAF50';
    case 'medium': return '#FF9800';
    case 'hard': return '#F44336';
    default: return '#9E9E9E';
  }
}

function updateStatusbar(state) {
  const me = (state.players||[]).find(p => p.nickname === window.myNickname);
  const mine = me ? `Ви: ${me.nickname} • місце ${me.seat} • ${me.ready ? 'готовий' : 'очікує'}` : '—';
  setStatus(mine);
}

function setStatus(text) {
  if (!statusbar) return;
  statusbar.textContent = `Статус: ${text}`;
}

if (toggleReadyBtn) {
  toggleReadyBtn.addEventListener('click', () => {
    const wantReady = toggleReadyBtn.textContent === 'Готовий';
    socket.emit('setReady', { ready: wantReady });
  });
}

// Helper
function toast(text) {
  const div = document.createElement('div');
  div.className = 'toast';
  div.textContent = text;
  toasts.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

function safePlay(audio, volume = 1) {
  if (!audio) return;
  audio.volume = volume;
  const p = audio.play();
  if (p && p.catch) p.catch(() => {});
}

// Accessories placement
addAccessoryBtn.addEventListener('click', () => {
  const type = accessoryType.value;
  const seatIndex = parseInt(accessorySeat.value, 10) || 0;
  const angle = (seatIndex / 10) * Math.PI * 2;
  const r = 9.2;
  const base = new THREE.Vector3(Math.cos(angle) * r, 0.6, Math.sin(angle) * r);

  let mesh;
  if (type === 'hat') {
    mesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.6, 0.8, 24),
      new THREE.MeshStandardMaterial({ color: 0x16e0c2, metalness: 0.6, roughness: 0.3, emissive: 0x083a33, emissiveIntensity: 0.2 })
    );
    mesh.position.copy(base).add(new THREE.Vector3(0, 1.0, 0));
  } else if (type === 'glasses') {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0.8, roughness: 0.2 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x8ad6ff, transparent: true, opacity: 0.4 });
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 12, 24), frameMat);
    const ringR = ringL.clone();
    ringL.position.x = -0.28; ringR.position.x = 0.28;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), frameMat);
    const lensL = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), lensMat);
    const lensR = lensL.clone();
    lensL.position.z = -0.02; lensR.position.z = -0.02; lensL.position.x = -0.28; lensR.position.x = 0.28;
    g.add(ringL, ringR, bridge, lensL, lensR);
    g.position.copy(base).add(new THREE.Vector3(0, 0.95, 0));
    g.rotation.y = Math.PI; // rotate to face table
    mesh = g;
  } else {
    mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.08, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x0b0f12, metalness: 0.5, roughness: 0.4 })
    );
    mesh.position.copy(base).add(new THREE.Vector3(0, 0.88, 0));
  }
  accessoriesGroup.add(mesh);
  // float animation
  const y0 = mesh.position.y;
  mesh.userData.t0 = performance.now();
  const anim = () => {
    if (!mesh.parent) return;
    const t = (performance.now() - mesh.userData.t0) / 1000;
    mesh.position.y = y0 + Math.sin(t * 2) * 0.04;
    requestAnimationFrame(anim);
  };
  anim();
});

// Enhanced Socket Events System
socket.on('connect', () => {
  console.log('Connected to server');
  connectionStatus.textContent = 'Підключено';
  connectionStatus.className = 'status online';
  UIManager.showLoading(false);
  ToastManager.success('Підключено до сервера!');
  
  // Request player data
  socket.emit('requestPlayerData');
});

socket.on('disconnect', () => {
  console.log('Disconnected from server');
  connectionStatus.textContent = 'Відключено';
  connectionStatus.className = 'status offline';
  UIManager.showLoading(true);
  ToastManager.error('З\'єднання втрачено');
});

socket.on('reconnect', () => {
  ToastManager.success('З\'єднання відновлено!');
  socket.emit('requestPlayerData');
});

// Game state events
socket.on('gameState', (state) => {
  console.log('Received game state:', state);
  GameState.updateFromServer(state);
  
  // Update UI
  UIManager.updateGamePhase(state.phase, state.pot);
  
  // Update player positions
  updatePlayerPositions(state.players);
  
  // Update community cards
  if (state.communityCards && state.communityCards.length > 0) {
    displayCommunityCards(state.communityCards);
  }
  
  // Update bet controls
  updateBetControls(state.currentPlayer === socket.id, state.minBet, state.maxBet);
  
  // Show hints for player turn
  if (window.hintSystem && state.currentPlayer === socket.id && GameState.tutorialEnabled) {
    setTimeout(() => {
      if (GameState.playerCards.length > 0 && window.handAnalyzer) {
        const analysis = window.handAnalyzer.analyzeHand(
          GameState.playerCards, 
          GameState.communityCards || []
        );
        
        let turnHint = `Ваш хід! ${analysis.advice}`;
        
        // Add specific action suggestions
        if (analysis.strength > 0.7) {
          turnHint += '\n\n💪 Сильна рука - варто піднімати ставку!';
        } else if (analysis.strength > 0.4) {
          turnHint += '\n\n🤔 Середня рука - залежить від ситуації.';
        } else {
          turnHint += '\n\n⚠️ Слабка рука - можливо варто скинути карти.';
        }
        
        window.hintSystem.showCustomHint(turnHint, 'player-turn', 'high');
      }
    }, 500);
  }
});

socket.on('dealCards', (data) => {
  console.log('Cards dealt:', data);
  AudioManager.play('deal');
  
  if (data.playerCards) {
    displayPlayerCards(data.playerCards);
    GameState.playerCards = data.playerCards;
    GameState.cardsDealt = true;
    
    // Tutorial hint for first cards
    if (window.hintSystem && GameState.tutorialEnabled) {
      setTimeout(() => {
        window.hintSystem.showCustomHint('Ви отримали карти! Проаналізуйте їх силу і вирішіть свою стратегію.', 'cards-received');
        
        // Show hand analysis if available
        if (window.handAnalyzer && data.playerCards.length === 2) {
          const analysis = window.handAnalyzer.analyzeHand(data.playerCards, []);
          window.hintSystem.showHandAnalysis(analysis);
        }
      }, 1000);
    }
  }
  
  // Animate dealing
  dealCards(data.playerPositions || []);
});

socket.on('communityCards', (cards) => {
  console.log('Community cards:', cards);
  AudioManager.play('flop');
  displayCommunityCards(cards);
  
  GameState.communityCards = cards;
  
  // Contextual hints based on phase
  if (window.hintSystem && GameState.tutorialEnabled) {
    let phaseHint = '';
    if (cards.length === 3) {
      phaseHint = 'Флоп - перші 3 спільні карти. Переоцініть силу своєї руки!';
    } else if (cards.length === 4) {
      phaseHint = 'Терн - 4-а спільна карта. Можливо час для агресивної гри?';
    } else if (cards.length === 5) {
      phaseHint = 'Рівер - остання спільна карта. Фінальна можливість покращити руку!';
    }
    
    if (phaseHint && window.handAnalyzer && GameState.playerCards.length > 0) {
      const analysis = window.handAnalyzer.analyzeHand(GameState.playerCards, cards);
      window.hintSystem.showCustomHint(`${phaseHint}\n\n${analysis.advice}`, `community-cards-${cards.length}`);
    }
  }
});

socket.on('playerAction', (data) => {
  console.log('Player action:', data);
  
  const actionTexts = {
    fold: 'пас',
    call: 'колл',
    raise: 'рейз',
    check: 'чек',
    allIn: 'все включено'
  };
  
  const actionText = actionTexts[data.action] || data.action;
  ToastManager.show(`${data.playerName} ${actionText} ${data.amount ? formatChips(data.amount) : ''}`, 'info', 2000);
  
  // Play action sound
  const sounds = {
    fold: 'fold',
    call: 'bet',
    raise: 'raise',
    check: 'check',
    allIn: 'allin'
  };
  
  if (sounds[data.action]) {
    AudioManager.play(sounds[data.action]);
  }
  
  // Update pot animation
  if (data.amount > 0) {
    animateChipsToPot(data.playerPosition, data.amount);
  }
});

socket.on('potWon', (data) => {
  console.log('Pot won:', data);
  AudioManager.play('win');
  
  ToastManager.success(`${data.winner} виграв ${formatChips(data.amount)}!`, 5000);
  
  // Animate chips to winner
  animateChipsToPlayer(data.winnerPosition, data.amount);
  
  // Create coin burst effect
  if (GameState.animationsEnabled) {
    spawnCoinBurst(data.winnerPosition || { x: 0, y: 0, z: 0 }, 20);
  }
});

socket.on('gameEnd', (data) => {
  console.log('Game ended:', data);
  
  if (data.winner) {
    ToastManager.success(`Гра завершена! Переможець: ${data.winner}`, 5000);
  }
  
  // Reset game state
  GameState.reset();
  clearTable();
});

socket.on('playerJoined', (data) => {
  console.log('Player joined:', data);
  ToastManager.show(`${data.playerName} приєднався до гри`, 'info', 2000);
  AudioManager.play('join');
  
  // Update player list
  updatePlayerList(data.players);
});

socket.on('playerLeft', (data) => {
  console.log('Player left:', data);
  ToastManager.show(`${data.playerName} покинув гру`, 'warning', 2000);
  
  // Update player list
  updatePlayerList(data.players);
});

socket.on('botsAdded', (data) => {
  console.log('Bots added details:', {
    count: data.count,
    message: data.message,
    full: data
  });
  ToastManager.success(data.message);
  
  // Reset adding flag
  addingBots = false;
  
  // Briefly highlight bot control buttons
  const botButtons = [addEasyBotsBtn, addMediumBotsBtn, addHardBotsBtn];
  botButtons.forEach(btn => {
    if (btn) {
      btn.style.boxShadow = '0 0 20px rgba(22, 224, 194, 0.5)';
      setTimeout(() => {
        btn.style.boxShadow = '';
      }, 2000);
    }
  });
});

socket.on('error', (error) => {
  console.error('Socket error details:', {
    message: error.message,
    type: error.type,
    data: error.data,
    full: error
  });
  ToastManager.error(error.message || 'Помилка сервера');
  
  // Reset adding flag in case of error
  addingBots = false;
});

socket.on('achievement', (achievement) => {
  console.log('Achievement unlocked:', achievement);
  
  GameState.achievements.push({
    ...achievement,
    unlockedAt: new Date().toISOString()
  });
  
  // Show achievement notification
  showAchievementNotification(achievement);
  AudioManager.play('achievement');
});

socket.on('tournamentUpdate', (tournament) => {
  console.log('Tournament update:', tournament);
  ToastManager.show(`Турнір: ${tournament.message}`, 'info', 3000);
});

socket.on('playerData', (data) => {
  console.log('Player data received:', data);
  GameState.playerChips = data.chips;
  GameState.playerLevel = data.level;
  GameState.achievements = data.achievements || [];
  
  UIManager.updatePlayerStats(data.chips, data.level);
});

// Enhanced Action Functions
function performAction(action, amount = 0) {
  if (!GameState.isPlayerTurn) {
    ToastManager.warning('Не ваш хід!');
    return;
  }
  
  console.log(`Performing action: ${action}`, amount);
  
  socket.emit('playerAction', {
    action,
    amount,
    roomId: GameState.roomId
  });
  
  // Disable action buttons temporarily
  document.querySelectorAll('.action-btn').forEach(btn => {
    btn.disabled = true;
  });
  
  setTimeout(() => {
    document.querySelectorAll('.action-btn').forEach(btn => {
      btn.disabled = false;
    });
  }, 1000);
}

// Helper functions for UI updates
function updatePlayerPositions(players) {
  // Clear existing player markers
  scene.children
    .filter(child => child.userData.type === 'playerMarker')
    .forEach(marker => scene.remove(marker));
  
  // Add new player markers
  players.forEach((player, index) => {
    const position = getPlayerPosition(index, players.length);
    createPlayerMarker(player, position);
  });
}

function updatePlayerList(players) {
  if (!playersList) return;
  
  playersList.innerHTML = players.map((player, index) => `
    <div class="player-item ${player.id === socket.id ? 'current' : ''}">
      <div class="player-avatar">
        <div class="avatar-img" style="background: linear-gradient(45deg, 
          hsl(${index * 50}, 70%, 60%), hsl(${index * 50 + 60}, 70%, 70%));">
          ${player.name.charAt(0).toUpperCase()}
        </div>
        ${player.isActive ? '<div class="status-indicator active"></div>' : ''}
      </div>
      <div class="player-info">
        <div class="player-name">${player.name}</div>
        <div class="player-chips">${formatChips(player.chips)}</div>
      </div>
    </div>
  `).join('');
}

function updateBetControls(isPlayerTurn, minBet, maxBet) {
  const actionBtns = document.querySelectorAll('.action-btn');
  const betControls = document.querySelector('.bet-controls');
  
  if (isPlayerTurn) {
    actionBtns.forEach(btn => btn.disabled = false);
    betControls?.classList.add('active');
    
    // Update bet slider limits
    if (betSlider) {
      betSlider.min = minBet || 0;
      betSlider.max = maxBet || GameState.playerChips;
      betSlider.value = Math.max(minBet || 0, GameState.currentBet);
      betDisplay.textContent = betSlider.value;
    }
    
    GameState.isPlayerTurn = true;
    ToastManager.show('Ваш хід!', 'info', 2000);
    
  } else {
    actionBtns.forEach(btn => btn.disabled = true);
    betControls?.classList.remove('active');
    GameState.isPlayerTurn = false;
  }
}

function displayPlayerCards(cards) {
  // Clear existing player cards
  scene.children
    .filter(child => child.userData.type === 'playerCard')
    .forEach(card => scene.remove(card));
  
  // Create new player cards
  cards.forEach((card, index) => {
    const position = {
      x: -1.5 + (index * 1.5),
      y: 0.1,
      z: 4
    };
    
    const cardMesh = createCard(card, position);
    cardMesh.userData.type = 'playerCard';
    scene.add(cardMesh);
  });
  
  // Update UI cards display
  if (playerCardsEl) {
    playerCardsEl.innerHTML = cards.map(card => `
      <div class="card">
        <div class="card-value">${card.value}</div>
        <div class="card-suit ${card.suit}">${getSuitSymbol(card.suit)}</div>
      </div>
    `).join('');
  }
}

function displayCommunityCards(cards) {
  // Clear existing community cards
  scene.children
    .filter(child => child.userData.type === 'communityCard')
    .forEach(card => scene.remove(card));
  
  // Create new community cards
  cards.forEach((card, index) => {
    const position = {
      x: -2 + (index * 1),
      y: 0.1,
      z: 0
    };
    
    const cardMesh = createCard(card, position);
    cardMesh.userData.type = 'communityCard';
    scene.add(cardMesh);
  });
  
  // Update UI community cards display
  if (communityCardsEl) {
    communityCardsEl.innerHTML = cards.map(card => `
      <div class="card">
        <div class="card-value">${card.value}</div>
        <div class="card-suit ${card.suit}">${getSuitSymbol(card.suit)}</div>
      </div>
    `).join('');
  }
}

function clearTable() {
  // Remove all game objects
  const gameObjects = scene.children.filter(child => 
    ['playerCard', 'communityCard', 'playerMarker', 'chip'].includes(child.userData.type)
  );
  
  gameObjects.forEach(obj => scene.remove(obj));
  
  // Clear UI
  if (playerCardsEl) playerCardsEl.innerHTML = '';
  if (communityCardsEl) communityCardsEl.innerHTML = '';
  if (playersList) playersList.innerHTML = '';
}

// Global action functions for HTML onclick handlers
window.fold = () => performAction('fold');
window.check = () => performAction('check');
window.call = () => performAction('call');
window.raise = () => {
  const amount = parseInt(betSlider.value);
  performAction('raise', amount);
};
window.allIn = () => performAction('allIn', GameState.playerChips);

// Achievement notification system
function showAchievementNotification(achievement) {
  const notification = document.createElement('div');
  notification.className = 'achievement-notification';
  notification.innerHTML = `
    <div class="achievement-icon">${achievement.icon}</div>
    <div class="achievement-text">
      <h4>Досягнення розблоковано!</h4>
      <p>${achievement.name}</p>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Animation
  setTimeout(() => notification.classList.add('show'), 100);
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 500);
  }, 5000);
}

// Utility functions
function getSuitSymbol(suit) {
  const symbols = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
  };
  return symbols[suit] || suit;
}

function getPlayerPosition(index, totalPlayers) {
  const angle = (index / totalPlayers) * Math.PI * 2;
  const radius = 6;
  return {
    x: Math.cos(angle) * radius,
    y: 0.5,
    z: Math.sin(angle) * radius
  };
}

function createPlayerMarker(player, position) {
  const group = new THREE.Group();
  
  // Player name tag
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#000000';
  ctx.font = '20px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(player.name, 128, 25);
  ctx.fillText(formatChips(player.chips), 128, 50);
  
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  const nameTag = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), material);
  
  nameTag.position.set(position.x, position.y + 1, position.z);
  nameTag.lookAt(camera.position);
  nameTag.userData.type = 'playerMarker';
  
  scene.add(nameTag);
}

function animateChipsToPot(fromPosition, amount) {
  if (!GameState.animationsEnabled) return;
  
  const chipCount = Math.min(amount / 100, 10); // Max 10 chips for performance
  
  for (let i = 0; i < chipCount; i++) {
    const chip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32),
      MaterialLibrary.chip
    );
    
    chip.position.copy(fromPosition);
    chip.userData = {
      targetPosition: new THREE.Vector3(0, 1, 0),
      speed: 0.02 + Math.random() * 0.01,
      type: 'chip'
    };
    
    scene.add(chip);
    
    // Remove after animation
    setTimeout(() => {
      scene.remove(chip);
    }, 2000);
  }
}

function animateChipsToPlayer(toPosition, amount) {
  if (!GameState.animationsEnabled) return;
  
  const chipCount = Math.min(amount / 100, 15); // Max 15 chips for winner
  
  for (let i = 0; i < chipCount; i++) {
    setTimeout(() => {
      const chip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32),
        MaterialLibrary.chip
      );
      
      chip.position.set(0, 1, 0); // Start at pot
      chip.userData = {
        targetPosition: toPosition,
        speed: 0.03 + Math.random() * 0.02,
        type: 'chip'
      };
      
      scene.add(chip);
      
      // Remove after animation
      setTimeout(() => {
        scene.remove(chip);
      }, 1500);
    }, i * 100);
  }
}

// Final initialization
console.log('Poker Irys v2.0 Enhanced - Initialized successfully!');
AudioManager.play('welcome', 0.3);

// Initialize tutorial and hints systems
window.tutorialManager = TutorialManager;
window.hintSystem = HintSystem;
window.handAnalyzer = HandAnalyzer;

// Initialize systems
window.hintSystem.init();
window.tutorialManager.init();

// Auto-start tutorial for new players (тільки якщо tutorial enabled)
if (GameState.tutorialEnabled && localStorage.getItem('autoTutorial') !== 'false') {
  // Чекаємо на повне завантаження DOM
  const startTutorialWhenReady = () => {
    if (document.readyState === 'complete') {
      setTimeout(() => {
        if (document.getElementById('tutorial-start-btn') && window.tutorialManager.overlay) {
          window.tutorialManager.start();
        }
      }, 1000);
    } else {
      setTimeout(startTutorialWhenReady, 100);
    }
  };
  
  setTimeout(startTutorialWhenReady, 2000);
}

// Enable hints by default
window.hintSystem.enableHints();

console.log('Tutorial and hints systems initialized!');

// Global tutorial functions for HTML onclick handlers
window.startTutorial = () => window.tutorialManager?.start();
window.skipTutorial = () => window.tutorialManager?.skip();
window.nextTutorialStep = () => window.tutorialManager?.next();
window.previousTutorialStep = () => window.tutorialManager?.previous();
window.dismissHint = () => window.hintSystem?.dismiss();



