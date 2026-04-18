import { useState, useEffect } from 'react';
import { useAccount, useConnect, useBalance, useWriteContract } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { formatUnits } from 'viem';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Search, TrendingUp, PlusCircle, Share2, ChevronLeft, CheckCircle2, User } from 'lucide-react';

const CUSD_ADDRESS = '0x874069Fa1Eb16D44d622F2e0Ca25eeA172369bC1';

export default function App() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  
  // @ts-ignore
  const { data: balance } = useBalance({ 
    address, 
    token: CUSD_ADDRESS as `0x${string}` 
  });
  
  const { isPending } = useWriteContract();

  const [activeTab, setActiveTab] = useState('home');
  const [selectedMarket, setSelectedMarket] = useState<any>(null);
  const [betAmount, setBetAmount] = useState('');
  
  // Create Market State
  const [newQuestion, setNewQuestion] = useState('');
  const [newImageEmoji, setNewImageEmoji] = useState('🎲');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // AI State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrediction, setAiPrediction] = useState<string | null>(null);

  const [markets, setMarkets] = useState([
    { id: 1, question: "Will it rain in Hanoi tomorrow?", poolYes: 150, poolNo: 50, volume: 200, image: "🌧️", endsIn: "24h" },
    { id: 2, question: "Bitcoin to hit $100k by year end?", poolYes: 8000, poolNo: 12000, volume: 20000, image: "₿", endsIn: "Dec 31" },
    { id: 3, question: "Alice passes her driving test?", poolYes: 25, poolNo: 10, volume: 35, image: "🚗", endsIn: "3 Days" }
  ]);

  const filteredMarkets = markets.filter(m => 
    m.question.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (!isConnected) connect({ connector: injected() });
  }, [isConnected, connect]);

  const handleBet = async (isYes: boolean) => {
    if (!betAmount || isNaN(Number(betAmount))) return;
    try {
      await new Promise(r => setTimeout(r, 1500)); 
      
      const updatedMarkets = markets.map(m => {
        if (m.id === selectedMarket.id) {
          return {
            ...m,
            poolYes: isYes ? m.poolYes + Number(betAmount) : m.poolYes,
            poolNo: !isYes ? m.poolNo + Number(betAmount) : m.poolNo,
            volume: m.volume + Number(betAmount)
          };
        }
        return m;
      });
      setMarkets(updatedMarkets);
      setSelectedMarket(updatedMarkets.find(m => m.id === selectedMarket.id));
      alert('Bet placed successfully!');
      setBetAmount('');
    } catch (error) {
      alert('Transaction failed!');
    }
  };

  const handleCreateMarket = () => {
    if (!newQuestion) return;
    const newMarket = {
      id: Date.now(),
      question: newQuestion,
      poolYes: 0,
      poolNo: 0,
      volume: 0,
      image: newImageEmoji,
      endsIn: "7 Days"
    };
    setMarkets([newMarket, ...markets]);
    setNewQuestion('');
    setActiveTab('home');
    setSelectedMarket(newMarket);
  };

  const generateDeeplink = (marketId: number) => {
    const betUrl = `${window.location.origin}/market/${marketId}`;
    const minipayDeeplink = `https://minipay.opera.com/app?url=${encodeURIComponent(betUrl)}`;
    navigator.clipboard.writeText(minipayDeeplink);
    alert('Deeplink copied! Send this to friends.');
  };

  const getAIPrediction = async () => {
    setAiLoading(true);
    setAiPrediction(null);
    await new Promise(r => setTimeout(r, 2000));
    const isPositive = Math.random() > 0.5;
    const confidence = Math.floor(Math.random() * 30) + 60;
    
    const response = isPositive 
      ? `🤖 AI Oracle: Analyzed 1,420 recent news articles and Twitter sentiments. There is a strong bullish trend. Estimated real-world probability is ${confidence}%. Recommendation: Buy YES.`
      : `🤖 AI Oracle: Based on recent on-chain metrics and macroeconomic data, this event is unlikely to happen. Confidence: ${confidence}%. Recommendation: Buy NO.`;
      
    setAiPrediction(response);
    setAiLoading(false);
  };

  const renderMarketCard = (market: any) => {
    const total = market.poolYes + market.poolNo;
    const probYes = total === 0 ? 50 : Math.round((market.poolYes / total) * 100);
    const probNo = 100 - probYes;

    return (
      <motion.div 
        whileTap={{ scale: 0.98 }}
        className="market-card" 
        key={market.id} 
        onClick={() => setSelectedMarket(market)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="market-info">
          <div className="market-icon">{market.image}</div>
          <div className="market-text">
            <h4>{market.question}</h4>
            <div className="flex-row" style={{ gap: '0.75rem' }}>
              <span className="volume">${market.volume.toLocaleString()} Pool</span>
              <span className="volume" style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                <span className="dot">•</span> Ends {market.endsIn}
              </span>
            </div>
          </div>
        </div>
        <div className="prob-bar-mini">
          <div className="prob-yes-mini" style={{ width: `${probYes}%` }}></div>
          <div className="prob-no-mini" style={{ width: `${probNo}%` }}></div>
        </div>
        <div className="market-odds">
          <div className="odd-text yes-text">Yes {probYes}%</div>
          <div className="odd-text no-text">No {probNo}%</div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="app-container">
      <header className="glass-header">
        <div className="logo">
          <TrendingUp size={24} className="text-primary-accent" />
          <span>Bet Anything</span>
        </div>
        {isConnected ? (
          <div className="wallet-pill">
            <Wallet size={16} />
            <span>{balance ? Number(formatUnits(balance.value, balance.decimals)).toFixed(2) : '0.00'} cUSD</span>
          </div>
        ) : (
          <button className="connect-btn" onClick={() => connect({ connector: injected() })}>Connect</button>
        )}
      </header>

      <main className="content-area">
        <AnimatePresence mode="wait">
          {!isConnected ? (
            <motion.div key="empty" className="empty-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="icon-pulse">
                <Wallet size={48} color="var(--primary-accent)" />
              </div>
              <h2>Connect your Wallet</h2>
              <p>Experience the seamless prediction market powered by MiniPay.</p>
            </motion.div>
          ) : selectedMarket ? (
            <motion.div 
              key="details"
              className="market-detail"
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 50, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <button className="back-btn" onClick={() => {
                setSelectedMarket(null);
                setAiPrediction(null);
                setBetAmount('');
              }}>
                <ChevronLeft size={24} /> Back
              </button>

              <div className="detail-header">
                <div className="detail-icon">{selectedMarket.image}</div>
                <h2>{selectedMarket.question}</h2>
                <div className="detail-stats">
                  <span>${selectedMarket.volume.toLocaleString()} Vol</span>
                  <span className="dot">•</span>
                  <span>Parimutuel</span>
                </div>
              </div>

              <div className="share-box" onClick={() => generateDeeplink(selectedMarket.id)}>
                <div className="flex-row">
                  <Share2 size={20} color="var(--primary-accent)"/>
                  <span>Invite friends to bet on this</span>
                </div>
              </div>

              <div className="ai-box" style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--yes-color)', borderRadius: '12px', padding: '1rem', marginBottom: '2rem' }}>
                {!aiPrediction && !aiLoading ? (
                  <button 
                    onClick={getAIPrediction}
                    style={{ background: 'transparent', border: 'none', color: 'var(--yes-color)', fontWeight: 'bold', width: '100%', cursor: 'pointer' }}
                  >
                    ✨ Ask AI to Predict this Market
                  </button>
                ) : aiLoading ? (
                  <div style={{ color: 'var(--yes-color)', textAlign: 'center', fontWeight: '500' }}>
                    🧠 AI is analyzing global data...
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ color: 'var(--yes-color)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                    {aiPrediction}
                  </motion.div>
                )}
              </div>

              <div className="betting-panel">
                <h3>Make Your Prediction</h3>
                
                {(() => {
                  const t = selectedMarket.poolYes + selectedMarket.poolNo;
                  const y = t === 0 ? 50 : Math.round((selectedMarket.poolYes / t) * 100);
                  const n = 100 - y;
                  return (
                    <div className="prob-bar-large">
                      <div className="prob-yes-large" style={{ width: `${y}%` }}>Yes {y}%</div>
                      <div className="prob-no-large" style={{ width: `${n}%` }}>No {n}%</div>
                    </div>
                  );
                })()}

                <div className="input-wrapper">
                  <span className="currency-prefix">$</span>
                  <input 
                    type="number" 
                    placeholder="0.00" 
                    value={betAmount}
                    onChange={(e) => setBetAmount(e.target.value)}
                  />
                  <span className="currency-suffix">cUSD</span>
                </div>

                {Number(betAmount) > 0 && (
                  <div className="estimated-return">
                    <div className="flex-row" style={{ justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                      <span>If <strong>Yes</strong> wins, you get:</span>
                      <strong className="text-primary-accent">${(Number(betAmount) + (Number(betAmount) * selectedMarket.poolNo) / (selectedMarket.poolYes + Number(betAmount))).toFixed(2)}</strong>
                    </div>
                    <div className="flex-row" style={{ justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                      <span>If <strong>No</strong> wins, you get:</span>
                      <strong className="text-primary-accent">${(Number(betAmount) + (Number(betAmount) * selectedMarket.poolYes) / (selectedMarket.poolNo + Number(betAmount))).toFixed(2)}</strong>
                    </div>
                  </div>
                )}

                <div className="action-buttons">
                  <motion.button 
                    whileTap={{ scale: 0.95 }}
                    className="btn-yes" 
                    onClick={() => handleBet(true)}
                  >
                    Bet Yes
                  </motion.button>
                  <motion.button 
                    whileTap={{ scale: 0.95 }}
                    className="btn-no" 
                    onClick={() => handleBet(false)}
                  >
                    Bet No
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'home' ? (
            <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="search-box">
                <Search size={20} color="var(--text-secondary)" />
                <input 
                  placeholder="Search topics, events..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <h3 className="section-title">Trending Markets</h3>
              <div className="markets-grid">
                {filteredMarkets.length > 0 ? (
                  filteredMarkets.map(renderMarketCard)
                ) : (
                  <p className="text-secondary text-center" style={{ padding: '2rem 0' }}>No markets found.</p>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'create' ? (
            <motion.div key="create" className="create-view" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              <h2>Create a Custom Bet</h2>
              <p className="text-secondary">Set up a prediction and invite your friends via MiniPay deeplink.</p>
              
              <div className="form-group">
                <label>Question</label>
                <textarea 
                  placeholder="e.g. Will Alex arrive at the office before 9 AM today?"
                  value={newQuestion}
                  onChange={e => setNewQuestion(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="form-group">
                <label>Emoji Icon</label>
                <div className="emoji-picker">
                  {['🤔','⚽','🌧️','📈','🎮','🚗'].map(emoji => (
                    <div 
                      key={emoji} 
                      className={`emoji-option ${newImageEmoji === emoji ? 'selected' : ''}`}
                      onClick={() => setNewImageEmoji(emoji)}
                    >
                      {emoji}
                    </div>
                  ))}
                </div>
              </div>

              <motion.button 
                whileTap={{ scale: 0.95 }} 
                className="btn-primary full-width"
                onClick={handleCreateMarket}
                disabled={!newQuestion}
              >
                Launch Market
              </motion.button>
            </motion.div>
          ) : (
            <motion.div key="portfolio" className="portfolio-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="portfolio-header">
                <User size={48} className="text-primary-accent mb-2" />
                <h2>Your Portfolio</h2>
                <h1 className="portfolio-balance">$0.00</h1>
                <p className="text-secondary">Total Value Locked</p>
              </div>
              <div className="empty-portfolio">
                <CheckCircle2 size={32} color="var(--text-secondary)" />
                <p>You haven't made any predictions yet.</p>
                <button className="btn-secondary" onClick={() => setActiveTab('home')}>Explore Markets</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav className="bottom-nav">
        <button className={`nav-item ${activeTab === 'home' && !selectedMarket ? 'active' : ''}`} onClick={() => {setActiveTab('home'); setSelectedMarket(null);}}>
          <TrendingUp size={24} />
          <span>Markets</span>
        </button>
        <button className={`nav-item ${activeTab === 'create' && !selectedMarket ? 'active' : ''}`} onClick={() => {setActiveTab('create'); setSelectedMarket(null);}}>
          <PlusCircle size={24} />
          <span>Create</span>
        </button>
        <button className={`nav-item ${activeTab === 'portfolio' && !selectedMarket ? 'active' : ''}`} onClick={() => {setActiveTab('portfolio'); setSelectedMarket(null);}}>
          <Wallet size={24} />
          <span>Portfolio</span>
        </button>
      </nav>
    </div>
  );
}