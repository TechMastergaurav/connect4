import { useEffect, useRef, useState } from "react";
import { socket } from "./socket";
import Board from "./Board";
import "./App.css";

export default function App() {
  const joinedRef = useRef(false);
  const [username, setUsername] = useState("");
  const [game, setGame] = useState(null);
  const [joined, setJoined] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);
  const [winner, setWinner] = useState(null);
  const [matchLeaderboard, setMatchLeaderboard] = useState([]);
  const [rejoinGameId, setRejoinGameId] = useState(null);
  const [rejoinTimeLeft, setRejoinTimeLeft] = useState(10);
  const [waitingRejoin, setWaitingRejoin] = useState(false);

  useEffect(() => {
    socket.on("state", (state) => {
      setGame(state);
      setJoined(true);
      setWaiting(false);
      setGameEnded(false);
      setWaitingRejoin(false);
    });

    socket.on("waiting", ({ timeout }) => {
      setWaiting(true);
      setSecondsLeft(timeout);
    });

    socket.on("win", ({ winner: winWinner, leaderboard, gameId, rejoinTimeLeft: timeLeft }) => {
      setWinner(winWinner);
      setMatchLeaderboard(leaderboard || []);
      setGameEnded(true);
      setRejoinGameId(gameId);
      setRejoinTimeLeft(timeLeft || 10);
      setJoined(false);
      setWaiting(false);
    });

    socket.on("waitingRejoin", ({ gameId, leaderboard }) => {
      setWaitingRejoin(true);
      setMatchLeaderboard(leaderboard || []);
      setRejoinGameId(gameId);
    });

    socket.on("rejoinFailed", ({ reason }) => {
      alert(reason);
      setWaitingRejoin(false);
      setGameEnded(false);
      setRejoinGameId(null);
    });

    socket.on("rejoinTimeout", () => {
      setGameEnded(false);
      setWaitingRejoin(false);
      setRejoinGameId(null);
      setMatchLeaderboard([]);
    });

    return () => {
      socket.off("state");
      socket.off("waiting");
      socket.off("win");
      socket.off("waitingRejoin");
      socket.off("rejoinFailed");
      socket.off("rejoinTimeout");
    };
  }, []);

  useEffect(() => {
    if (!waiting) return;
    const interval = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [waiting]);

  useEffect(() => {
    if (!gameEnded || !rejoinGameId) return;
    const interval = setInterval(() => {
      setRejoinTimeLeft((s) => {
        if (s <= 1) {
          setGameEnded(false);
          setRejoinGameId(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [gameEnded, rejoinGameId]);

  const joinGame = () => {
    if (!username.trim() || joinedRef.current) return;
    joinedRef.current = true;
    socket.emit("join", { username });
  };

  const handleRejoin = () => {
    if (!rejoinGameId || !username.trim()) return;
    socket.emit("rejoin", { username, gameId: rejoinGameId });
  };

  return (
    <div className="app">
      {!joined && !gameEnded ? (
        <div className="join-box">
          <h2>4 in a Row</h2>
          <input
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <button onClick={joinGame}>Join Game</button>
          {waiting && <p>Waiting for opponent… {secondsLeft}s</p>}
        </div>
      ) : gameEnded ? (
        <div className="game-ended">
          <h2>Game Over!</h2>
          <p className="winner">Winner: {winner}</p>

          {matchLeaderboard.length > 0 && (
            <div className="match-leaderboard">
              <h3>Match Leaderboard</h3>
              {matchLeaderboard.map((p, i) => (
                <div key={i} className="leaderboard-row">
                  <span>{p.username}</span>
                  <span>{p.wins} wins</span>
                </div>
              ))}
            </div>
          )}

          {waitingRejoin ? (
            <div className="rejoin-status">
              <p>Waiting for opponent to rejoin...</p>
              <p>Time left: {rejoinTimeLeft}s</p>
            </div>
          ) : (
            <div className="rejoin-options">
              <p>Rejoin game? ({rejoinTimeLeft}s remaining)</p>
              <button onClick={handleRejoin} disabled={!username.trim()}>
                Rejoin Game
              </button>
            </div>
          )}
        </div>
      ) : (
        <>{game && <Board game={game} />}</>
      )}
    </div>
  );
}
