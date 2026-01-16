const crypto = require("crypto");
const { checkWin } = require("./gamelogic");
const { getBotMove } = require("./bot");

let waitingPlayer = null;
const games = {};

/* ===================== HELPERS ===================== */

function createBoard() {
  return Array.from({ length: 6 }, () => Array(7).fill(0));
}

function createGame(players, isBotGame = false) {
  return {
    id: crypto.randomUUID(),
    board: createBoard(),
    nextRow: Array(7).fill(5),
    players: players.map(p => ({
      id: p.id,
      username: p.username,
      wins: 0, // ✅ MATCH-SCOPED LEADERBOARD
    })),
    turn: players[0].id,
    isBotGame,
    finished: false,
    rematchTimer: null,
  };
}

function emitState(io, game) {
  io.to(game.id).emit("state", {
    board: game.board,
    turnSocketId: game.turn,
    players: game.players.map((p, index) => ({
      id: p.id,
      username: p.username,
      wins: p.wins,
      color: index + 1, // 1 = red, 2 = yellow
    })),
  });
}

/* ===================== JOIN ===================== */

exports.handleJoin = (io, socket, { username }) => {
  socket.username = username;

  // ================= PvP START =================
  if (waitingPlayer) {
    const p1 = waitingPlayer;
    const p2 = socket;
    waitingPlayer = null;

    const game = createGame([
      { id: p1.id, username: p1.username },
      { id: p2.id, username: p2.username },
    ]);

    games[game.id] = game;
    p1.join(game.id);
    p2.join(game.id);

    emitState(io, game);
    return;
  }

  // ================= WAITING =================
  waitingPlayer = socket;
  socket.emit("waiting", { timeout: 10 });

  // ================= BOT FALLBACK =================
  setTimeout(() => {
    if (waitingPlayer === socket) {
      const game = createGame(
        [
          { id: socket.id, username: socket.username },
          { id: "BOT", username: "BOT" },
        ],
        true
      );

      games[game.id] = game;
      socket.join(game.id);
      waitingPlayer = null;

      emitState(io, game);
    }
  }, 10000);
};

/* ===================== MOVE ===================== */

exports.handleMove = (io, socket, { col }) => {
  const game = Object.values(games).find(g =>
    g.players.some(p => p.id === socket.id)
  );
  if (!game || game.finished) return;
  if (game.turn !== socket.id) return;

  const row = game.nextRow[col];
  if (row < 0) return;

  const playerIndex = game.players.findIndex(p => p.id === socket.id);
  const color = playerIndex + 1;

  // PLACE BALL
  game.board[row][col] = color;
  game.nextRow[col]--;

  emitState(io, game);

  // ================= WIN =================
  if (checkWin(game.board, row, col, color)) {
    game.finished = true;
    game.players[playerIndex].wins += 1;

    io.to(game.id).emit("win", {
      winner: game.players[playerIndex].username,
      leaderboard: game.players.map(p => ({
        username: p.username,
        wins: p.wins,
      })),
      rematchIn: 10,
    });

    // AUTO REMATCH AFTER 10s
    game.rematchTimer = setTimeout(() => {
      game.board = createBoard();
      game.nextRow = Array(7).fill(5);
      game.finished = false;
      game.turn = game.players[0].id;

      emitState(io, game);
    }, 10000);

    return;
  }

  // ================= TURN SWITCH =================
  game.turn = game.players[1 - playerIndex].id;
  emitState(io, game);

  // ================= BOT MOVE =================
  if (game.isBotGame && game.turn === "BOT") {
    setTimeout(() => handleBotMove(io, game), 500);
  }
};

/* ===================== BOT MOVE ===================== */

function handleBotMove(io, game) {
  if (game.finished) return;

  const col = getBotMove(game, 2, 1);
  const row = game.nextRow[col];
  if (row < 0) return;

  game.board[row][col] = 2;
  game.nextRow[col]--;

  emitState(io, game);

  if (checkWin(game.board, row, col, 2)) {
    game.finished = true;
    game.players[1].wins += 1;

    io.to(game.id).emit("win", {
      winner: "BOT",
      leaderboard: game.players.map(p => ({
        username: p.username,
        wins: p.wins,
      })),
      rematchIn: 10,
    });

    game.rematchTimer = setTimeout(() => {
      game.board = createBoard();
      game.nextRow = Array(7).fill(5);
      game.finished = false;
      game.turn = game.players[0].id;

      emitState(io, game);
    }, 10000);

    return;
  }

  game.turn = game.players[0].id;
  emitState(io, game);
}

/* ===================== DISCONNECT ===================== */

exports.handleDisconnect = (io, socket) => {
  console.log("User disconnected:", socket.id);

  if (waitingPlayer?.id === socket.id) {
    waitingPlayer = null;
  }

  const gameId = Object.keys(games).find(id =>
    games[id].players.some(p => p.id === socket.id)
  );
  if (!gameId) return;

  const game = games[gameId];
  clearTimeout(game.rematchTimer);

  const winner = game.players.find(p => p.id !== socket.id);

  io.to(gameId).emit("win", {
    winner: winner?.username || "BOT",
    leaderboard: game.players.map(p => ({
      username: p.username,
      wins: p.wins,
    })),
  });

  delete games[gameId];
};





