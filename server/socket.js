const { Server } = require("socket.io");
const {
  handleJoin,
  handleMove,
  handleDisconnect,
} = require("./matchmaking");

exports.initSocket = (server) => {
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",")
    : ["http://localhost:3000", "http://localhost:5173"];

  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join", (data) => handleJoin(io, socket, data));
    socket.on("rejoin", (data) =>
      handleJoin(io, socket, { ...data, rejoinGameId: data.gameId })
    );
    socket.on("move", (data) => handleMove(io, socket, data));
    socket.on("disconnect", () => handleDisconnect(io, socket));
  });
};
