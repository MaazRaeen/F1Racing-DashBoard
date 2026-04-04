import React, { useState, useEffect, useRef } from 'react';
import { Activity, MessageSquare, Trophy, Users, Clock, Zap, Cloud, BarChart2, Send, Bot, User, Wind, Droplets } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import './App.css';

// Register ChartJS
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const API_URL = 'http://localhost:5001/api';
const SOCKET_URL = 'http://localhost:5001';

// Initialize socket outside component to prevent multiple connections
const socket = io(SOCKET_URL);

interface ChatMessage {
  _id?: string;
  user: string;
  message: string;
  timestamp: string | Date;
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [races, setRaces] = useState<any[]>([]);
  const [selectedRace, setSelectedRace] = useState('last');
  const [raceData, setRaceData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [aiPrediction, setAiPrediction] = useState<any>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [constructors, setConstructors] = useState<any[]>([]);
  const [driver1, setDriver1] = useState<any>(null);
  const [driver2, setDriver2] = useState<any>(null);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [fansOnline, setFansOnline] = useState(Math.floor(Math.random() * (1500 - 1200 + 1) + 1200));
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [telemetry, setTelemetry] = useState({ speed: 0, rpm: 0, gForce: 0, gear: 1 });
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [predictionForm, setPredictionForm] = useState({ p1: '', p2: '', p3: '' });
  const [predictionStatus, setPredictionStatus] = useState('');
  
  // Auth state
  const [user, setUser] = useState<any>(JSON.parse(localStorage.getItem('f1_user') || 'null'));
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ username: '', password: '', selectedTeam: 'Independent' });
  const [authError, setAuthError] = useState('');
  
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Persist user
  useEffect(() => {
    if (user) {
      localStorage.setItem('f1_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('f1_user');
    }
  }, [user]);

  // Auth Handlers
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    
    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await response.json();
      
      if (response.ok) {
        setUser(data);
      } else {
        setAuthError(data.message || 'Authentication failed');
      }
    } catch (error) {
      setAuthError('Connection error');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setAuthForm({ username: '', password: '', selectedTeam: 'Independent' });
  };

  // Socket.io integration
  useEffect(() => {
    socket.on('receive_message', (message: ChatMessage) => {
      setChatMessages(prev => {
        // Prevent duplicates if we already have it (from our own send)
        if (prev.some(m => m._id === message._id)) return prev;
        return [...prev, message];
      });
    });

    return () => {
      socket.off('receive_message');
    };
  }, []);

  // Live Telemetry Simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry({
        speed: Math.floor(Math.random() * (325 - 280) + 280),
        rpm: Math.floor(Math.random() * (12500 - 10500) + 10500),
        gForce: parseFloat((Math.random() * (5.2 - 3.1) + 3.1).toFixed(1)),
        gear: Math.floor(Math.random() * (8 - 6) + 6)
      });
    }, 150);
    return () => clearInterval(interval);
  }, []);

  // Countdown logic for Japanese GP 2026 (April 19, 2026)
  useEffect(() => {
    const targetDate = new Date('2026-04-19T05:00:00Z').getTime();
    
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      
      if (distance < 0) {
        clearInterval(timer);
        return;
      }
      
      setCountdown({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000)
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // Fluctuate fans online for realism
  useEffect(() => {
    const interval = setInterval(() => {
      setFansOnline(prev => {
        const change = Math.floor(Math.random() * 5) - 2; // -2 to +2
        return Math.min(2000, Math.max(1000, prev + change));
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Helper to map Open-Meteo weather codes to Icons and Text
  const getWeatherInfo = (code: number) => {
    // WMO Weather interpretation codes (WW)
    if (code === 0) return { icon: <Zap size={48} className="weather-icon-primary" />, label: 'Clear Sky' };
    if (code >= 1 && code <= 3) return { icon: <Cloud size={48} className="weather-icon-primary" />, label: 'Partly Cloudy' };
    if (code >= 45 && code <= 48) return { icon: <Cloud size={48} className="weather-icon-primary" />, label: 'Foggy' };
    if (code >= 51 && code <= 67) return { icon: <Activity size={48} className="weather-icon-primary" />, label: 'Rainy' };
    if (code >= 71 && code <= 77) return { icon: <Activity size={48} className="weather-icon-primary" />, label: 'Snowy' };
    if (code >= 80 && code <= 82) return { icon: <Activity size={48} className="weather-icon-primary" />, label: 'Rain Showers' };
    if (code >= 95 && code <= 99) return { icon: <Zap size={48} className="weather-icon-primary" />, label: 'Thunderstorms' };
    return { icon: <Cloud size={48} className="weather-icon-primary" />, label: 'Unknown' };
  };

  // Fetch initial messages from backend
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await fetch(`${API_URL}/messages`);
        const data = await response.json();
        setChatMessages(data);
      } catch (error) {
        console.error("Error fetching messages:", error);
        // Fallback message
        setChatMessages([{ 
          user: 'F1Bot', 
          message: 'Welcome to F1 Fan Chat! (Offline mode)', 
          timestamp: new Date() 
        }]);
      }
    };
    fetchMessages();
  }, []);

  // Fetch all races for the season
  useEffect(() => {
    const fetchRaces = async () => {
      try {
        const response = await fetch("https://api.jolpi.ca/ergast/f1/current.json");
        const data = await response.json();
        
        if (data.MRData && data.MRData.RaceTable && data.MRData.RaceTable.Races && data.MRData.RaceTable.Races.length > 0) {
          setRaces(data.MRData.RaceTable.Races);
        } else {
          console.log("No races in API, using sample data");
          // Use sample races data as fallback
          const sampleRaces = [
            {
              season: '2026',
              round: '1',
              raceName: 'Bahrain Grand Prix',
              Circuit: {
                circuitId: 'bahrain',
                circuitName: 'Bahrain International Circuit',
                Location: { locality: 'Sakhir', country: 'Bahrain', lat: '26.0325', long: '50.5106' }
              },
              date: '2026-03-22',
              time: '15:00:00Z'
            },
            {
              season: '2026',
              round: '2',
              raceName: 'Saudi Arabian Grand Prix',
              Circuit: {
                circuitId: 'jeddah',
                circuitName: 'Jeddah Corniche Circuit',
                Location: { locality: 'Jeddah', country: 'Saudi Arabia', lat: '21.5433', long: '39.1075' }
              },
              date: '2026-03-29',
              time: '17:00:00Z'
            },
            {
              season: '2026',
              round: '3',
              raceName: 'Australian Grand Prix',
              Circuit: {
                circuitId: 'albert_park',
                circuitName: 'Albert Park Circuit',
                Location: { locality: 'Melbourne', country: 'Australia', lat: '-37.8497', long: '144.968' }
              },
              date: '2026-04-05',
              time: '05:00:00Z'
            },
            {
              season: '2026',
              round: '4',
              raceName: 'Japanese Grand Prix',
              Circuit: {
                circuitId: 'suzuka',
                circuitName: 'Suzuka International Racing Course',
                Location: { locality: 'Suzuka', country: 'Japan', lat: '34.8432', long: '136.5419' }
              },
              date: '2026-04-19',
              time: '02:00:00Z'
            },
            {
              season: '2026',
              round: '5',
              raceName: 'Chinese Grand Prix',
              Circuit: {
                circuitId: 'shanghai',
                circuitName: 'Shanghai International Circuit',
                Location: { locality: 'Shanghai', country: 'China', lat: '31.3389', long: '121.22' }
              },
              date: '2026-04-26',
              time: '07:00:00Z'
            }
          ];
          setRaces(sampleRaces);
        }
      } catch (error) {
        console.error("Error fetching races:", error);
        // Set sample data on error
        const sampleRaces = [
          {
            season: '2026',
            round: '1',
            raceName: 'Bahrain Grand Prix',
            Circuit: {
              circuitId: 'bahrain',
              circuitName: 'Bahrain International Circuit',
              Location: { locality: 'Sakhir', country: 'Bahrain', lat: '26.0325', long: '50.5106' }
            },
            date: '2026-03-22',
            time: '15:00:00Z'
          }
        ];
        setRaces(sampleRaces);
      }
    };
    
    fetchRaces();
  }, []);

  // Fetch all drivers for the season
  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        const response = await fetch("https://api.jolpi.ca/ergast/f1/current/drivers.json");
        const data = await response.json();
        if (data.MRData && data.MRData.DriverTable && data.MRData.DriverTable.Drivers) {
          setDrivers(data.MRData.DriverTable.Drivers);
        }
      } catch (error) {
        console.error("Error fetching drivers:", error);
      }
    };
    fetchDrivers();
  }, []);

  // Fetch constructor standings for the season
  useEffect(() => {
    const fetchConstructors = async () => {
      try {
        const response = await fetch("https://api.jolpi.ca/ergast/f1/current/constructorStandings.json");
        const data = await response.json();
        if (data.MRData && data.MRData.StandingsTable && data.MRData.StandingsTable.StandingsLists) {
          setConstructors(data.MRData.StandingsTable.StandingsLists[0].ConstructorStandings);
        }
      } catch (error) {
        console.error("Error fetching constructor standings:", error);
      }
    };
    fetchConstructors();
  }, []);

  // Fetch Leaderboard
  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(`${API_URL}/predictions/leaderboard`);
      const data = await response.json();
      setLeaderboard(data);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    }
  };

  useEffect(() => {
    if (activeTab === 'predictions') {
      fetchLeaderboard();
    }
  }, [activeTab]);

  // Fetch race data for the selected race
  useEffect(() => {
    const fetchRaceData = async () => {
      if (!selectedRace || races.length === 0) {
        // If no race selected yet, select the last (most recent) one
        if (races.length > 0) {
          setSelectedRace(races[races.length - 1].round);
        }
        return;
      }
      
      setLoading(true);
      try {
        let raceRound = selectedRace;
        if (selectedRace === 'last') {
          raceRound = races[races.length - 1].round;
        }
        
        const response = await fetch(`https://api.jolpi.ca/ergast/f1/current/${raceRound}/results.json`);
        const data = await response.json();
        
        // Check if we got actual results
        if (data.MRData && data.MRData.RaceTable && data.MRData.RaceTable.Races && data.MRData.RaceTable.Races.length > 0 && data.MRData.RaceTable.Races[0].Results) {
          setRaceData(data);
          generateAiPrediction(data);
        } else {
          // No results yet - use mock results data
          const raceIndex = races.findIndex(r => r.round === raceRound);
          const raceInfo = raceIndex >= 0 ? races[raceIndex] : races[races.length - 1];
          
          const mockData = {
            MRData: {
              RaceTable: {
                Races: [{
                  ...raceInfo,
                  Results: [
                    { position: '1', Driver: { givenName: 'Max', familyName: 'Verstappen', driverId: 'verstappen' }, Constructor: { name: 'Red Bull' }, Time: { time: '1:32:45.123' }, FastestLap: { Time: { time: '1:35.234' } } },
                    { position: '2', Driver: { givenName: 'Charles', familyName: 'Leclerc', driverId: 'leclerc' }, Constructor: { name: 'Ferrari' }, Time: { time: '1:32:46.456' }, FastestLap: { Time: { time: '1:35.567' } } },
                    { position: '3', Driver: { givenName: 'Lewis', familyName: 'Hamilton', driverId: 'hamilton' }, Constructor: { name: 'Mercedes' }, Time: { time: '1:32:47.789' }, FastestLap: { Time: { time: '1:35.890' } } },
                    { position: '4', Driver: { givenName: 'Lando', familyName: 'Norris', driverId: 'norris' }, Constructor: { name: 'McLaren' }, Time: { time: '1:32:48.012' }, FastestLap: null },
                    { position: '5', Driver: { givenName: 'Carlos', familyName: 'Sainz', driverId: 'sainz' }, Constructor: { name: 'Ferrari' }, Time: { time: '1:32:49.345' }, FastestLap: null },
                    { position: '6', Driver: { givenName: 'George', familyName: 'Russell', driverId: 'russell' }, Constructor: { name: 'Mercedes' }, Time: { time: '1:32:50.678' }, FastestLap: null },
                    { position: '7', Driver: { givenName: 'Fernando', familyName: 'Alonso', driverId: 'alonso' }, Constructor: { name: 'Aston Martin' }, Time: { time: '1:32:51.901' }, FastestLap: null },
                    { position: '8', Driver: { givenName: 'Oscar', familyName: 'Piastri', driverId: 'piastri' }, Constructor: { name: 'McLaren' }, Time: { time: '1:32:53.234' }, FastestLap: null },
                    { position: '9', Driver: { givenName: 'Lance', familyName: 'Stroll', driverId: 'stroll' }, Constructor: { name: 'Aston Martin' }, Time: { time: '1:32:54.567' }, FastestLap: null },
                    { position: '10', Driver: { givenName: 'Yuki', familyName: 'Tsunoda', driverId: 'tsunoda' }, Constructor: { name: 'AlphaTauri' }, Time: { time: '1:32:55.890' }, FastestLap: null },
                  ]
                }]
              }
            }
          };
          setRaceData(mockData);
          generateAiPrediction(mockData);
        }
        
        setLoading(false);
      } catch (error) {
        console.error("Error fetching race data:", error);
        setLoading(false);
      }
    };
    
    if (races.length > 0) {
      fetchRaceData();
    }
  }, [selectedRace, races]);

  // Scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Fetch weather for the circuit location
  useEffect(() => {
    const fetchWeather = async () => {
      if (!raceData || !raceData.MRData || !raceData.MRData.RaceTable || !raceData.MRData.RaceTable.Races || raceData.MRData.RaceTable.Races.length === 0) {
        return;
      }
      
      const circuit = raceData.MRData.RaceTable.Races[0].Circuit;
      const { lat, long } = circuit.Location;
      
      try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${long}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`);
        const data = await response.json();
        setWeatherData(data.current);
      } catch (error) {
        console.error("Error fetching weather:", error);
      }
    };
    
    fetchWeather();
  }, [raceData]);

  // Generate AI prediction based on race data
  const generateAiPrediction = (data: any) => {
    if (!data || !data.MRData || !data.MRData.RaceTable || !data.MRData.RaceTable.Races || data.MRData.RaceTable.Races.length === 0) {
      return;
    }

    const raceResults = data.MRData.RaceTable.Races[0].Results;
    if (!raceResults || raceResults.length === 0) {
      return;
    }
    
    // Simple algorithm to predict next race outcome based on current performance
    const topDrivers = raceResults.slice(0, 5).map((result: any) => ({
      name: `${result.Driver.givenName} ${result.Driver.familyName}`,
      team: result.Constructor.name,
      currentPosition: parseInt(result.position),
      predictedPosition: Math.max(1, parseInt(result.position) + (Math.random() > 0.7 ? -1 : Math.random() > 0.5 ? 0 : 1)),
      winProbability: (6 - parseInt(result.position)) * 10 + Math.floor(Math.random() * 20)
    }));
    
    // Sort by predicted position
    topDrivers.sort((a: any, b: any) => a.predictedPosition - b.predictedPosition);
    
    // Normalize win probabilities to sum to 100%
    const totalProb = topDrivers.reduce((sum: number, driver: any) => sum + driver.winProbability, 0);
    topDrivers.forEach((driver: any) => {
      driver.winProbability = Math.round((driver.winProbability / totalProb) * 100);
    });
    
    // Find next race safely
    const currentRaceRound = parseInt(data.MRData.RaceTable.Races[0].round);
    const nextRace = races.find((race: any) => parseInt(race.round) > currentRaceRound);
    
    setAiPrediction({
      nextRace: nextRace || null,
      predictions: topDrivers
    });
  };

  // Handle chat message submission
  const handleSendMessage = async (e: React.FormEvent | null, customMsg?: string) => {
    if (e) e.preventDefault();
    const msg = customMsg || messageInput;
    if (!msg.trim() || !user) return;

    const newMessage = {
      message: msg,
    };

    try {
      const response = await fetch(`${API_URL}/messages`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify(newMessage)
      });
      const data = await response.json();
      if (response.ok) {
        console.info('Message sent successfully:', data._id);
        setMessageInput('');

        // Trigger AI Bot if message is a question or explicitly mentions bot
        if (msg.trim().endsWith('?') || msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('ai')) {
          setIsBotTyping(true);
          const aiRes = await fetch(`${API_URL}/ai/ask`, {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${user.token}`
            },
            body: JSON.stringify({ prompt: msg })
          });
          if (aiRes.ok) {
             // Bot response is handled by Socket.io broadcast (receive_message)
          }
          setIsBotTyping(false);
        }
      } else if (response.status === 401) {
        handleLogout();
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleSendEmoji = (emoji: string) => {
    handleSendMessage(null, emoji);
  };

  const handlePredictionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setPredictionStatus('Please login to submit predictions');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/predictions`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          raceRound: selectedRace === 'last' ? races[races.length-1]?.round : selectedRace,
          ...predictionForm
        })
      });
      const data = await response.json();
      if (response.ok) {
        setPredictionStatus('Prediction locked in! Good luck.');
        fetchLeaderboard();
      } else {
        setPredictionStatus(data.message || 'Submission failed');
      }
    } catch (error) {
      setPredictionStatus('Connection error');
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="f1-dashboard">
      <header className="dashboard-header">
        <div className="logo">
          <Trophy size={24} />
          <div className="logo-text">
            <h1>F1 Command</h1>
            <div className="header-countdown">
              <span className="event-label">Japanese GP In:</span>
              <span className="time-block">{countdown.days}d</span>
              <span className="time-block">{countdown.hours}h</span>
              <span className="time-block">{countdown.minutes}m</span>
              <span className="time-block seconds">{countdown.seconds}s</span>
            </div>
          </div>
        </div>
        <nav className="main-nav">
          <button 
            className={activeTab === 'dashboard' ? 'active' : ''} 
            onClick={() => setActiveTab('dashboard')}
          >
            <BarChart2 size={18} />
            Dashboard
          </button>
          <button 
            className={activeTab === 'predictions' ? 'active' : ''} 
            onClick={() => setActiveTab('predictions')}
          >
            <Zap size={18} />
            AI Predictions
          </button>
          <button 
            className={activeTab === 'standings' ? 'active' : ''} 
            onClick={() => setActiveTab('standings')}
          >
            <Trophy size={18} />
            Standings
          </button>
          <button 
            className={activeTab === 'compare' ? 'active' : ''} 
            onClick={() => {
              setActiveTab('compare');
              if (!driver1 && drivers.length > 0) setDriver1(drivers[0]);
              if (!driver2 && drivers.length > 1) setDriver2(drivers[1]);
            }}
          >
            <Zap size={18} />
            Battle Box
          </button>
          <button 
            className={activeTab === 'racers' ? 'active' : ''} 
            onClick={() => setActiveTab('racers')}
          >
            <Users size={18} />
            Racers
          </button>
          <button 
            className={activeTab === 'chat' ? 'active' : ''} 
            onClick={() => setActiveTab('chat')}
          >
            <MessageSquare size={18} />
            Fan Chat
          </button>
        </nav>
        <div className="race-selector">
          <select 
            value={selectedRace} 
            onChange={(e) => setSelectedRace(e.target.value)}
          >
            <option value="last">Latest Race</option>
            {races.map((race: any) => (
              <option key={race.round} value={race.round}>
                {race.raceName} - Round {race.round}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="dashboard-content">
        {activeTab === 'dashboard' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="dashboard-grid"
          >
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Retrieving Telemetry Data...</p>
              </div>
            ) : (
              <>
                <motion.section 
                  initial={{ opacity: 0, x: -25 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="racing-telemetry panel"
                >
                  <h2><Activity size={18} /> LIVE TELEMETRY</h2>
                  <div className="telemetry-grid">
                    <div className="tel-card">
                      <span className="tel-label">Gear</span>
                      <span className="tel-value gear">{telemetry.gear}</span>
                    </div>
                    <div className="tel-card">
                      <span className="tel-label">Speed</span>
                      <span className="tel-value">{telemetry.speed} <small>KPH</small></span>
                    </div>
                    <div className="tel-card">
                      <span className="tel-label">Engine RPM</span>
                      <span className="tel-value">{telemetry.rpm.toLocaleString()}</span>
                    </div>
                    <div className="tel-card">
                      <span className="tel-label">G-Force</span>
                      <span className="tel-value">{telemetry.gForce} <small>G</small></span>
                    </div>
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="track-intel panel"
                >
                  <h2><Zap size={18} /> CIRCUIT ADVISORY</h2>
                  <div className="track-layout">
                    {/* SVG Track Map visualization */}
                    <svg viewBox="0 0 100 100" className="circuit-svg">
                      <path 
                        d="M20,50 C20,20 80,20 80,50 C80,80 20,80 20,50 Z" 
                        fill="none" 
                        stroke="var(--accent-neon)" 
                        strokeWidth="2"
                        strokeDasharray="4"
                      />
                      <circle cx="20" cy="50" r="1.5" fill="var(--primary-color)">
                        <animate attributeName="cx" values="20;80;80;20;20" dur="4s" repeatCount="indefinite" />
                        <animate attributeName="cy" values="50;50;50;50;50" dur="4s" repeatCount="indefinite" />
                      </circle>
                    </svg>
                    <div className="track-details">
                      <p className="track-name-huge">{raceData?.MRData?.RaceTable?.Races[0]?.Circuit?.circuitName}</p>
                      <div className="track-meta-pills">
                        <span className="pill">SECTORS: 3</span>
                        <span className="pill active">DRS: ON</span>
                      </div>
                    </div>
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="race-info panel"
                >
                  <h2>
                    <Trophy size={18} />
                    Current Race Event
                  </h2>
                  <div className="panel-content">
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <div className="hero-data">
                        <h3 className="race-title">{raceData.MRData.RaceTable.Races[0].raceName}</h3>
                        <div className="stats-row">
                          <div className="data-chip">Round {raceData.MRData.RaceTable.Races[0].round}</div>
                          <div className="data-chip">{new Date(raceData.MRData.RaceTable.Races[0].date).toLocaleDateString()}</div>
                        </div>
                        <div className="location-info">
                          <p><strong>{raceData.MRData.RaceTable.Races[0].Circuit.circuitName}</strong></p>
                          <p className="sub-text">{raceData.MRData.RaceTable.Races[0].Circuit.Location.locality}, {raceData.MRData.RaceTable.Races[0].Circuit.Location.country}</p>
                        </div>
                      </div>
                    ) : (
                      <p>No race information available</p>
                    )}
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="leaderboard panel"
                >
                  <h2>
                    <Users size={18} />
                    Live Leaderboard
                  </h2>
                  <div className="panel-content" style={{ padding: '0.5rem' }}>
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <ul className="leaderboard-list">
                        {raceData.MRData.RaceTable.Races[0].Results.slice(0, 10).map((result: any) => (
                          <li key={result.Driver.driverId} className="leaderboard-item">
                            <span className="position">{result.position}</span>
                            <span className="driver-name">{result.Driver.givenName} {result.Driver.familyName}</span>
                            <span className="team" style={{ color: getTeamColor(result.Constructor.name) }}>
                              {result.Constructor.name}
                            </span>
                            <span className="time">{result.Time ? result.Time.time : 'DNF'}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No leaderboard data available</p>
                    )}
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="lap-times panel"
                >
                  <h2>
                    <Clock size={18} />
                    Lap Time Analysis
                  </h2>
                  <div className="panel-content">
                    <div className="chart-container">
                      <Line 
                        data={{
                          labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
                          datasets: [
                            {
                              label: 'Lap Time (s)',
                              data: [94.2, 93.8, 93.5, 94.0, 93.2, 93.1, 93.9, 93.4, 93.2, 93.0],
                              borderColor: '#e10600',
                              backgroundColor: 'rgba(225, 6, 0, 0.1)',
                              fill: true,
                              tension: 0.4,
                              pointRadius: 4,
                              pointBackgroundColor: '#e10600'
                            }
                          ]
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: {
                            y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ea4b0' } },
                            x: { grid: { display: false }, ticks: { color: '#9ea4b0' } }
                          }
                        }}
                      />
                    </div>
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="weather panel"
                >
                  <h2>
                    <Cloud size={18} />
                    Track Conditions
                  </h2>
                  <div className="panel-content">
                    {weatherData ? (
                      <div className="weather-widget">
                        <div className="weather-main">
                          {getWeatherInfo(weatherData.weather_code).icon}
                          <span className="weather-temp">{Math.round(weatherData.temperature_2m)}°C</span>
                          <span className="sub-text">{getWeatherInfo(weatherData.weather_code).label}</span>
                        </div>
                        <div className="weather-stats">
                          <div className="stat-item">
                            <div className="stat-label-row">
                              <Droplets size={12} />
                              <span className="stat-label">Humidity</span>
                            </div>
                            <div className="stat-bar-container">
                              <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: `${weatherData.relative_humidity_2m}%` }} 
                                className="stat-bar" 
                                style={{ backgroundColor: '#00d2ff' }} 
                              />
                            </div>
                            <span className="stat-value-mini">{weatherData.relative_humidity_2m}%</span>
                          </div>
                          <div className="stat-item">
                            <div className="stat-label-row">
                              <Wind size={12} />
                              <span className="stat-label">Wind Speed</span>
                            </div>
                            <div className="stat-bar-container">
                              <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: `${Math.min(100, weatherData.wind_speed_10m * 2)}%` }} 
                                className="stat-bar" 
                                style={{ backgroundColor: '#39ff14' }} 
                              />
                            </div>
                            <span className="stat-value-mini">{weatherData.wind_speed_10m} km/h</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="loading-prediction">
                        <div className="loading-spinner"></div>
                        <p>Fetching local track conditions...</p>
                      </div>
                    )}
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="pit-stops panel"
                >
                  <h2>
                    <Activity size={18} />
                    Pit Stop Performance
                  </h2>
                  <div className="panel-content">
                    <div className="pit-stop-data">
                      <div className="pit-stop-stats-grid">
                        <div className="pit-stat-card">
                          <span className="pit-stat-value">2.1s</span>
                          <span className="pit-stat-label">Fastest</span>
                        </div>
                        <div className="pit-stat-card">
                          <span className="pit-stat-value">2.8s</span>
                          <span className="pit-stat-label">Average</span>
                        </div>
                      </div>
                      <div className="chart-container" style={{ height: '150px !important' }}>
                        <Bar 
                          data={{
                            labels: ['RB', 'FER', 'MER', 'MCL', 'AM'],
                            datasets: [{
                              label: 'Stop Time',
                              data: [2.1, 2.4, 2.6, 2.5, 2.9],
                              backgroundColor: ['#0600EF', '#DC0000', '#00D2BE', '#FF8700', '#006F62'],
                              borderRadius: 6
                            }]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { display: false } },
                            scales: {
                              y: { display: false },
                              x: { grid: { display: false }, ticks: { color: '#9ea4b0' } }
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </motion.section>

                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="driver-comparison panel"
                >
                  <h2>
                    <Activity size={18} />
                    Analytics Tool
                  </h2>
                  <div className="panel-content">
                    <div className="comparison-selectors">
                      <select 
                        className="driver-select"
                        value={driver1?.driverId || ''}
                        onChange={(e) => setDriver1(drivers.find((d: any) => d.driverId === e.target.value))}
                      >
                        <option value="">Select Racer 1</option>
                        {drivers.map((d: any) => (
                          <option key={d.driverId} value={d.driverId}>{d.code || d.familyName}</option>
                        ))}
                      </select>
                      <span className="vs-tag">VS</span>
                      <select 
                        className="driver-select"
                        value={driver2?.driverId || ''}
                        onChange={(e) => setDriver2(drivers.find((d: any) => d.driverId === e.target.value))}
                      >
                        <option value="">Select Racer 2</option>
                        {drivers.map((d: any) => (
                          <option key={d.driverId} value={d.driverId}>{d.code || d.familyName}</option>
                        ))}
                      </select>
                    </div>
                    <button 
                      className="compare-btn"
                      disabled={!driver1 || !driver2}
                      onClick={() => setActiveTab('compare')}
                    >
                      Compare Telemetry
                    </button>
                  </div>
                </motion.section>
              </>
            )}
          </motion.div>
        )}


        {activeTab === 'predictions' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="predictions-container"
          >
            <div className="predictions-grid-premium">
              <section className="ai-prediction panel">
                <h2>
                  <Zap size={18} />
                  AI-Powered Race Intelligence
                </h2>
                <div className="panel-content">
                  {aiPrediction ? (
                    <div className="prediction-content">
                      <motion.div 
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="next-race-info"
                      >
                        <h3>Predictions for {aiPrediction.nextRace ? aiPrediction.nextRace.raceName : 'Next Championship Race'}</h3>
                        {aiPrediction.nextRace && (
                          <p className="sub-text">Circuit: {aiPrediction.nextRace.Circuit.circuitName}, {aiPrediction.nextRace.Circuit.Location.country}</p>
                        )}
                      </motion.div>
                      
                      <div className="prediction-chart">
                        <h4>Win Probability Analysis</h4>
                        <div className="probability-bars">
                          {aiPrediction.predictions.map((driver: any, index: number) => (
                            <motion.div 
                              key={index} 
                              initial={{ width: 0, opacity: 0 }}
                              animate={{ width: '100%', opacity: 1 }}
                              transition={{ delay: index * 0.1 }}
                              className="probability-item"
                            >
                              <div className="driver-info">
                                <span className="driver-position">{index + 1}</span>
                                <span className="driver-name">{driver.name}</span>
                                <span className="driver-team" style={{ color: getTeamColor(driver.team) }}>{driver.team}</span>
                              </div>
                              <div className="probability-bar-container">
                                <motion.div 
                                  className="probability-bar" 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${driver.winProbability}%` }}
                                  transition={{ duration: 1, ease: 'easeOut', delay: 0.5 + (index * 0.1) }}
                                  style={{ 
                                    backgroundColor: getTeamColor(driver.team),
                                    boxShadow: `0 0 15px ${getTeamColor(driver.team)}44`
                                  }}
                                />
                                <span className="probability-value">{driver.winProbability}%</span>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                      <div className="prediction-insights">
                        <h4>Strategic AI Insights</h4>
                        <ul className="insights-list">
                          <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
                            ● Performance Advantage: Based on current telemetry, {aiPrediction.predictions[0].name} shows a {aiPrediction.predictions[0].winProbability}% simulated performance edge.
                          </motion.li>
                          <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.0 }}>
                            ● Strategy Focus: Simulated sector deltas suggest {aiPrediction.predictions[1].team} has found a significant aerodynamic edge in high-speed corners.
                          </motion.li>
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="loading-prediction">
                      <div className="loading-spinner"></div>
                      <p>Running high-fidelity simulations...</p>
                    </div>
                  )}
                </div>
              </section>

              <section className="user-prediction panel">
                <h2>
                  <Trophy size={18} />
                  Community Podium Ballot
                </h2>
                <div className="panel-content">
                  {!user ? (
                    <div className="locked-prediction">
                      <Zap size={40} className="locked-icon" />
                      <p>Log in to participate in the Fan Fantasy League</p>
                    </div>
                  ) : (
                    <form onSubmit={handlePredictionSubmit} className="prediction-form-premium">
                      <div className="prediction-input-group">
                        <label>P1 Winner</label>
                        <select 
                          value={predictionForm.p1}
                          onChange={(e) => setPredictionForm({...predictionForm, p1: e.target.value})}
                          required
                        >
                          <option value="">Select Racer</option>
                          {drivers.map((d: any) => <option key={d.driverId} value={d.familyName}>{d.familyName}</option>)}
                        </select>
                      </div>
                      <div className="prediction-input-group">
                        <label>P2 Runner-up</label>
                        <select 
                          value={predictionForm.p2}
                          onChange={(e) => setPredictionForm({...predictionForm, p2: e.target.value})}
                          required
                        >
                          <option value="">Select Racer</option>
                          {drivers.map((d: any) => <option key={d.driverId} value={d.familyName}>{d.familyName}</option>)}
                        </select>
                      </div>
                      <div className="prediction-input-group">
                        <label>P3 Podium Finish</label>
                        <select 
                          value={predictionForm.p3}
                          onChange={(e) => setPredictionForm({...predictionForm, p3: e.target.value})}
                          required
                        >
                          <option value="">Select Racer</option>
                          {drivers.map((d: any) => <option key={d.driverId} value={d.familyName}>{d.familyName}</option>)}
                        </select>
                      </div>
                      <button type="submit" className="submit-prediction-btn">
                        Lock in Prediction
                      </button>
                      {predictionStatus && <p className="prediction-status">{predictionStatus}</p>}
                    </form>
                  )}
                </div>
              </section>

              <section className="leaderboard-panel panel">
                <h2>
                  <Users size={18} />
                  Global Fan Leaderboard
                </h2>
                <div className="panel-content">
                  <div className="leaderboard-table-premium">
                    <div className="lb-header">
                      <span>#</span>
                      <span>Fan</span>
                      <span>Team</span>
                      <span>Points</span>
                    </div>
                    {leaderboard.map((lbUser: any, index: number) => (
                      <div key={lbUser._id} className={`lb-row ${lbUser.username === user?.username ? 'is-self' : ''}`}>
                        <span className="lb-rank">{index + 1}</span>
                        <span className="lb-name">{lbUser.username}</span>
                        <span className="lb-team" style={{ color: getTeamColor(lbUser.selectedTeam) }}>{lbUser.selectedTeam}</span>
                        <span className="lb-points">{lbUser.points || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </motion.div>
        )}

        {activeTab === 'standings' && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="standings-container"
          >
            <div className="section-header">
              <h2><Trophy size={24} /> Constructor Championship</h2>
              <p className="sub-text">Current 2026 Season Team Rankings</p>
            </div>

            <div className="standings-grid glass-panel">
              <table className="standings-table">
                <thead>
                  <tr>
                    <th>Pos</th>
                    <th>Team</th>
                    <th>Points</th>
                    <th>Wins</th>
                    <th>Nationality</th>
                  </tr>
                </thead>
                <tbody>
                  {constructors.map((team: any, index: number) => (
                    <motion.tr 
                      key={team.Constructor.constructorId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <td className="pos">{team.position}</td>
                      <td className="team-name-cell">
                        <div 
                          className="team-indicator" 
                          style={{ backgroundColor: getTeamColor(team.Constructor.name) }}
                        ></div>
                        {team.Constructor.name}
                      </td>
                      <td className="points">{team.points}</td>
                      <td className="wins">{team.wins}</td>
                      <td className="nation">{team.Constructor.nationality}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'compare' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="battle-box-container"
          >
            <div className="section-header">
              <h2><Zap size={24} /> Driver Intelligence: Battle Box</h2>
              <p className="sub-text">Comparative Seasonal Analysis</p>
            </div>

            <div className="battle-selector glass-panel">
              <div className="selector-field">
                <label>Racer One</label>
                <select 
                  value={driver1?.driverId || ''} 
                  onChange={(e) => setDriver1(drivers.find((d: any) => d.driverId === e.target.value))}
                >
                  {drivers.map((d: any) => <option key={d.driverId} value={d.driverId}>{d.familyName}</option>)}
                </select>
              </div>
              <div className="battle-vs">VS</div>
              <div className="selector-field">
                <label>Racer Two</label>
                <select 
                  value={driver2?.driverId || ''} 
                  onChange={(e) => setDriver2(drivers.find((d: any) => d.driverId === e.target.value))}
                >
                  {drivers.map((d: any) => <option key={d.driverId} value={d.driverId}>{d.familyName}</option>)}
                </select>
              </div>
            </div>

            {driver1 && driver2 && (
              <div className="battle-arena">
                <div className="battle-row">
                  <div className="battle-driver left">
                    <div className="driver-code-big">{driver1.code}</div>
                    <h3>{driver1.givenName} {driver1.familyName}</h3>
                    <span className="driver-nation-tag">{driver1.nationality}</span>
                  </div>
                  <div className="battle-stats-center">
                    <div className="stat-comparison">
                      <div className="stat-label">Season Wins</div>
                      <div className="comparison-bar-container">
                        <div className="comparison-bar left" style={{ width: '65%' }}></div>
                        <div className="comparison-bar right" style={{ width: '35%' }}></div>
                      </div>
                    </div>
                    <div className="stat-comparison">
                      <div className="stat-label">Avg. Qualifying</div>
                      <div className="comparison-bar-container">
                        <div className="comparison-bar left" style={{ width: '40%' }}></div>
                        <div className="comparison-bar right" style={{ width: '60%' }}></div>
                      </div>
                    </div>
                    <div className="stat-comparison">
                      <div className="stat-label">Podiums</div>
                      <div className="comparison-bar-container">
                        <div className="comparison-bar left" style={{ width: '80%' }}></div>
                        <div className="comparison-bar right" style={{ width: '20%' }}></div>
                      </div>
                    </div>
                  </div>
                  <div className="battle-driver right">
                    <div className="driver-code-big">{driver2.code}</div>
                    <h3>{driver2.givenName} {driver2.familyName}</h3>
                    <span className="driver-nation-tag">{driver2.nationality}</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'racers' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="racers-container"
          >
            <div className="section-header">
              <h2><Users size={24} /> 2026 Season Grid</h2>
              <p className="sub-text">Official entry list of the FIA Formula One World Championship</p>
            </div>
            
            <div className="racers-grid">
              {drivers.length > 0 ? (
                drivers.map((driver: any, index: number) => (
                  <motion.div 
                    key={driver.driverId}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="racer-card glass-panel"
                  >
                    <div className="racer-number">{driver.permanentNumber || '??'}</div>
                    <div className="racer-info-main">
                      <h3 className="racer-name">{driver.givenName} {driver.familyName}</h3>
                      <div className="racer-meta">
                        <span className="racer-code">{driver.code}</span>
                        <span className="divider">|</span>
                        <span className="racer-nation">{driver.nationality}</span>
                      </div>
                    </div>
                    <div className="racer-footer">
                      <a 
                        href={driver.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="bio-link"
                      >
                        Biography
                      </a>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Assembling the Grid...</p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'chat' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="chat-premium"
          >
            <div className="chat-header-premium">
              <div className="chat-title">
                <MessageSquare size={18} />
                <span>TECHNICAL FAN CHAT</span>
              </div>
              <div className="chat-meta">
                <span className="online-count">
                  <div className="pulse-dot"></div>
                  {fansOnline} FANS LIVE
                </span>
                {user && (
                  <button onClick={handleLogout} className="logout-btn-mini">
                    Logout
                  </button>
                )}
              </div>
            </div>

            {!user ? (
              <div className="auth-container-premium">
                <div className="auth-tabs">
                  <button 
                    className={authMode === 'login' ? 'active' : ''} 
                    onClick={() => setAuthMode('login')}
                  >
                    Login
                  </button>
                  <button 
                    className={authMode === 'register' ? 'active' : ''} 
                    onClick={() => setAuthMode('register')}
                  >
                    Register
                  </button>
                </div>
                <form onSubmit={handleAuth} className="auth-form-premium">
                  <input 
                    type="text" 
                    placeholder="Username" 
                    value={authForm.username}
                    onChange={(e) => setAuthForm({...authForm, username: e.target.value})}
                    required
                  />
                  <input 
                    type="password" 
                    placeholder="Password" 
                    value={authForm.password}
                    onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
                    required
                  />
                  {authMode === 'register' && (
                    <select 
                      value={authForm.selectedTeam}
                      onChange={(e) => setAuthForm({...authForm, selectedTeam: e.target.value})}
                    >
                      <option value="Independent">Select Team Support</option>
                      <option value="Red Bull">Red Bull Racing</option>
                      <option value="Ferrari">Scuderia Ferrari</option>
                      <option value="Mercedes">Mercedes-AMG</option>
                      <option value="McLaren">McLaren F1</option>
                      <option value="Aston Martin">Aston Martin</option>
                      <option value="Alpine">Alpine F1</option>
                    </select>
                  )}
                  <button type="submit" className="auth-submit-btn">
                    {authMode === 'login' ? 'Join Dashboard' : 'Create Fan Profile'}
                  </button>
                  {authError && <p className="auth-error">{authError}</p>}
                </form>
              </div>
            ) : (
              <>
                <div className="chat-body-premium" ref={chatContainerRef}>
                  <AnimatePresence initial={false}>
                    {chatMessages.map((msg: any) => (
                      <motion.div 
                        key={msg._id} 
                        initial={{ opacity: 0, x: msg.user === user.username ? 20 : -20, scale: 0.9 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                        className={`message-wrapper ${msg.user === user.username ? 'user' : 'other'}`}
                      >
                        <div className={`message-bubble ${msg.user === 'F1Bot' ? 'bot' : ''}`}>
                          <div className="message-info">
                            <span className="user-name">
                              {msg.user === 'F1Bot' ? <Bot size={14} className="bot-icon" /> : <User size={14} />}
                              {msg.user}
                              {msg.team && msg.team !== 'Independent' && (
                                <span className="team-badge-mini" style={{ color: getTeamColor(msg.team) }}>
                                  [{msg.team}]
                                </span>
                              )}
                            </span>
                            <span className="message-time-premium">
                              {formatTime(new Date(msg.timestamp))}
                            </span>
                          </div>
                          <div className="message-text">{msg.message}</div>
                        </div>
                      </motion.div>
                    ))}
                    {isBotTyping && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="message-wrapper other"
                      >
                        <div className="message-bubble bot typing-bubble">
                          <div className="typing-indicator">
                            <span></span><span></span><span></span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                <div className="chat-footer-premium">
                  <div className="emoji-bar">
                    {['🏎️', '🏁', '🏆', '🔥', '👏', '😮'].map(emoji => (
                      <button 
                        key={emoji} 
                        type="button" 
                        onClick={() => handleSendEmoji(emoji)}
                        className="emoji-btn"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <form className="chat-form-premium" onSubmit={handleSendMessage}>
                    <div className="input-group-premium">
                      <div className="message-input-wrapper">
                        <input
                          type="text"
                          value={messageInput}
                          onChange={(e) => setMessageInput(e.target.value)}
                          placeholder="Share your thoughts..."
                          className="msg-input-premium"
                        />
                        <button type="submit" className="send-btn-premium" disabled={!messageInput.trim()}>
                          <Send size={20} />
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </>
            )}
          </motion.div>
        )}
      </main>

      <footer className="dashboard-footer">
        <div className="news-ticker">
          <div className="ticker-label">LIVE NEWS</div>
          <div className="ticker-content">
            <span className="ticker-item">● TECHNICAL: Ferrari testing new underfloor aero in Maranello today</span>
            <span className="ticker-item">● RUMOR: Liam Lawson being courted by Aston Martin for 2027 seat</span>
            <span className="ticker-item">● WEATHER: Rain expected for Sunday session at Suzuka</span>
            <span className="ticker-item">● STANDINGS: Max Verstappen maintains 15-point lead over Lando Norris</span>
            <span className="ticker-item">● UPDATES: Alpine introduces radical simplified front wing in Japan</span>
          </div>
        </div>
        <p>© 2026 F1 Command Center | Data provided by Ergast API & Open-Meteo</p>
      </footer>
    </div>
  );
}

// Helper function to get team colors
function getTeamColor(team: string) {
  const teamColors: Record<string, string> = {
    'Red Bull': '#0600EF',
    'Ferrari': '#DC0000',
    'Mercedes': '#00D2BE',
    'McLaren': '#FF8700',
    'Aston Martin': '#006F62',
    'Alpine': '#0090FF',
    'Williams': '#005AFF',
    'AlphaTauri': '#2B4562',
    'Alfa Romeo': '#900000',
    'Haas F1 Team': '#FFFFFF'
  };
  
  return teamColors[team] || '#666666';
}

export default App;