const { checkWin } = require("./gamelogic");

exports.getBotMove = (game, botColor, playerColor) => {
  // 1. Try winning
  for (let c=0; c<7; c++)
    if (simulate(game, c, botColor)) return c;

  // 2. Block opponent
  for (let c=0; c<7; c++)
    if (simulate(game, c, playerColor)) return c;

  // 3. Prefer center
  return [3,2,4,1,5,0,6].find(c => game.nextRow[c] >= 0);
};

function simulate(game, col, color) {
  const row = game.nextRow[col];
  if (row < 0) return false;

  game.board[row][col] = color;
  const win = checkWin(game.board, row, col, color);
  game.board[row][col] = 0;

  return win;
}
