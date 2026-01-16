const { checkWin } = require("./gamelogic");

exports.createGame = (players, bot=false) => ({
  id: crypto.randomUUID(),
  board: Array.from({ length: 6 }, () => Array(7).fill(0)),
  nextRow: Array(7).fill(5),
  players,
  turn: players[0],
  bot,
  startedAt: Date.now(),
});
