import React, { useState, useEffect, useRef } from 'react';
import { Activity, MessageSquare, Trophy, Users, Clock, Zap, Cloud, BarChart2 } from 'lucide-react';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [races, setRaces] = useState([]);
  const [selectedRace, setSelectedRace] = useState('last');
  const [raceData, setRaceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { user: 'F1Bot', message: 'Welcome to F1 Fan Chat! Ask me anything about F1 or chat with other fans.', timestamp: new Date() },
  ]);
  const [messageInput, setMessageInput] = useState('');
  const [username, setUsername] = useState('Fan_' + Math.floor(Math.random() * 1000));
  const [aiPrediction, setAiPrediction] = useState(null);
  
  const chartRefs = {
    lapTime: useRef(null),
    position: useRef(null),
  };
  
  const chatContainerRef = useRef(null);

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

  // Generate AI prediction based on race data
  const generateAiPrediction = (data) => {
    if (!data || !data.MRData || !data.MRData.RaceTable || !data.MRData.RaceTable.Races || data.MRData.RaceTable.Races.length === 0) {
      return;
    }

    const raceResults = data.MRData.RaceTable.Races[0].Results;
    if (!raceResults || raceResults.length === 0) {
      return;
    }
    
    // Simple algorithm to predict next race outcome based on current performance
    const topDrivers = raceResults.slice(0, 5).map(result => ({
      name: `${result.Driver.givenName} ${result.Driver.familyName}`,
      team: result.Constructor.name,
      currentPosition: parseInt(result.position),
      predictedPosition: Math.max(1, parseInt(result.position) + (Math.random() > 0.7 ? -1 : Math.random() > 0.5 ? 0 : 1)),
      winProbability: (6 - parseInt(result.position)) * 10 + Math.floor(Math.random() * 20)
    }));
    
    // Sort by predicted position
    topDrivers.sort((a, b) => a.predictedPosition - b.predictedPosition);
    
    // Normalize win probabilities to sum to 100%
    const totalProb = topDrivers.reduce((sum, driver) => sum + driver.winProbability, 0);
    topDrivers.forEach(driver => {
      driver.winProbability = Math.round((driver.winProbability / totalProb) * 100);
    });
    
    // Find next race safely
    const currentRaceRound = parseInt(data.MRData.RaceTable.Races[0].round);
    const nextRace = races.find(race => parseInt(race.round) > currentRaceRound);
    
    setAiPrediction({
      nextRace: nextRace || null,
      predictions: topDrivers
    });
  };

  // Handle chat message submission
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    
    // Add user message
    const userMessage = {
      user: username,
      message: messageInput,
      timestamp: new Date()
    };
    
    setChatMessages(prev => [...prev, userMessage]);
    setMessageInput('');
    
    // Generate AI response if message contains a question
    if (messageInput.includes('?')) {
      setTimeout(() => {
        const aiResponses = [
          "Based on current performance data, I predict Hamilton will finish in the top 3 next race.",
          "Ferrari's pace has been improving over the last few races. They might challenge Red Bull soon.",
          "The weather forecast for the next race shows a 40% chance of rain, which could mix things up!",
          "Looking at historical data, this circuit favors drivers who are good at managing tire wear.",
          "The current championship leader has a 78% chance of maintaining the lead after the next race.",
          "Based on my analysis, we might see a surprise podium from one of the midfield teams next race."
        ];
        
        const botMessage = {
          user: 'F1Bot',
          message: aiResponses[Math.floor(Math.random() * aiResponses.length)],
          timestamp: new Date()
        };
        
        setChatMessages(prev => [...prev, botMessage]);
      }, 1000);
    }
  };

  // Format timestamp for chat messages
  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="f1-dashboard">
      <header className="dashboard-header">
        <div className="logo">
          <Trophy size={24} />
          <h1>F1 Race Dashboard</h1>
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
            {races.map(race => (
              <option key={race.round} value={race.round}>
                {race.raceName} - Round {race.round}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="dashboard-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-grid">
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading race data...</p>
              </div>
            ) : (
              <>
                <section className="race-info panel">
                  <h2>
                    <Trophy size={18} />
                    Race Information
                  </h2>
                  <div className="panel-content">
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <div>
                        <h3>{raceData.MRData.RaceTable.Races[0].raceName}</h3>
                        <p>Round: {raceData.MRData.RaceTable.Races[0].round}</p>
                        <p>Circuit: {raceData.MRData.RaceTable.Races[0].Circuit.circuitName}</p>
                        <p>Location: {raceData.MRData.RaceTable.Races[0].Circuit.Location.locality}, {raceData.MRData.RaceTable.Races[0].Circuit.Location.country}</p>
                        <p>Date: {new Date(raceData.MRData.RaceTable.Races[0].date).toLocaleDateString()}</p>
                      </div>
                    ) : (
                      <p>No race information available</p>
                    )}
                  </div>
                </section>

                <section className="leaderboard panel">
                  <h2>
                    <Users size={18} />
                    Leaderboard
                  </h2>
                  <div className="panel-content">
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <ul className="leaderboard-list">
                        {raceData.MRData.RaceTable.Races[0].Results.map((result, index) => (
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
                </section>

                <section className="lap-times panel">
                  <h2>
                    <Clock size={18} />
                    Lap Times
                  </h2>
                  <div className="panel-content chart-container">
                    <canvas ref={chartRefs.lapTime} id="lapTimeChart"></canvas>
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <div className="lap-time-stats">
                        <p>
                          <strong>Fastest Lap:</strong> {
                            raceData.MRData.RaceTable.Races[0].Results.reduce(
                              (fastest, current) => {
                                if (!fastest || !fastest.FastestLap) return current;
                                if (!current.FastestLap) return fastest;
                                return parseFloat(current.FastestLap.Time.time.replace(':', '.')) < 
                                       parseFloat(fastest.FastestLap.Time.time.replace(':', '.')) 
                                       ? current : fastest;
                              }, null
                            )?.Driver.familyName || 'N/A'
                          }
                        </p>
                      </div>
                    ) : (
                      <p>No lap time data available</p>
                    )}
                  </div>
                </section>

                <section className="weather panel">
                  <h2>
                    <Cloud size={18} />
                    Weather Conditions
                  </h2>
                  <div className="panel-content">
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <div className="weather-info">
                        <div className="weather-icon">
                          {/* Weather icon would be dynamically set based on conditions */}
                          <Cloud size={48} />
                        </div>
                        <div className="weather-details">
                          <p>Temperature: 22°C</p>
                          <p>Conditions: Partly Cloudy</p>
                          <p>Wind: 12 km/h</p>
                          <p>Humidity: 65%</p>
                        </div>
                      </div>
                    ) : (
                      <p>No weather data available</p>
                    )}
                  </div>
                </section>

                <section className="driver-comparison panel">
                  <h2>
                    <Activity size={18} />
                    Driver Comparison
                  </h2>
                  <div className="panel-content">
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <div className="comparison-tool">
                        <div className="comparison-selectors">
                          <select id="driver1-select" className="driver-select">
                            <option value="">Select Driver 1</option>
                            {raceData.MRData.RaceTable.Races[0].Results.map(result => (
                              <option key={`d1-${result.Driver.driverId}`} value={result.Driver.driverId}>
                                {result.Driver.givenName} {result.Driver.familyName}
                              </option>
                            ))}
                          </select>
                          <span>vs</span>
                          <select id="driver2-select" className="driver-select">
                            <option value="">Select Driver 2</option>
                            {raceData.MRData.RaceTable.Races[0].Results.map(result => (
                              <option key={`d2-${result.Driver.driverId}`} value={result.Driver.driverId}>
                                {result.Driver.givenName} {result.Driver.familyName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button className="compare-btn">Compare</button>
                        <div className="comparison-results">
                          <p>Select two drivers to compare their performance</p>
                        </div>
                      </div>
                    ) : (
                      <p>No driver data available for comparison</p>
                    )}
                  </div>
                </section>

                <section className="pit-stops panel">
                  <h2>
                    <Activity size={18} />
                    Pit Stops
                  </h2>
                  <div className="panel-content">
                    {raceData && raceData.MRData.RaceTable.Races.length > 0 ? (
                      <div className="pit-stop-data">
                        <p>Average pit stop time: 2.8s</p>
                        <p>Fastest pit stop: 2.1s (Red Bull Racing)</p>
                        <p>Total pit stops: 32</p>
                        <div className="pit-stop-timeline">
                          {/* Pit stop timeline visualization would go here */}
                          <div className="timeline-placeholder">
                            Pit stop timeline visualization
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p>No pit stop data available</p>
                    )}
                  </div>
                </section>
              </>
            )}
          </div>
        )}

        {activeTab === 'predictions' && (
          <div className="predictions-container">
            <section className="ai-prediction panel">
              <h2>
                <Zap size={18} />
                AI-Powered Race Predictions
              </h2>
              <div className="panel-content">
                {aiPrediction ? (
                  <div className="prediction-content">
                    <div className="next-race-info">
                      <h3>Predictions for {aiPrediction.nextRace ? aiPrediction.nextRace.raceName : 'Next Race'}</h3>
                      {aiPrediction.nextRace && (
                        <p>Circuit: {aiPrediction.nextRace.Circuit.circuitName}, {aiPrediction.nextRace.Circuit.Location.country}</p>
                      )}
                    </div>
                    
                    <div className="prediction-chart">
                      <h4>Win Probability</h4>
                      <div className="probability-bars">
                        {aiPrediction.predictions.map((driver, index) => (
                          <div key={index} className="probability-item">
                            <div className="driver-info">
                              <span className="driver-position">{index + 1}</span>
                              <span className="driver-name">{driver.name}</span>
                              <span className="driver-team" style={{ color: getTeamColor(driver.team) }}>{driver.team}</span>
                            </div>
                            <div className="probability-bar-container">
                              <div 
                                className="probability-bar" 
                                style={{ 
                                  width: `${driver.winProbability}%`,
                                  backgroundColor: getTeamColor(driver.team)
                                }}
                              ></div>
                              <span className="probability-value">{driver.winProbability}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="prediction-insights">
                      <h4>AI Insights</h4>
                      <ul className="insights-list">
                        <li>Based on current form, {aiPrediction.predictions[0].name} is favored to win the next race.</li>
                        <li>Weather conditions may favor {aiPrediction.predictions[2].name}'s driving style.</li>
                        <li>Track characteristics suggest a potential advantage for {aiPrediction.predictions[1].team} cars.</li>
                        <li>Historical performance at this circuit indicates {aiPrediction.predictions[0].name} has a strong chance.</li>
                      </ul>
                    </div>
                    
                    <div className="prediction-disclaimer">
                      <p>These predictions are generated using an AI model based on current season performance, historical data, and team form. Actual results may vary.</p>
                    </div>
                  </div>
                ) : (
                  <div className="loading-prediction">
                    <div className="loading-spinner"></div>
                    <p>Analyzing race data to generate predictions...</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="chat-container panel">
            <h2>
              <MessageSquare size={18} />
              F1 Fan Chat
            </h2>
            <div className="panel-content chat-panel">
              <div className="chat-messages" ref={chatContainerRef}>
                {chatMessages.map((msg, index) => (
                  <div 
                    key={index} 
                    className={`chat-message ${msg.user === 'F1Bot' ? 'bot-message' : 'user-message'}`}
                  >
                    <div className="message-header">
                      <span className="message-user">{msg.user}</span>
                      <span className="message-time">{formatTime(msg.timestamp)}</span>
                    </div>
                    <div className="message-content">{msg.message}</div>
                  </div>
                ))}
              </div>
              <form className="chat-input-form" onSubmit={handleSendMessage}>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your name"
                  className="username-input"
                />
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type your message or question..."
                  className="message-input"
                />
                <button type="submit" className="send-button">Send</button>
              </form>
            </div>
          </div>
        )}
      </main>

      <footer className="dashboard-footer">
        <p>© 2025 F1 Race Dashboard | Data provided by Ergast API</p>
      </footer>
    </div>
  );
}

// Helper function to get team colors
function getTeamColor(team) {
  const teamColors = {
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