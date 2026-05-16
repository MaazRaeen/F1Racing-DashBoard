# 🏎️ AI & Chatbot Powered F1 Racing Dashboard

![F1 Dashboard Banner](https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&q=80&w=2000)

A high-performance, premium Formula 1 racing dashboard featuring real-time telemetry, AI-powered race strategy insights, live fan chat, and race predictions. Built for the ultimate F1 enthusiast who wants a "Command Center" experience.

## 🚀 Core Features

- **🤖 AI Race Strategist**: Integrated Google Gemini Pro AI that provides technical race strategy, tire degradation analysis, and performance insights.
- **📊 Real-time Telemetry**: Live simulation of speed, RPM, G-Force, and gear shifts for an immersive "cockpit" feel.
- **💬 Live Fan Chat**: Real-time communication with other fans using Socket.io, featuring instant message broadcasting and AI bot interaction.
- **🔮 Race Predictions**: Submit your podium predictions (P1, P2, P3) for upcoming races and climb the global leaderboard.
- **📉 Performance Analytics**: Interactive charts powered by Chart.js showing driver performance and lap time comparisons.
- **🌤️ Live Track Weather**: Real-time weather data for every circuit on the calendar.
- **🏁 Global Standings**: Up-to-date Driver and Constructor standings fetched directly from F1 data APIs.

## 🛠️ Tech Stack

### Frontend
- **React 18** with **TypeScript**
- **Vite** for lightning-fast builds
- **Tailwind CSS** for premium styling
- **Framer Motion** for smooth, GPU-accelerated animations
- **Chart.js** for telemetry and performance visualizations
- **Lucide React** for modern iconography
- **Socket.io-client** for real-time features

### Backend
- **Node.js** & **Express**
- **MongoDB** with **Mongoose**
- **Socket.io** for real-time bi-directional communication
- **Google Generative AI (Gemini Pro)**
- **JWT (JSON Web Tokens)** for secure authentication
- **Bcrypt.js** for password hashing

## 📝 Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [MongoDB](https://www.mongodb.com/try/download/community) (Local or Atlas)
- A [Google AI Studio](https://aistudio.google.com/) API Key for Gemini Pro

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/MaazRaeen/F1Racing-DashBoard.git
   cd F1Racing-DashBoard
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   ```

3. **Setup Frontend**
   ```bash
   cd ..
   npm install
   ```

## 🔑 Environment Variables

Create a `.env` file in the `backend` directory and add the following:

```env
# Database
MONGODB_URI=your_mongodb_connection_string

# Authentication
JWT_SECRET=your_jwt_secret_key

# AI Strategy Engine
GEMINI_API_KEY=your_gemini_api_key
```

## 🏁 Running the App

### Start the Backend
```bash
cd backend
npm run dev
```
The server will start on `http://localhost:5001`.

### Start the Frontend
```bash
# From the root directory
npm run dev
```
The application will be available at `http://localhost:5173`.

## 🤖 AI Integration

The "F1 Command Center" uses the **Gemini-Pro** model to act as a technical advisor. It can answer questions like:
- "What's the best strategy for a wet race at Suzuka?"
- "Compare the tire degradation between Red Bull and Mercedes."
- "Predict the impact of a Safety Car on the current lap."

To trigger the AI in the chat, simply ask a question or mention "AI" or "Bot" in your message.

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

---
*Built with 🏎️ by [Maaz Raeen](https://github.com/MaazRaeen)*
