const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const os = require('os');

const app = express();
const server = http.createServer(app);

// Enhanced CORS and Socket.IO configuration for local network
const io = new Server(server, { 
  cors: { 
    origin: '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000
});

// CORS middleware for Express
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Credentials', true);
  
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

const PORT = process.env.PORT || 3000;

// Function to get local IP address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const interface of interfaces[name]) {
      const { address, family, internal } = interface;
      if (family === 'IPv4' && !internal) {
        return address;
      }
    }
  }
  return 'localhost';
}

// Bot AI System
class PokerBot {
  constructor(name, difficulty = 'medium') {
    this.id = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.name = name;
    this.difficulty = difficulty; // 'easy', 'medium', 'hard'
    this.chips = 1000;
    this.cards = [];
    this.folded = false;
    this.allIn = false;
    this.currentBet = 0;
    this.isBot = true;
    
    // AI parameters based on difficulty
    this.aiParams = this.getAIParameters(difficulty);
  }
  
  getAIParameters(difficulty) {
    switch (difficulty) {
      case 'easy':
        return {
          aggressiveness: 0.3, // Схильність до блефу/рейзів
          tightness: 0.7,      // Схильність грати тільки з сильними картами
          patience: 0.8,       // Схильність чекати хороші карти
          bluffFreq: 0.1,      // Частота блефу
          callThreshold: 0.4,  // Мінімальна сила руки для колу
          raiseThreshold: 0.7  // Мінімальна сила руки для рейзу
        };
      case 'hard':
        return {
          aggressiveness: 0.7,
          tightness: 0.4,
          patience: 0.3,
          bluffFreq: 0.3,
          callThreshold: 0.3,
          raiseThreshold: 0.5
        };
      default: // medium
        return {
          aggressiveness: 0.5,
          tightness: 0.6,
          patience: 0.6,
          bluffFreq: 0.2,
          callThreshold: 0.35,
          raiseThreshold: 0.6
        };
    }
  }
  
  // Оцінка силі стартових карт (0-1)
  evaluateStartingHand() {
    if (this.cards.length !== 2) return 0;
    
    const card1 = this.cards[0];
    const card2 = this.cards[1];
    
    let strength = 0;
    
    // Пара
    if (card1.value === card2.value) {
      strength = Math.max(0.5, card1.value / 14 * 0.9);
    }
    // Одномастні
    else if (card1.suit === card2.suit) {
      strength = (card1.value + card2.value) / 28 * 0.7;
    }
    // Різномастні
    else {
      strength = (card1.value + card2.value) / 28 * 0.5;
    }
    
    // Бонус за високі карти
    if (card1.value >= 11 || card2.value >= 11) {
      strength += 0.1;
    }
    
    return Math.min(1, strength);
  }
  
  // Прийняття рішення бота
  makeDecision(gameState) {
    const handStrength = this.evaluateStartingHand();
    const potOdds = gameState.currentBet / Math.max(gameState.pot, 1);
    const isBluffing = Math.random() < this.aiParams.bluffFreq;
    
    // Додаємо трохи рандомності
    const randomFactor = (Math.random() - 0.5) * 0.2;
    const adjustedStrength = Math.max(0, Math.min(1, handStrength + randomFactor));
    
    // All-in якщо дуже сильна рука
    if (adjustedStrength > 0.9 && Math.random() < this.aiParams.aggressiveness) {
      return { action: 'all-in', amount: this.chips };
    }
    
    // Фолд якщо слабка рука і не блефуємо
    if (adjustedStrength < this.aiParams.callThreshold && !isBluffing) {
      return { action: 'fold' };
    }
    
    // Рейз якщо сильна рука або блефуємо
    if ((adjustedStrength > this.aiParams.raiseThreshold) || isBluffing) {
      const raiseAmount = Math.min(
        this.chips,
        gameState.currentBet * (1.5 + Math.random() * 1.5)
      );
      return { action: 'raise', amount: Math.floor(raiseAmount) };
    }
    
    // Колл
    if (gameState.currentBet <= this.chips) {
      return { action: 'call', amount: gameState.currentBet };
    }
    
    // Чек якщо можна
    if (gameState.currentBet === 0) {
      return { action: 'check' };
    }
    
    // Інакше фолд
    return { action: 'fold' };
  }
  
  static createBots(count = 3, difficulty = 'medium') {
    const botNames = [
      'AIlex', 'RoboMax', 'CyberAnna', 'TechTom', 'DigitalDan', 
      'SmartSara', 'AutoAlex', 'BotBob', 'ElectroEva', 'MegaMike',
      'DataDave', 'LogicLisa', 'AlgoAnn', 'CodeCarl', 'ByteBeth'
    ];
    
    const bots = [];
    for (let i = 0; i < count; i++) {
      const name = botNames[Math.floor(Math.random() * botNames.length)];
      bots.push(new PokerBot(name, difficulty));
    }
    
    return bots;
  }
}

// Enhanced game logic
class PokerEngine {
  static SUITS = ['♠', '♥', '♦', '♣'];
  static RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  
  static createDeck() {
    const deck = [];
    for (const suit of this.SUITS) {
      for (const rank of this.RANKS) {
        deck.push({ suit, rank, value: this.getCardValue(rank) });
      }
    }
    return this.shuffleDeck(deck);
  }
  
  static getCardValue(rank) {
    if (rank === 'A') return 14;
    if (rank === 'K') return 13;
    if (rank === 'Q') return 12;
    if (rank === 'J') return 11;
    return parseInt(rank);
  }
  
  static shuffleDeck(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }
  
  static evaluateHand(cards) {
    if (cards.length < 5) return { rank: 0, description: 'Invalid hand' };
    
    const sorted = [...cards].sort((a, b) => b.value - a.value);
    const isFlush = cards.every(card => card.suit === cards[0].suit);
    const isStraight = this.checkStraight(sorted);
    const counts = this.getCardCounts(sorted);
    
    if (isFlush && isStraight) {
      if (sorted[0].value === 14 && sorted[1].value === 13) {
        return { rank: 9, description: 'Роял-флеш', cards: sorted };
      }
      return { rank: 8, description: 'Стрейт-флеш', cards: sorted };
    }
    
    if (counts.four) return { rank: 7, description: 'Каре', cards: sorted };
    if (counts.three && counts.two) return { rank: 6, description: 'Фул-хаус', cards: sorted };
    if (isFlush) return { rank: 5, description: 'Флеш', cards: sorted };
    if (isStraight) return { rank: 4, description: 'Стрейт', cards: sorted };
    if (counts.three) return { rank: 3, description: 'Трійка', cards: sorted };
    if (counts.pairs === 2) return { rank: 2, description: 'Дві пари', cards: sorted };
    if (counts.pairs === 1) return { rank: 1, description: 'Пара', cards: sorted };
    
    return { rank: 0, description: 'Старша карта', cards: sorted };
  }
  
  static checkStraight(cards) {
    for (let i = 0; i < cards.length - 1; i++) {
      if (cards[i].value - cards[i + 1].value !== 1) {
        // Check for A-2-3-4-5 straight
        if (i === 0 && cards[0].value === 14 && cards[1].value === 5) continue;
        return false;
      }
    }
    return true;
  }
  
  static getCardCounts(cards) {
    const counts = {};
    cards.forEach(card => {
      counts[card.value] = (counts[card.value] || 0) + 1;
    });
    
    const values = Object.values(counts);
    return {
      four: values.includes(4),
      three: values.includes(3),
      two: values.includes(2),
      pairs: values.filter(v => v === 2).length
    };
  }
}

class Tournament {
  constructor(id, name, buyIn, maxPlayers) {
    this.id = id;
    this.name = name;
    this.buyIn = buyIn;
    this.maxPlayers = maxPlayers;
    this.players = [];
    this.status = 'waiting'; // waiting, active, finished
    this.rounds = [];
    this.createdAt = Date.now();
  }
  
  addPlayer(player) {
    if (this.players.length >= this.maxPlayers) return false;
    this.players.push({
      ...player,
      chips: this.buyIn * 100,
      eliminated: false
    });
    return true;
  }
  
  start() {
    if (this.players.length < 2) return false;
    this.status = 'active';
    this.rounds.push({
      level: 1,
      smallBlind: 10,
      bigBlind: 20,
      ante: 0,
      duration: 600000 // 10 minutes
    });
    return true;
  }
}

// Enhanced storage
const rooms = new Map();
const tournaments = new Map();
const achievements = new Map(); // playerId -> achievements[]
const statistics = new Map(); // playerId -> stats
const sessions = new Map(); // sessionId -> playerData

const leaderboard = []; // { nickname, wins, chips, tournaments, achievements }

// Enhanced room structure
function createRoom(code) {
  return {
    players: new Map(),
    bots: new Map(), // Add bots map
    chat: [],
    settings: { 
      maxPlayers: 10,
      gameType: 'texas-holdem',
      blinds: { small: 5, big: 10 },
      buyIn: 1000,
      tournament: false
    },
    gameState: {
      phase: 'waiting', // waiting, preflop, flop, turn, river, showdown
      deck: null,
      communityCards: [],
      pot: 0,
      currentPlayer: null,
      dealer: 0,
      round: 0
    },
    spectators: new Set(),
    createdAt: Date.now(),
    lastActivity: Date.now()
  };
}

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Network test page route
app.get('/network-test', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'network-test.html'));
});

// Enhanced API endpoints
app.get('/api/leaderboard', (req, res) => {
  const enhanced = leaderboard
    .slice(0, 50)
    .map(player => ({
      ...player,
      winRate: player.games > 0 ? (player.wins / player.games * 100).toFixed(1) : '0.0',
      avgChips: player.games > 0 ? Math.round(player.totalChips / player.games) : 0
    }));
  res.json(enhanced);
});

app.get('/api/tournaments', (req, res) => {
  const tournamentList = Array.from(tournaments.values()).map(t => ({
    id: t.id,
    name: t.name,
    buyIn: t.buyIn,
    players: t.players.length,
    maxPlayers: t.maxPlayers,
    status: t.status,
    createdAt: t.createdAt
  }));
  res.json(tournamentList);
});

app.post('/api/tournament/create', (req, res) => {
  const { name, buyIn, maxPlayers } = req.body;
  const id = crypto.randomBytes(8).toString('hex');
  const tournament = new Tournament(id, name, buyIn, maxPlayers);
  tournaments.set(id, tournament);
  res.json({ success: true, tournamentId: id });
});

app.get('/api/achievements/:playerId', (req, res) => {
  const playerId = req.params.playerId;
  const playerAchievements = achievements.get(playerId) || [];
  res.json(playerAchievements);
});

app.get('/api/statistics/:playerId', (req, res) => {
  const playerId = req.params.playerId;
  const stats = statistics.get(playerId) || {
    gamesPlayed: 0,
    gamesWon: 0,
    totalChips: 0,
    biggestWin: 0,
    handsPlayed: 0,
    bestHand: null,
    playtime: 0
  };
  res.json(stats);
});

// Network info endpoint
app.get('/api/network', (req, res) => {
  res.json({
    ip: getLocalIP(),
    port: PORT,
    address: `http://${getLocalIP()}:${PORT}`,
    timestamp: Date.now()
  });
});

// Favicon fallback
app.get('/favicon.ico', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'favicon.svg'));
});

// Enhanced sounds endpoint with dynamic generation
app.all('/sounds/:name', (req, res, next) => {
  const candidate = path.join(__dirname, 'public', 'sounds', req.params.name);
  res.sendFile(candidate, (err) => {
    if (err) {
      // Generate placeholder audio response for missing sounds
      res.status(204).end();
    }
  });
});

// Helper functions
function updatePlayerStats(playerId, update) {
  const current = statistics.get(playerId) || {
    gamesPlayed: 0, gamesWon: 0, totalChips: 0, biggestWin: 0,
    handsPlayed: 0, bestHand: null, playtime: 0
  };
  statistics.set(playerId, { ...current, ...update });
}

function checkAchievements(playerId, action, data = {}) {
  if (!achievements.has(playerId)) {
    achievements.set(playerId, []);
  }
  
  const playerAchievements = achievements.get(playerId);
  const stats = statistics.get(playerId) || {};
  
  const newAchievements = [];
  
  // Achievement logic
  if (action === 'win' && data.chips > 1000 && !playerAchievements.some(a => a.id === 'big_winner')) {
    newAchievements.push({
      id: 'big_winner',
      name: 'Великий переможець',
      description: 'Виграйте більше 1000 фішок за одну гру',
      icon: '🏆',
      unlockedAt: Date.now()
    });
  }
  
  if (stats.gamesPlayed >= 10 && !playerAchievements.some(a => a.id === 'veteran')) {
    newAchievements.push({
      id: 'veteran',
      name: 'Ветеран',
      description: 'Зіграйте 10 ігор',
      icon: '🎖️',
      unlockedAt: Date.now()
    });
  }
  
  if (data.handRank >= 8 && !playerAchievements.some(a => a.id === 'royal_flush')) {
    newAchievements.push({
      id: 'royal_flush',
      name: 'Королівський флеш',
      description: 'Отримайте роял-флеш або стрейт-флеш',
      icon: '👑',
      unlockedAt: Date.now()
    });
  }
  
  playerAchievements.push(...newAchievements);
  return newAchievements;
}

function cleanupInactiveRooms() {
  const now = Date.now();
  const INACTIVE_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  
  for (const [code, room] of rooms.entries()) {
    if (now - room.lastActivity > INACTIVE_TIMEOUT && room.players.size === 0) {
      rooms.delete(code);
      console.log(`Cleaned up inactive room: ${code}`);
    }
  }
}

// Cleanup interval
setInterval(cleanupInactiveRooms, 5 * 60 * 1000); // every 5 minutes

app.get('/api/leaderboard', (req, res) => {
  const enhanced = leaderboard
    .slice(0, 50)
    .map(player => ({
      ...player,
      winRate: player.games > 0 ? (player.wins / player.games * 100).toFixed(1) : '0.0',
      avgChips: player.games > 0 ? Math.round(player.totalChips / player.games) : 0
    }));
  res.json(enhanced);
});

io.on('connection', (socket) => {
  let currentRoom = null;
  let playerInfo = { 
    id: socket.id, 
    nickname: 'Guest', 
    avatar: null, 
    chips: 1000, 
    seat: null, 
    ready: false, 
    state: 'waiting',
    cards: [],
    bet: 0,
    totalBet: 0,
    folded: false,
    allIn: false,
    sessionStart: Date.now()
  };
  
  let playerSession = crypto.randomBytes(16).toString('hex');
  sessions.set(playerSession, playerInfo);

  socket.on('register', ({ nickname, email, avatar }) => {
    if (typeof nickname === 'string' && nickname.trim()) {
      playerInfo.nickname = nickname.trim().slice(0, 20);
      playerInfo.email = email?.slice(0, 100) || null;
      playerInfo.avatar = avatar?.slice(0, 200) || null;
      
      // Initialize player statistics if not exists
      if (!statistics.has(socket.id)) {
        updatePlayerStats(socket.id, {
          gamesPlayed: 0, gamesWon: 0, totalChips: 0, biggestWin: 0,
          handsPlayed: 0, bestHand: null, playtime: 0
        });
      }
    }
    
    socket.emit('registered', { 
      id: socket.id, 
      nickname: playerInfo.nickname,
      session: playerSession,
      achievements: achievements.get(socket.id) || [],
      statistics: statistics.get(socket.id) || {}
    });
    
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      room.lastActivity = Date.now();
      io.to(currentRoom).emit('roomState', serializeRoom(room));
    }
  });

  socket.on('createRoom', ({ roomCode, settings = {} }) => {
    const code = (roomCode || Math.random().toString(36).slice(2, 8)).toUpperCase();
    if (!rooms.has(code)) {
      const room = createRoom(code);
      room.settings = { ...room.settings, ...settings };
      rooms.set(code, room);
    }
    socket.emit('roomCreated', { roomCode: code });
  });

  socket.on('joinRoom', ({ roomCode, spectate = false }) => {
    if (!roomCode) return;
    const code = roomCode.toUpperCase();
    
    if (!rooms.has(code)) {
      const room = createRoom(code);
      rooms.set(code, room);
    }
    
    const room = rooms.get(code);
    room.lastActivity = Date.now();
    
    // Leave previous room
    if (currentRoom && rooms.has(currentRoom)) {
      const oldRoom = rooms.get(currentRoom);
      oldRoom.players.delete(socket.id);
      oldRoom.spectators.delete(socket.id);
      socket.leave(currentRoom);
      io.to(currentRoom).emit('roomState', serializeRoom(oldRoom));
      if (oldRoom.players.size === 0 && oldRoom.spectators.size === 0) {
        rooms.delete(currentRoom);
      }
    }
    
    currentRoom = code;
    socket.join(code);
    
    if (spectate) {
      room.spectators.add(socket.id);
      socket.emit('joinedAsSpectator', { roomCode: code });
    } else {
      if (room.players.size >= room.settings.maxPlayers) {
        socket.emit('roomFull');
        return;
      }
      
      // Assign seat
      const occupiedSeats = new Set(Array.from(room.players.values()).map(p => p.seat));
      let seat = 0;
      while (occupiedSeats.has(seat) && seat < room.settings.maxPlayers) seat += 1;
      
      playerInfo.seat = seat < room.settings.maxPlayers ? seat : null;
      playerInfo.chips = room.settings.buyIn;
      playerInfo.bet = 0;
      playerInfo.totalBet = 0;
      playerInfo.folded = false;
      playerInfo.allIn = false;
      playerInfo.cards = [];
      
      room.players.set(socket.id, playerInfo);
    }
    
    io.to(code).emit('roomState', serializeRoom(room));
    socket.emit('playerCards', { cards: playerInfo.cards });
  });

  socket.on('chat', ({ message, type = 'public' }) => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    const room = rooms.get(currentRoom);
    room.lastActivity = Date.now();
    
    const entry = { 
      id: socket.id, 
      nickname: playerInfo.nickname, 
      message: String(message).slice(0, 300), 
      type,
      ts: Date.now(),
      avatar: playerInfo.avatar
    };
    room.chat.push(entry);
    
    // Keep only last 100 messages
    if (room.chat.length > 100) {
      room.chat = room.chat.slice(-100);
    }
    
    io.to(currentRoom).emit('chat', entry);
  });

  socket.on('startGame', () => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    const room = rooms.get(currentRoom);
    
    if (room.players.size < 2) {
      socket.emit('error', { message: 'Потрібно мінімум 2 гравці для початку гри' });
      return;
    }
    
    // Auto-ready all players including bots
    for (const player of room.players.values()) {
      player.ready = true;
    }
    
    const totalPlayers = room.players.size;
    const botsCount = room.bots ? room.bots.size : 0;
    
    console.log(`Starting game with ${totalPlayers} players (${botsCount} bots)`);
    startPokerGame(room);
    
    io.to(currentRoom).emit('gameStarted', {
      message: `Гра розпочалась з ${totalPlayers} гравцями!`,
      players: totalPlayers,
      bots: botsCount
    });
    io.to(currentRoom).emit('roomState', serializeRoom(room));
  });

  // Add bots to room for testing
  socket.on('addBots', ({ count = 3, difficulty = 'medium' }) => {
    if (!currentRoom || !rooms.has(currentRoom)) {
      socket.emit('error', { message: 'Не в кімнаті' });
      return;
    }
    
    const room = rooms.get(currentRoom);
    const currentBots = room.bots ? room.bots.size : 0;
    const totalPlayers = room.players.size;
    
    // Check if game is already started
    if (room.gameState.phase !== 'waiting') {
      socket.emit('error', { message: 'Неможливо додати ботів під час гри' });
      return;
    }
    
    // Check if room is full
    if (totalPlayers >= room.settings.maxPlayers) {
      socket.emit('error', { message: 'Кімната повна' });
      return;
    }
    
    // Limit bot count
    const maxBotsToAdd = Math.min(count, room.settings.maxPlayers - totalPlayers);
    if (maxBotsToAdd <= 0) {
      socket.emit('error', { message: 'Неможливо додати більше ботів' });
      return;
    }
    
    console.log(`Adding ${maxBotsToAdd} ${difficulty} bots to room ${currentRoom}`);
    
    if (!room.bots) {
      room.bots = new Map();
    }
    
    const bots = PokerBot.createBots(maxBotsToAdd, difficulty);
    let botsAdded = 0;
    
    for (const bot of bots) {
      if (room.players.size >= room.settings.maxPlayers) break;
      
      // Assign seat for bot
      const occupiedSeats = new Set(Array.from(room.players.values()).map(p => p.seat));
      let seat = 0;
      while (occupiedSeats.has(seat) && seat < room.settings.maxPlayers) seat += 1;
      
      if (seat < room.settings.maxPlayers) {
        // Add to players map
        room.players.set(bot.id, {
          id: bot.id,
          nickname: bot.name,
          seat: seat,
          chips: bot.chips,
          ready: true,
          isBot: true,
          difficulty: difficulty,
          cards: [],
          folded: false,
          allIn: false,
          bet: 0,
          totalBet: 0,
          state: 'ready',
          avatarUrl: `https://robohash.org/${bot.name}?set=set1&size=64x64`
        });
        
        // Add to bots map for decision making
        room.bots.set(bot.id, bot);
        
        console.log(`Added bot ${bot.name} (${difficulty}) to seat ${seat}`);
        botsAdded++;
      }
    }
    
    room.lastActivity = Date.now();
    io.to(currentRoom).emit('roomState', serializeRoom(room));
    socket.emit('botsAdded', { count: botsAdded, message: `Додано ${botsAdded} ботів` });
    
    // Auto-start game if we have enough players
    const totalPlayersAfterBots = room.players.size;
    if (totalPlayersAfterBots >= 2 && room.gameState.phase === 'waiting') {
      // Set all players as ready
      for (const player of room.players.values()) {
        player.ready = true;
        player.state = 'ready';
      }
      
      console.log(`Auto-starting game with ${totalPlayersAfterBots} players (${botsAdded} bots added)`);
      
      // Start the game immediately
      setTimeout(() => {
        startPokerGame(room);
        io.to(currentRoom).emit('gameStarted', { 
          message: 'Гра розпочалась!', 
          players: totalPlayersAfterBots,
          bots: botsAdded 
        });
        io.to(currentRoom).emit('roomState', serializeRoom(room));
      }, 500); // Short delay to ensure everything is ready
    }
  });

  function startPokerGame(room) {
    room.gameState.phase = 'preflop';
    room.gameState.deck = PokerEngine.shuffleDeck(PokerEngine.createDeck());
    room.gameState.communityCards = [];
    room.gameState.pot = 0;
    room.gameState.round += 1;
    
    // Reset all players
    for (const [id, player] of room.players.entries()) {
      player.cards = [];
      player.bet = 0;
      player.totalBet = 0;
      player.folded = false;
      player.allIn = false;
      player.state = 'waiting';
    }
    
    // Deal cards
    const playerIds = Array.from(room.players.keys());
    for (let i = 0; i < 2; i++) {
      for (const playerId of playerIds) {
        const player = room.players.get(playerId);
        if (!player.folded) {
          player.cards.push(room.gameState.deck.pop());
        }
      }
    }
    
    // Set blinds
    const activePlayerIds = playerIds.filter(id => !room.players.get(id).folded);
    if (activePlayerIds.length >= 2) {
      const smallBlindId = activePlayerIds[room.gameState.dealer % activePlayerIds.length];
      const bigBlindId = activePlayerIds[(room.gameState.dealer + 1) % activePlayerIds.length];
      
      const smallBlindPlayer = room.players.get(smallBlindId);
      const bigBlindPlayer = room.players.get(bigBlindId);
      
      smallBlindPlayer.bet = room.settings.blinds.small;
      smallBlindPlayer.chips -= room.settings.blinds.small;
      smallBlindPlayer.totalBet = room.settings.blinds.small;
      
      bigBlindPlayer.bet = room.settings.blinds.big;
      bigBlindPlayer.chips -= room.settings.blinds.big;
      bigBlindPlayer.totalBet = room.settings.blinds.big;
      
      room.gameState.pot = room.settings.blinds.small + room.settings.blinds.big;
      
      // First player to act is after big blind
      const firstPlayerIndex = (room.gameState.dealer + 2) % activePlayerIds.length;
      room.gameState.currentPlayer = firstPlayerIndex;
      room.gameState.firstPlayerToAct = activePlayerIds[firstPlayerIndex];
      
      console.log(`Blinds set - Small: ${smallBlindPlayer.nickname} (${room.settings.blinds.small}), Big: ${bigBlindPlayer.nickname} (${room.settings.blinds.big})`);
      console.log(`First to act: ${room.players.get(room.gameState.firstPlayerToAct).nickname}`);
    }
    
    // Send cards to players privately
    for (const [playerId, player] of room.players.entries()) {
      io.to(playerId).emit('playerCards', { cards: player.cards });
    }
    
    console.log(`Game started with ${playerIds.length} players, pot: ${room.gameState.pot}`);
    console.log(`Active players:`, playerIds.map(id => {
      const player = room.players.get(id);
      const isBot = room.bots && room.bots.has(id);
      return `${player.nickname} (${isBot ? 'BOT' : 'HUMAN'}) - chips: ${player.chips}, bet: ${player.bet}`;
    }));
    
    // Start bot actions if needed  
    setTimeout(() => {
      console.log('Checking for next player to act...');
      const nextPlayer = getNextPlayerToAct(room);
      const isBot = nextPlayer && room.bots && room.bots.has(nextPlayer.id);
      
      if (nextPlayer && isBot) {
        console.log(`First player to act is bot: ${nextPlayer.nickname}`);
        processBotAction(room, nextPlayer.id);
      } else if (nextPlayer) {
        console.log(`First player to act is human: ${nextPlayer.nickname}`);
      } else {
        console.log('No player found to act');
      }
      
      const roomCode = Array.from(rooms.keys()).find(code => rooms.get(code) === room);
      if (roomCode) {
        io.to(roomCode).emit('roomState', serializeRoom(room));
      }
    }, 1500); // Small delay after dealing cards
  }

  socket.on('tableAction', ({ action, amount = 0 }) => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    const room = rooms.get(currentRoom);
    room.lastActivity = Date.now();
    
    if (room.gameState.phase === 'waiting') {
      socket.emit('error', { message: 'Гра ще не почалася' });
      return;
    }
    
    const player = room.players.get(socket.id);
    if (!player || player.folded) return;
    
    const validActions = ['fold', 'check', 'call', 'raise', 'all-in'];
    if (!validActions.includes(action)) return;
    
    let actionValid = false;
    let actionAmount = 0;
    
    switch (action) {
      case 'fold':
        player.folded = true;
        player.state = 'folded';
        actionValid = true;
        break;
        
      case 'check':
        if (player.bet === getCurrentBet(room)) {
          actionValid = true;
        }
        break;
        
      case 'call':
        const callAmount = getCurrentBet(room) - player.bet;
        if (callAmount <= player.chips) {
          player.chips -= callAmount;
          player.bet += callAmount;
          player.totalBet += callAmount;
          room.gameState.pot += callAmount;
          actionAmount = callAmount;
          actionValid = true;
        }
        break;
        
      case 'raise':
        const raiseAmount = Math.min(amount, player.chips);
        const totalNeeded = getCurrentBet(room) - player.bet + raiseAmount;
        if (totalNeeded <= player.chips && raiseAmount > 0) {
          player.chips -= totalNeeded;
          player.bet += totalNeeded;
          player.totalBet += totalNeeded;
          room.gameState.pot += totalNeeded;
          actionAmount = totalNeeded;
          actionValid = true;
        }
        break;
        
      case 'all-in':
        if (player.chips > 0) {
          const allInAmount = player.chips;
          player.bet += allInAmount;
          player.totalBet += allInAmount;
          room.gameState.pot += allInAmount;
          player.chips = 0;
          player.allIn = true;
          actionAmount = allInAmount;
          actionValid = true;
        }
        break;
    }
    
    if (actionValid) {
      // Update player stats
      updatePlayerStats(socket.id, { 
        handsPlayed: (statistics.get(socket.id)?.handsPlayed || 0) + 1 
      });
      
      io.to(currentRoom).emit('tableAction', { 
        action, 
        amount: actionAmount,
        from: playerInfo.nickname, 
        seat: playerInfo.seat,
        playerId: socket.id
      });
      
      if (action === 'fold') {
        io.to(currentRoom).emit('playerFold', { 
          seat: playerInfo.seat, 
          nickname: playerInfo.nickname 
        });
      }
      
      // Check if round should advance
      checkRoundProgress(room);
      io.to(currentRoom).emit('roomState', serializeRoom(room));
    } else {
      socket.emit('error', { message: 'Недійсний хід' });
    }
  });
  
  function getCurrentBet(room) {
    let maxBet = 0;
    for (const player of room.players.values()) {
      if (!player.folded && player.bet > maxBet) {
        maxBet = player.bet;
      }
    }
    return maxBet;
  }
  
  function checkRoundProgress(room) {
    const activePlayers = Array.from(room.players.values()).filter(p => !p.folded);
    const currentBet = getCurrentBet(room);
    const playersInRound = activePlayers.filter(p => !p.allIn && (p.bet === currentBet || p.chips === 0));
    
    // Check if only one player remains
    if (activePlayers.length === 1) {
      endHand(room, activePlayers[0]);
      return;
    }
    
    // Check if all players have acted
    if (playersInRound.length === activePlayers.filter(p => !p.allIn).length) {
      advanceGamePhase(room);
    } else {
      // Find next player to act (including bots)
      const nextPlayer = getNextPlayerToAct(room);
      const isBot = nextPlayer && room.bots && room.bots.has(nextPlayer.id);
      
      if (nextPlayer && isBot) {
        // Process bot action after delay
        setTimeout(() => processBotAction(room, nextPlayer.id), 1000 + Math.random() * 2000);
      }
    }
  }
  
  function getNextPlayerToAct(room) {
    // For preflop, start with player after big blind
    if (room.gameState.phase === 'preflop' && room.gameState.firstPlayerToAct) {
      const player = room.players.get(room.gameState.firstPlayerToAct);
      if (player && !player.folded && !player.allIn && player.chips > 0) {
        // Clear first player flag after using it
        delete room.gameState.firstPlayerToAct;
        return player;
      }
    }
    
    const playerIds = Array.from(room.players.keys());
    const activePlayers = playerIds.filter(id => {
      const player = room.players.get(id);
      return !player.folded && !player.allIn && player.chips > 0;
    });
    
    if (activePlayers.length === 0) return null;
    
    const currentBet = getCurrentBet(room);
    
    // Find next player who needs to act (hasn't matched current bet)
    const playersNeedingAction = activePlayers.filter(id => {
      const player = room.players.get(id);
      return player.bet < currentBet;
    });
    
    if (playersNeedingAction.length > 0) {
      const playerId = playersNeedingAction[0];
      return room.players.get(playerId);
    }
    
    return null;
  }
  
  function processBotAction(room, botId) {
    if (!room.bots) {
      console.error('No bots map found in room');
      return;
    }
    
    const bot = room.bots.get(botId);
    const player = room.players.get(botId);
    
    if (!bot || !player || player.folded || player.allIn) {
      console.log(`Bot action skipped - bot: ${!!bot}, player: ${!!player}, folded: ${player?.folded}, allIn: ${player?.allIn}`);
      return;
    }
    
    try {
      console.log(`Bot ${player.nickname} is making decision...`);
      const decision = bot.makeDecision(room.gameState, player, room.gameState.communityCards || []);
      console.log(`Bot ${player.nickname} decided: ${decision.action}${decision.amount ? ` (${decision.amount})` : ''}`);
      
      let actionAmount = 0;
      
      switch (decision.action) {
        case 'fold':
          player.folded = true;
          break;
          
        case 'call':
          const callAmount = getCurrentBet(room) - player.bet;
          if (callAmount <= player.chips) {
            player.chips -= callAmount;
            player.bet += callAmount;
            player.totalBet += callAmount;
            room.gameState.pot += callAmount;
            actionAmount = callAmount;
          }
          break;
          
        case 'raise':
          const raiseAmount = Math.min(decision.amount, player.chips);
          const totalNeeded = getCurrentBet(room) - player.bet + raiseAmount;
          if (totalNeeded <= player.chips && raiseAmount > 0) {
            player.chips -= totalNeeded;
            player.bet += totalNeeded;
            player.totalBet += totalNeeded;
            room.gameState.pot += totalNeeded;
            actionAmount = totalNeeded;
          }
          break;
          
        case 'all-in':
          if (player.chips > 0) {
            const allInAmount = player.chips;
            player.bet += allInAmount;
            player.totalBet += allInAmount;
            room.gameState.pot += allInAmount;
            player.chips = 0;
            player.allIn = true;
            actionAmount = allInAmount;
          }
          break;
      }
      
      // Broadcast bot action
      io.to(room.name).emit('tableAction', { 
        action: decision.action, 
        amount: actionAmount,
        from: player.nickname, 
        seat: player.seat,
        playerId: botId,
        isBot: true
      });
      
      if (decision.action === 'fold') {
        io.to(room.name).emit('playerFold', { 
          seat: player.seat, 
          nickname: player.nickname,
          isBot: true
        });
      }
      
      // Continue round progress
      checkRoundProgress(room);
      io.to(room.name).emit('roomState', serializeRoom(room));
      
    } catch (error) {
      console.error('Bot action error:', error);
      // Fallback: bot folds
      player.folded = true;
      io.to(room.name).emit('playerFold', { 
        seat: player.seat, 
        nickname: player.nickname,
        isBot: true
      });
      checkRoundProgress(room);
    }
  }

  // Bot logic for making decisions
  function processBotActions(room) {
    const activePlayers = Array.from(room.players.values()).filter(p => !p.folded && !p.allIn);
    const currentBet = getCurrentBet(room);
    
    for (const player of activePlayers) {
      if (player.isBot && player.bet < currentBet) {
        const gameState = {
          currentBet: currentBet - player.bet,
          pot: room.gameState.pot,
          communityCards: room.gameState.communityCards
        };
        
        // Create temporary bot instance to use decision logic
        const tempBot = new PokerBot(player.nickname, 'medium');
        tempBot.cards = player.cards;
        tempBot.chips = player.chips;
        
        const decision = tempBot.makeDecision(gameState);
        executeBotAction(room, player, decision);
        
        // Only process one bot action at a time
        break;
      }
    }
  }

  function executeBotAction(room, player, decision) {
    let actionValid = false;
    let actionAmount = 0;

    switch (decision.action) {
      case 'fold':
        player.folded = true;
        player.state = 'folded';
        actionValid = true;
        break;
        
      case 'check':
        if (player.bet === getCurrentBet(room)) {
          actionValid = true;
        }
        break;
        
      case 'call':
        const callAmount = getCurrentBet(room) - player.bet;
        if (callAmount <= player.chips && callAmount > 0) {
          player.chips -= callAmount;
          player.bet += callAmount;
          player.totalBet += callAmount;
          room.gameState.pot += callAmount;
          actionAmount = callAmount;
          actionValid = true;
        }
        break;
        
      case 'raise':
        const raiseAmount = Math.min(decision.amount, player.chips);
        const totalNeeded = getCurrentBet(room) - player.bet + raiseAmount;
        if (totalNeeded <= player.chips && raiseAmount > 0) {
          player.chips -= totalNeeded;
          player.bet += totalNeeded;
          player.totalBet += totalNeeded;
          room.gameState.pot += totalNeeded;
          actionAmount = totalNeeded;
          actionValid = true;
        } else if (player.chips > 0) {
          // All-in if can't afford raise
          decision.action = 'all-in';
          decision.amount = player.chips;
          executeBotAction(room, player, decision);
          return;
        }
        break;
        
      case 'all-in':
        if (player.chips > 0) {
          const allInAmount = player.chips;
          player.bet += allInAmount;
          player.totalBet += allInAmount;
          room.gameState.pot += allInAmount;
          player.chips = 0;
          player.allIn = true;
          actionAmount = allInAmount;
          actionValid = true;
        }
        break;
    }

    if (actionValid) {
      const roomCode = Array.from(rooms.keys()).find(code => rooms.get(code) === room);
      
      io.to(roomCode).emit('tableAction', { 
        action: decision.action,
        amount: actionAmount,
        from: player.nickname, 
        seat: player.seat,
        playerId: player.id,
        isBot: true
      });
      
      if (decision.action === 'fold') {
        io.to(roomCode).emit('playerFold', { 
          seat: player.seat, 
          nickname: player.nickname,
          isBot: true
        });
      }
      
      // Check if round should advance again
      setTimeout(() => {
        checkRoundProgress(room);
        io.to(roomCode).emit('roomState', serializeRoom(room));
      }, 500);
    }
  }
  
  function advanceGamePhase(room) {
    switch (room.gameState.phase) {
      case 'preflop':
        room.gameState.phase = 'flop';
        // Deal flop (3 cards)
        room.gameState.deck.pop(); // burn card
        for (let i = 0; i < 3; i++) {
          room.gameState.communityCards.push(room.gameState.deck.pop());
        }
        break;
        
      case 'flop':
        room.gameState.phase = 'turn';
        // Deal turn (1 card)
        room.gameState.deck.pop(); // burn card
        room.gameState.communityCards.push(room.gameState.deck.pop());
        break;
        
      case 'turn':
        room.gameState.phase = 'river';
        // Deal river (1 card)
        room.gameState.deck.pop(); // burn card
        room.gameState.communityCards.push(room.gameState.deck.pop());
        break;
        
      case 'river':
        room.gameState.phase = 'showdown';
        evaluateWinner(room);
        return;
    }
    
    // Reset bets for new round
    for (const player of room.players.values()) {
      player.bet = 0;
    }
    
    io.to(currentRoom).emit('communityCards', { 
      cards: room.gameState.communityCards,
      phase: room.gameState.phase 
    });
  }
  
  function evaluateWinner(room) {
    const activePlayers = Array.from(room.players.values()).filter(p => !p.folded);
    const results = [];
    
    for (const player of activePlayers) {
      const hand = [...player.cards, ...room.gameState.communityCards];
      const bestHand = PokerEngine.evaluateHand(hand);
      results.push({ player, hand: bestHand });
    }
    
    // Sort by hand strength
    results.sort((a, b) => {
      if (a.hand.rank !== b.hand.rank) return b.hand.rank - a.hand.rank;
      // Additional tie-breaking logic would go here
      return 0;
    });
    
    const winner = results[0];
    endHand(room, winner.player, winner.hand);
  }
  
  function endHand(room, winner, winningHand = null) {
    const winAmount = room.gameState.pot;
    winner.chips += winAmount;
    
    // Update statistics
    updatePlayerStats(winner.id, {
      gamesWon: (statistics.get(winner.id)?.gamesWon || 0) + 1,
      totalChips: (statistics.get(winner.id)?.totalChips || 0) + winAmount,
      biggestWin: Math.max(statistics.get(winner.id)?.biggestWin || 0, winAmount)
    });
    
    if (winningHand && winningHand.rank > (statistics.get(winner.id)?.bestHand?.rank || 0)) {
      updatePlayerStats(winner.id, { bestHand: winningHand });
    }
    
    // Check achievements
    const newAchievements = checkAchievements(winner.id, 'win', { 
      chips: winAmount, 
      handRank: winningHand?.rank || 0 
    });
    
    if (newAchievements.length > 0) {
      io.to(winner.id).emit('achievementsUnlocked', newAchievements);
    }
    
    io.to(currentRoom).emit('handEnd', {
      winner: {
        id: winner.id,
        nickname: winner.nickname,
        seat: winner.seat,
        winAmount,
        hand: winningHand
      },
      pot: winAmount
    });
    
    // Reset game state
    room.gameState.phase = 'waiting';
    room.gameState.pot = 0;
    room.gameState.communityCards = [];
    room.gameState.dealer = (room.gameState.dealer + 1) % room.players.size;
    
    // Reset players
    for (const player of room.players.values()) {
      player.cards = [];
      player.bet = 0;
      player.totalBet = 0;
      player.folded = false;
      player.allIn = false;
      player.state = 'waiting';
      player.ready = false;
    }
  }

  socket.on('win', ({ chips = 0 }) => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    const amount = Number(chips) || 0;
    
    // Update leaderboard
    const entry = leaderboard.find(e => e.nickname === playerInfo.nickname);
    if (entry) {
      entry.wins += 1;
      entry.chips += amount;
      entry.games = (entry.games || 0) + 1;
      entry.totalChips = (entry.totalChips || 0) + amount;
    } else {
      leaderboard.push({ 
        nickname: playerInfo.nickname, 
        wins: 1, 
        chips: amount,
        games: 1,
        totalChips: amount,
        tournaments: 0,
        achievements: achievements.get(socket.id)?.length || 0
      });
    }
    
    // Sort leaderboard
    leaderboard.sort((a, b) => {
      const aScore = a.wins * 1000 + a.chips;
      const bScore = b.wins * 1000 + b.chips;
      return bScore - aScore;
    });
    
    const newAchievements = checkAchievements(socket.id, 'win', { chips: amount });
    if (newAchievements.length > 0) {
      socket.emit('achievementsUnlocked', newAchievements);
    }
    
    io.to(currentRoom).emit('playerWin', { 
      seat: playerInfo.seat, 
      nickname: playerInfo.nickname, 
      chips: amount,
      achievements: newAchievements
    });
  });

  socket.on('lose', () => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    
    // Update stats
    const entry = leaderboard.find(e => e.nickname === playerInfo.nickname);
    if (entry) {
      entry.games = (entry.games || 0) + 1;
    } else {
      leaderboard.push({ 
        nickname: playerInfo.nickname, 
        wins: 0, 
        chips: 0,
        games: 1,
        totalChips: 0,
        tournaments: 0,
        achievements: 0
      });
    }
    
    io.to(currentRoom).emit('playerLose', { 
      seat: playerInfo.seat, 
      nickname: playerInfo.nickname 
    });
  });

  socket.on('reaction', ({ emoji, target = 'all' }) => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    io.to(currentRoom).emit('reaction', { 
      seat: playerInfo.seat, 
      emoji: String(emoji || '').slice(0, 4),
      from: playerInfo.nickname,
      target 
    });
  });

  socket.on('setReady', ({ ready }) => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    const room = rooms.get(currentRoom);
    room.lastActivity = Date.now();
    
    playerInfo.ready = !!ready;
    playerInfo.state = playerInfo.ready ? 'ready' : 'waiting';
    
    io.to(currentRoom).emit('roomState', serializeRoom(room));
    
    // Auto-start game if all players ready
    const readyPlayers = Array.from(room.players.values()).filter(p => p.ready);
    if (readyPlayers.length >= 2 && readyPlayers.length === room.players.size) {
      setTimeout(() => {
        if (rooms.has(currentRoom)) {
          startPokerGame(room);
          io.to(currentRoom).emit('gameStarted');
          io.to(currentRoom).emit('roomState', serializeRoom(room));
        }
      }, 2000);
    }
  });

  socket.on('setStatus', ({ state }) => {
    if (!currentRoom || !rooms.has(currentRoom)) return;
    const allowed = new Set(['waiting', 'ready', 'acting', 'folded', 'thinking']);
    if (allowed.has(state)) {
      playerInfo.state = state;
      const room = rooms.get(currentRoom);
      room.lastActivity = Date.now();
      io.to(currentRoom).emit('roomState', serializeRoom(room));
    }
  });

  socket.on('joinTournament', ({ tournamentId }) => {
    const tournament = tournaments.get(tournamentId);
    if (!tournament) {
      socket.emit('error', { message: 'Турнір не знайдено' });
      return;
    }
    
    if (tournament.status !== 'waiting') {
      socket.emit('error', { message: 'Турнір вже почався' });
      return;
    }
    
    if (playerInfo.chips < tournament.buyIn) {
      socket.emit('error', { message: 'Недостатньо фішок для участі' });
      return;
    }
    
    const success = tournament.addPlayer(playerInfo);
    if (success) {
      playerInfo.chips -= tournament.buyIn;
      socket.emit('tournamentJoined', { tournamentId });
      io.emit('tournamentUpdate', {
        id: tournamentId,
        players: tournament.players.length,
        status: tournament.status
      });
    } else {
      socket.emit('error', { message: 'Турнір заповнений' });
    }
  });

  socket.on('updateProfile', ({ avatar, preferences }) => {
    if (avatar && typeof avatar === 'string') {
      playerInfo.avatar = avatar.slice(0, 200);
    }
    
    if (preferences && typeof preferences === 'object') {
      playerInfo.preferences = {
        soundEnabled: !!preferences.soundEnabled,
        musicEnabled: !!preferences.musicEnabled,
        animationsEnabled: !!preferences.animationsEnabled,
        theme: preferences.theme || 'dark'
      };
    }
    
    socket.emit('profileUpdated', {
      avatar: playerInfo.avatar,
      preferences: playerInfo.preferences
    });
    
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      io.to(currentRoom).emit('roomState', serializeRoom(room));
    }
  });

  socket.on('requestCards', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      socket.emit('playerCards', { cards: playerInfo.cards });
    }
  });

  socket.on('requestRoomState', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      socket.emit('roomState', serializeRoom(room));
      socket.emit('communityCards', { 
        cards: room.gameState.communityCards,
        phase: room.gameState.phase 
      });
    }
  });

  socket.on('disconnect', () => {
    // Update session playtime
    const playtime = Date.now() - playerInfo.sessionStart;
    updatePlayerStats(socket.id, {
      playtime: (statistics.get(socket.id)?.playtime || 0) + playtime
    });
    
    sessions.delete(playerSession);
    
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);
      room.players.delete(socket.id);
      room.spectators.delete(socket.id);
      
      // If game in progress and player disconnects, handle gracefully
      if (room.gameState.phase !== 'waiting' && room.players.has(socket.id)) {
        const player = room.players.get(socket.id);
        if (player && !player.folded) {
          player.folded = true;
          player.state = 'disconnected';
          checkRoundProgress(room);
        }
      }
      
      io.to(currentRoom).emit('roomState', serializeRoom(room));
      io.to(currentRoom).emit('playerDisconnected', {
        nickname: playerInfo.nickname,
        seat: playerInfo.seat
      });
      
      if (room.players.size === 0 && room.spectators.size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

function serializeRoom(room) {
  return {
    players: Array.from(room.players.values()).map(p => ({ 
      id: p.id, 
      nickname: p.nickname, 
      chips: p.chips, 
      seat: p.seat, 
      ready: !!p.ready, 
      state: p.state,
      bet: p.bet || 0,
      totalBet: p.totalBet || 0,
      folded: !!p.folded,
      allIn: !!p.allIn,
      avatar: p.avatar,
      isBot: !!p.isBot,
      difficulty: p.difficulty,
      disconnected: p.state === 'disconnected'
    })),
    spectators: room.spectators.size,
    chat: room.chat.slice(-50),
    settings: room.settings,
    gameState: {
      phase: room.gameState.phase,
      pot: room.gameState.pot,
      currentPlayer: room.gameState.currentPlayer,
      dealer: room.gameState.dealer,
      round: room.gameState.round,
      communityCards: room.gameState.communityCards || []
    },
    readyCount: Array.from(room.players.values()).filter(p => p.ready).length,
    totalPlayers: room.players.size,
    botsCount: room.bots ? room.bots.size : 0,
    createdAt: room.createdAt,
    lastActivity: room.lastActivity
  };
}

// Network testing endpoint
app.get('/api/network-test', (req, res) => {
  res.json({
    success: true,
    server: 'Poker Irys v2.0',
    timestamp: new Date().toISOString(),
    localIP: getLocalIP(),
    port: PORT
  });
});

// Health check endpoint  
app.get('/health', (req, res) => {
  res.json({ status: 'OK', server: 'Poker Irys v2.0' });
});

server.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log(`🎰 Poker Irys Enhanced Server v2.0`);
  console.log(`🌐 Server running at http://localhost:${PORT}`);
  console.log(`📱 Local network access: http://${localIP}:${PORT}`);
  console.log(`🎮 Enhanced features: Full poker logic, tournaments, achievements`);
  console.log(`🚀 Ready for immersive 3D poker experience!`);
  console.log(`\n📋 Network Configuration:`);
  console.log(`   - CORS: Enabled for all origins`);
  console.log(`   - WebSocket: Enabled with polling fallback`);
  console.log(`   - Ping timeout: 60s, Ping interval: 25s`);
  console.log(`\n🔥 To test network connectivity:`);
  console.log(`   Open http://${localIP}:${PORT}/api/network-test on another device`);
  console.log(`\n⚠️  If connection fails, check:`);
  console.log(`   - Windows Firewall (allow port ${PORT})`);
  console.log(`   - Router settings (if needed)`);
  console.log(`   - Both devices on same Wi-Fi network`);
});


