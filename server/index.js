require("dotenv").config(); 

const express = require("express");
const http = require("http");
const cors = require("cors");
const { initSocket } = require("./socket");
const { getLeaderboard } = require("./leaderboard");

const app = express();
app.use(cors());
app.use(express.json());

// Leaderboard API
app.get("/leaderboard", async (req, res) => {
  const data = await getLeaderboard();
  res.json(data);
});

const server = http.createServer(app);
initSocket(server);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


