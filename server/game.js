const { checkWin } = require("./gamelogic");
const games = {};

function createBoard() {
  return Array.from({ length: 8 }, () => Array(8).fill(0));
}

exports.initSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);


    socket.on("join", ({ playerId }) => {
      if (!games["game1"]) {
        games["game1"] = {
          board: createBoard(),
          players: {},
          sockets: {},
          turn: null,
          nextFreeRow: Array(8).fill(7),
        };
      }

      const game = games["game1"];

     
      if (Object.keys(game.players).length >= 2 && !game.players[playerId]) {
        socket.emit("error", "Game Full");
        return;
      }

      
      if (!game.players[playerId]) {
        const color = Object.keys(game.players).length === 0 ? 1 : 2;
        game.players[playerId] = color;
        game.sockets[playerId] = socket.id;
        if (!game.turn) game.turn = playerId;
      }

      socket.join("game1");

      socket.emit("init", {
        color: game.players[playerId],
        playerId,
      });

     
      io.to("game1").emit("state", {
        board: game.board,
        players: game.players,
        turn: game.turn,
      });
    });

    
    socket.on("move", ({ playerId, col }) => {
      const game = games["game1"];
      if (!game) return;

   
      if (game.turn !== playerId) return;

      const row = game.nextFreeRow[col];
      if (row < 0) return; 

      const color = game.players[playerId];
      game.board[row][col] = color;
      game.nextFreeRow[col]--;

      const win = checkWin(game.board, row, col, color);

      if (win) {
        io.to("game1").emit("win", {
          winner: color,
          board: game.board,
        });
        return;
      }

   
      game.turn = Object.keys(game.players).find(
        (id) => id !== playerId
      );

     
      io.to("game1").emit("state", {
        board: game.board,
        players: game.players,
        turn: game.turn,
      });
    });

    socket.on("reset", () => {
      const game = games["game1"];
      if (!game) return;

      game.board = createBoard();
      game.nextFreeRow = Array(8).fill(7);

      io.to("game1").emit("state", {
        board: game.board,
        players: game.players,
        turn: game.turn,
      });
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
};

