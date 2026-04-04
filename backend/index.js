import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { GoogleGenerativeAI } from '@google/generative-ai';
import connectDB from './db.js';
import Message from './models/Message.js';
import User from './models/User.js';
import Prediction from './models/Prediction.js';

dotenv.config();

// AI Setup
const genAI = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE'
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const getF1StrategyResponse = async (userPrompt) => {
  if (!genAI) {
    // Technical Mock Response for local testing
    const insights = [
      "The current tire degradation on the soft compounds suggests a 2-stop strategy might be optimal forSuzuka.",
      "Track temperature is rising, which could favor teams with better tire thermal management like Red Bull and Ferrari.",
      "Looking at the sectors, the Mercedes seems to have found a better balance in the high-speed sections today.",
      "Fuel consumption is within parameters, but we're monitoring the hybrid deployment on the main straight."
    ];
    return insights[Math.floor(Math.random() * insights.length)];
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const fullPrompt = `You are a technical Formula 1 race strategist. Respond to: "${userPrompt}". Keep it under 2 sentences and technical.`;
    const result = await model.generateContent(fullPrompt);
    return result.response.text();
  } catch (err) {
    console.error("Gemini Error:", err);
    return "The race engineer is currently analyzing the telemetry. Please wait.";
  }
};

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'f1_secret_key', {
    expiresIn: '30d',
  });
};

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'f1_secret_key');
      req.user = await User.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  const { username, password, selectedTeam } = req.body;
  
  try {
    const userExists = await User.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ username, password, selectedTeam });
    
    if (user) {
      res.status(201).json({
        _id: user._id,
        username: user.username,
        selectedTeam: user.selectedTeam,
        token: generateToken(user._id),
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  try {
    const user = await User.findOne({ username });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        username: user.username,
        selectedTeam: user.selectedTeam,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid username or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running' });
});

// Chat Routes
app.get('/api/messages', async (req, res) => {
  try {
    const messages = await Message.find().sort({ timestamp: -1 }).limit(50);
    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/messages', protect, async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ message: 'Message is required' });
  }

  const newMessage = new Message({ 
    user: req.user.username,
    uId: req.user._id,
    team: req.user.selectedTeam,
    message 
  });

  try {
    const savedMessage = await newMessage.save();
    // Broadcast to all connected clients
    io.emit('receive_message', savedMessage);
    res.status(201).json(savedMessage);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/ai/ask', protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ message: 'Prompt is required' });
  }

  try {
    const aiResponse = await getF1StrategyResponse(prompt);
    
    // Also save bot message to DB for history
    const botMessage = new Message({
      user: 'F1Bot',
      message: aiResponse,
      team: 'Technical Advisor'
    });
    
    await botMessage.save();
    io.emit('receive_message', botMessage);
    
    res.json({ response: aiResponse });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Prediction Routes
app.post('/api/predictions', protect, async (req, res) => {
  const { raceRound, p1, p2, p3 } = req.body;
  if (!raceRound || !p1 || !p2 || !p3) {
    return res.status(400).json({ message: 'All podium positions are required' });
  }

  try {
    const existing = await Prediction.findOne({ uId: req.user._id, raceRound });
    if (existing) {
      return res.status(400).json({ message: 'Prediction already submitted for this race' });
    }

    const prediction = await Prediction.create({
      uId: req.user._id,
      raceRound,
      p1, p2, p3
    });

    res.status(201).json(prediction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/predictions/leaderboard', async (req, res) => {
  try {
    const users = await User.find().sort({ points: -1 }).limit(10).select('username selectedTeam points');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Socket logic
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

const PORT = process.env.PORT || 5001;

// Connect to MongoDB & Start Server
const startServer = async () => {
  try {
    await connectDB();
    
    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Server startup failed:', err);
  }
};

startServer();
