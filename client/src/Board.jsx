import { socket } from "./socket";

export default function Board({ game }) {
  const me = game.players.find((p) => p.id === socket.id);
  const opponent = game.players.find((p) => p.id !== socket.id);
  if (!me) return <h3>Syncing...</h3>;

  const isMyTurn = game.turnSocketId === socket.id;

  return (
    <div className="game-container">
      <h3 className="turn">
        {isMyTurn
          ? `Your turn (${me.username})`
          : `Opponent's turn (${opponent?.username || "BOT"})`}
      </h3>

      <div className="board">
        {game.board.map((row, r) =>
          row.map((cell, c) => (
            <div
              key={`${r}-${c}`}
              className={`cell ${cell === 1 ? "red" : cell === 2 ? "yellow" : ""}`}
              onClick={() => isMyTurn && socket.emit("move", { col: c })}
            />
          ))
        )}
      </div>

      {game.players && game.players.some((p) => p.wins !== undefined) && (
        <div className="match-leaderboard-inline">
          <h4>Match Score</h4>
          {game.players.map((p, i) => (
            <div key={i} className="leaderboard-row">
              <span>{p.username}</span>
              <span>{p.wins || 0} wins</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
