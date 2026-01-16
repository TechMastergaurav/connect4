import { useEffect, useState } from "react";

export default function Leaderboard({ refresh }) {
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/leaderboard")
      .then(res => res.json())
      .then(setLeaders);
  }, [refresh]);

  return (
    <div className="leaderboard">
      <h3>🏆 Leaderboard</h3>
      {leaders.map((p, i) => (
        <div key={i} className="leaderboard-row">
          <span>{i + 1}. {p.username}</span>
          <span>{p.wins} wins</span>
        </div>
      ))}
    </div>
  );
}



