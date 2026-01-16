# 🎮 Connect 4 Multiplayer Game

A real-time multiplayer Connect 4 game built with React, Node.js, and Socket.io. Challenge your friends or play against an AI bot in this classic strategy game with live matchmaking, persistent leaderboards, and seamless rejoin functionality.

![Connect 4 Game](https://img.shields.io/badge/Game-Connect%204-blue)
![React](https://img.shields.io/badge/React-19.2.0-61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-Express-green)
![Socket.io](https://img.shields.io/badge/Socket.io-4.8.3-010101)

## ✨ Features

### 🎯 Core Gameplay
- **Classic Connect 4 Rules**: Drop pieces to connect 4 in a row (horizontal, vertical, or diagonal)
- **Real-time Multiplayer**: Play against friends in real-time with instant move synchronization
- **AI Bot Opponent**: Practice against an intelligent bot when no players are available
- **Visual Feedback**: Smooth animations and clear visual indicators for game state

### 🏆 Match Leaderboard System
- **Per-Match Scoring**: Track wins for each game session between players
- **Persistent Scores**: Leaderboard persists across multiple rounds in the same match
- **Live Score Updates**: See your match statistics update in real-time during gameplay

### 🔄 Smart Rejoin System
- **10-Second Rejoin Window**: After a game ends, players have 10 seconds to rejoin
- **Automatic Match Continuation**: If the same players rejoin, the match continues with preserved leaderboard
- **New Match Detection**: If different players join, a fresh match automatically starts
- **Waiting State**: Clear indicators when waiting for your opponent to rejoin

### 🎮 User Experience
- **Instant Matchmaking**: Automatic pairing with waiting players
- **Turn Indicators**: Clear visual feedback showing whose turn it is
- **Game State Management**: Robust handling of disconnections and reconnections
- **Responsive Design**: Clean, modern UI that works across different screen sizes

### 🚀 Technical Features
- **WebSocket Communication**: Real-time bidirectional communication using Socket.io
- **State Synchronization**: Consistent game state across all connected clients
- **Error Handling**: Graceful error handling and recovery mechanisms
- **Scalable Architecture**: Modular code structure for easy maintenance and extension

## 🛠️ Tech Stack

### Frontend
- **React 19.2.0**: Modern React with hooks for state management
- **Vite**: Fast build tool and development server
- **Socket.io Client**: Real-time communication with the server
- **CSS3**: Custom styling for a polished user interface

### Backend
- **Node.js**: JavaScript runtime environment
- **Express.js**: Web application framework
- **Socket.io**: Real-time WebSocket library for bidirectional communication
- **Crypto**: UUID generation for game sessions

## 📦 Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn package manager

### Step 1: Clone the Repository
```bash
git clone https://github.com/yourusername/connect4.git
cd connect4
```

### Step 2: Install Dependencies

**Backend:**
```bash
cd server
npm install
```

**Frontend:**
```bash
cd ../client
npm install
```

### Step 3: Environment Setup

Create a `.env` file in the `server` directory (optional):
```env
PORT=5000
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key
```

### Step 4: Run the Application

**Start the Backend Server:**
```bash
cd server
npm run dev
```
The server will run on `http://localhost:5000`

**Start the Frontend (in a new terminal):**
```bash
cd client
npm run dev
```
The client will run on `http://localhost:5173`

## 🎮 How to Play

### Starting a Game

1. **Enter Your Username**: When you first load the game, enter a unique username
2. **Join Game**: Click "Join Game" to enter the matchmaking queue
3. **Wait for Opponent**: The system will either:
   - Match you with another waiting player (PvP mode)
   - Start a game with the AI bot after 10 seconds (if no players available)

### Playing the Game

1. **Your Turn**: When it's your turn, click on any column to drop your piece
2. **Win Condition**: Connect 4 pieces in a row (horizontal, vertical, or diagonal) to win
3. **Match Score**: Your wins are tracked in the match leaderboard below the board

### After a Game Ends

1. **Winner Announcement**: The winner is displayed with the current match scores
2. **Rejoin Option**: You have 10 seconds to click "Rejoin Game"
3. **Match Continuation**: 
   - If both players rejoin → Continue the same match with preserved scores
   - If different players join → Start a fresh match
   - If timeout → Return to the main menu

## 🏗️ Project Structure

```
connect4/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── App.jsx        # Main application component
│   │   ├── Board.jsx     # Game board component
│   │   ├── socket.js     # Socket.io client configuration
│   │   └── App.css       # Styling
│   ├── package.json
│   └── vite.config.js
│
├── server/                # Backend Node.js application
│   ├── index.js          # Express server setup
│   ├── socket.js          # Socket.io server configuration
│   ├── matchmaking.js    # Game logic and matchmaking
│   ├── gamelogic.js      # Win detection algorithm
│   ├── bot.js            # AI bot implementation
│   ├── leaderboard.js    # Leaderboard management
│   └── package.json
│
└── README.md             # This file
```

## 🔧 Key Components

### Matchmaking System
The matchmaking system handles player pairing, game creation, and session management. It supports both player-vs-player and player-vs-bot modes.

### Game Logic
Robust win detection algorithm checks for 4-in-a-row in all directions (horizontal, vertical, and both diagonals) after each move.

### Rejoin Mechanism
Intelligent rejoin system tracks original players and maintains game state, allowing seamless continuation of matches.

### AI Bot
The bot uses a strategic approach:
1. Tries to win if possible
2. Blocks opponent's winning moves
3. Prefers center columns for better positioning




**Enjoy playing Connect 4! 🎮**
