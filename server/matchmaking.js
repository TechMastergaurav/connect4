const crypto = require("crypto");
const { checkWin } = require("./gamelogic");
const { getBotMove } = require("./bot");
const { recordWin } = require("./leaderboard");

let waitingPlayer = null;
const games = {};
const finishedGames = {};

function createBoard() {
  return Array.from({ length: 6 }, () => Array(7).fill(0));
}

function createGame(players, isBotGame = false, existingLeaderboard = null) {
  return {
    id: crypto.randomUUID(),
    board: createBoard(),
    nextRow: Array(7).fill(5),
    players: players.map((p) => ({
      id: p.id,
      username: p.username,
      wins: existingLeaderboard
        ? existingLeaderboard.find((l) => l.username === p.username)?.wins || 0
        : 0,
    })),
    turn: players[0].id,
    isBotGame,
    startedAt: Date.now(),
    disconnected: {},
    finished: false,
    rejoinTimer: null,
    originalUsernames: players.map((p) => p.username).sort(),
  };
}

function emitState(io, game) {
  io.to(game.id).emit("state", {
    board: game.board,
    turnSocketId: game.turn,
    players: game.players.map((p, i) => ({
      id: p.id,
      username: p.username,
      wins: p.wins,
      color: i === 0 ? 1 : 2,
    })),
  });
}

function handleRejoin(io, socket, finishedGame, rejoinGameId, username) {
  const isOriginalPlayer = finishedGame.originalUsernames.some(
    (orig) => orig === username
  );

  if (!isOriginalPlayer) {
    clearTimeout(finishedGame.rejoinTimer);
    if (finishedGame.rejoiningPlayers) {
      Object.values(finishedGame.rejoiningPlayers).forEach((s) => {
        s.emit("rejoinFailed", {
          reason: "Different player joined, game aborted",
        });
      });
    }
    delete finishedGames[rejoinGameId];
    socket.emit("rejoinFailed", {
      reason: "Different player joined, game aborted",
    });
    return false;
  }

  if (!finishedGame.rejoiningPlayers) {
    finishedGame.rejoiningPlayers = {};
  }
  finishedGame.rejoiningPlayers[username] = socket;

  const allRejoined = finishedGame.originalUsernames.every(
    (orig) => finishedGame.rejoiningPlayers[orig] || orig === "BOT"
  );

  if (finishedGame.isBotGame) {
    const humanPlayer = finishedGame.originalUsernames.find((u) => u !== "BOT");
    if (finishedGame.rejoiningPlayers[humanPlayer]) {
      clearTimeout(finishedGame.rejoinTimer);
      const playerSocket = finishedGame.rejoiningPlayers[humanPlayer];
      const leaderboard = finishedGame.players.map((p) => ({
        username: p.username,
        wins: p.wins,
      }));

      const newGame = createGame(
        [
          { id: playerSocket.id, username: playerSocket.username },
          { id: "BOT", username: "BOT" },
        ],
        true,
        leaderboard
      );

      games[newGame.id] = newGame;
      playerSocket.join(newGame.id);
      delete finishedGames[rejoinGameId];
      emitState(io, newGame);
      return true;
    }
  } else if (allRejoined && finishedGame.originalUsernames.length === 2) {
    clearTimeout(finishedGame.rejoinTimer);
    const p1 = finishedGame.rejoiningPlayers[finishedGame.originalUsernames[0]];
    const p2 = finishedGame.rejoiningPlayers[finishedGame.originalUsernames[1]];
    const leaderboard = finishedGame.players.map((p) => ({
      username: p.username,
      wins: p.wins,
    }));

    const newGame = createGame(
      [
        { id: p1.id, username: p1.username },
        { id: p2.id, username: p2.username },
      ],
      false,
      leaderboard
    );

    games[newGame.id] = newGame;
    p1.join(newGame.id);
    p2.join(newGame.id);
    delete finishedGames[rejoinGameId];
    emitState(io, newGame);
    return true;
  } else {
    socket.emit("waitingRejoin", {
      gameId: rejoinGameId,
      leaderboard: finishedGame.players.map((p) => ({
        username: p.username,
        wins: p.wins,
      })),
    });
    return true;
  }
}

exports.handleJoin = (io, socket, { username, rejoinGameId = null }) => {
  socket.username = username;

  if (rejoinGameId) {
    if (!finishedGames[rejoinGameId]) {
      socket.emit("rejoinFailed", {
        reason: "Game no longer available for rejoin",
      });
    } else {
      const finishedGame = finishedGames[rejoinGameId];
      const handled = handleRejoin(io, socket, finishedGame, rejoinGameId, username);
      if (handled) return;
    }
  }

  if (waitingPlayer) {
    const game = createGame([
      { id: waitingPlayer.id, username: waitingPlayer.username },
      { id: socket.id, username: socket.username },
    ]);

    games[game.id] = game;
    waitingPlayer.join(game.id);
    socket.join(game.id);
    waitingPlayer = null;
    emitState(io, game);
    return;
  }

  waitingPlayer = socket;
  socket.emit("waiting", { timeout: 10 });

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

exports.handleMove = async (io, socket, { col }) => {
  const game = Object.values(games).find((g) =>
    g.players.some((p) => p.id === socket.id)
  );
  if (!game || game.finished || game.turn !== socket.id) return;

  const row = game.nextRow[col];
  if (row < 0) return;

  const index = game.players.findIndex((p) => p.id === socket.id);
  const color = index + 1;

  game.board[row][col] = color;
  game.nextRow[col]--;
  emitState(io, game);

  if (checkWin(game.board, row, col, color)) {
    game.finished = true;
    const winnerIndex = game.players.findIndex((p) => p.id === socket.id);
    game.players[winnerIndex].wins += 1;

    try {
      await recordWin(socket.username);
    } catch (err) {
      console.error("Error recording win:", err);
    }

    const leaderboard = game.players.map((p) => ({
      username: p.username,
      wins: p.wins,
    }));

    io.to(game.id).emit("win", {
      winner: socket.username,
      leaderboard,
      gameId: game.id,
      rejoinTimeLeft: 10,
    });

    finishedGames[game.id] = {
      ...game,
      rejoiningPlayers: {},
    };

    finishedGames[game.id].rejoinTimer = setTimeout(() => {
      delete finishedGames[game.id];
      io.to(game.id).emit("rejoinTimeout", { gameId: game.id });
    }, 10000);

    delete games[game.id];
    return;
  }

  game.turn = game.players[1 - index].id;
  emitState(io, game);

  if (game.isBotGame && game.turn === "BOT") {
    setTimeout(() => handleBotMove(io, game), 500);
  }
};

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

    const leaderboard = game.players.map((p) => ({
      username: p.username,
      wins: p.wins,
    }));

    io.to(game.id).emit("win", {
      winner: "BOT",
      leaderboard,
      gameId: game.id,
      rejoinTimeLeft: 10,
    });

    finishedGames[game.id] = {
      ...game,
      rejoiningPlayers: {},
    };

    finishedGames[game.id].rejoinTimer = setTimeout(() => {
      delete finishedGames[game.id];
      io.to(game.id).emit("rejoinTimeout", { gameId: game.id });
    }, 10000);

    delete games[game.id];
    return;
  }

  game.turn = game.players[0].id;
  emitState(io, game);
}

exports.handleDisconnect = (io, socket) => {
  const game = Object.values(games).find((g) =>
    g.players.some((p) => p.id === socket.id)
  );

  if (game) {
    game.disconnected[socket.id] = Date.now();

    setTimeout(async () => {
      if (game.disconnected[socket.id]) {
        game.finished = true;
        const winner = game.players.find((p) => p.id !== socket.id);

        if (winner && winner.username !== "BOT") {
          const winnerIndex = game.players.findIndex((p) => p.id === winner.id);
          game.players[winnerIndex].wins += 1;
          await recordWin(winner.username);
        }

        const leaderboard = game.players.map((p) => ({
          username: p.username,
          wins: p.wins,
        }));

        io.to(game.id).emit("win", {
          winner: winner?.username || "Opponent",
          leaderboard,
          gameId: game.id,
          rejoinTimeLeft: 10,
        });

        finishedGames[game.id] = {
          ...game,
          rejoiningPlayers: {},
        };

        finishedGames[game.id].rejoinTimer = setTimeout(() => {
          delete finishedGames[game.id];
          io.to(game.id).emit("rejoinTimeout", { gameId: game.id });
        }, 10000);

        delete games[game.id];
      }
    }, 30000);
  }

  const finishedGameId = Object.keys(finishedGames).find(
    (id) =>
      finishedGames[id].rejoiningPlayers &&
      finishedGames[id].rejoiningPlayers[socket.username]
  );

  if (finishedGameId) {
    delete finishedGames[finishedGameId].rejoiningPlayers[socket.username];
  }
};
