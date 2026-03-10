import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Play, Trophy, RotateCcw, Keyboard, Globe } from 'lucide-react';
import Game from './components/Game';
import { GameState, PLAYER_CONFIGS, GameMode, PlayerConfig } from './types';
import { X } from 'lucide-react';
import { translations, Language } from './translations';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [gameMode, setGameMode] = useState<GameMode>('SURVIVAL');
  const [humanCount, setHumanCount] = useState(1);
  const [winnerId, setWinnerId] = useState<number | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [totalScores, setTotalScores] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [playerConfigs, setPlayerConfigs] = useState<PlayerConfig[]>(PLAYER_CONFIGS);
  const [language, setLanguage] = useState<Language>('en');
  const [isMobile, setIsMobile] = useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const t = translations[language];

  const startGame = (count: number) => {
    setHumanCount(count);
    setGameState('CONFIG');
    setWinnerId(null);
    setGameKey(prev => prev + 1);
    setCurrentLevel(1);
    setTotalScores({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  };

  const startPlaying = () => {
    setGameState('PLAYING');
  };

  const handleGameOver = (winner: number | null, sessionScores: Record<number, number>) => {
    // Update total scores
    setTotalScores(prev => {
      const next = { ...prev };
      Object.entries(sessionScores).forEach(([id, score]) => {
        next[Number(id)] = (next[Number(id)] || 0) + score;
      });
      return next;
    });

    if (currentLevel < 5) {
      setWinnerId(winner);
      setGameState('LEVEL_COMPLETE');
    } else {
      setWinnerId(winner);
      setGameState('GAMEOVER');
    }
  };

  const nextLevel = () => {
    setCurrentLevel(prev => prev + 1);
    setGameState('PLAYING');
    setGameKey(prev => prev + 1);
    setWinnerId(null);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 font-sans overflow-hidden">
      {/* Language Switcher - Only on Menu/Config/GameOver */}
      {(gameState === 'MENU' || gameState === 'CONFIG' || gameState === 'GAMEOVER' || gameState === 'LEVEL_COMPLETE') && (
        <div className="fixed top-4 right-4 z-50 flex gap-2">
          <div className="bg-zinc-900/90 border border-zinc-800 p-1 rounded-xl flex items-center gap-1 shadow-2xl backdrop-blur-md">
            <Globe size={14} className="ml-2 text-zinc-500" />
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-zinc-900 text-white text-[10px] font-bold uppercase tracking-widest outline-none cursor-pointer pr-2 py-1 rounded-lg"
            >
              <option value="en" className="bg-zinc-900 text-white">English</option>
              <option value="de" className="bg-zinc-900 text-white">Deutsch</option>
              <option value="fr" className="bg-zinc-900 text-white">Français</option>
              <option value="es" className="bg-zinc-900 text-white">Español</option>
              <option value="ru" className="bg-zinc-900 text-white">Русский</option>
              <option value="zh" className="bg-zinc-900 text-white">中文</option>
              <option value="ja" className="bg-zinc-900 text-white">日本語</option>
            </select>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {gameState === 'MENU' && (
          <motion.div 
            key="menu"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-md w-full space-y-8 text-center"
          >
            <div className="space-y-2">
              <h1 className="text-6xl font-black tracking-tighter italic uppercase text-yellow-400">
                {t.title.split(' ')[0]} <span className="text-white">{t.title.split(' ')[1]}</span>
              </h1>
              <p className="text-zinc-500 font-mono text-sm uppercase tracking-widest">
                {t.subtitle}
              </p>
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-zinc-400">
                  <Play size={20} />
                  <span className="text-sm font-bold uppercase tracking-tight">{t.selectMode}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setGameMode('SURVIVAL')}
                    className={`p-3 rounded-xl font-bold text-xs uppercase transition-all ${gameMode === 'SURVIVAL' ? 'bg-yellow-400 text-black shadow-[0_0_15px_rgba(250,204,21,0.3)]' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                  >
                    {t.survival}
                  </button>
                  <button
                    onClick={() => setGameMode('INFECTION')}
                    className={`p-3 rounded-xl font-bold text-xs uppercase transition-all ${gameMode === 'INFECTION' ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                  >
                    {t.infection}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-zinc-400 mb-4">
                <Users size={20} />
                <span className="text-sm font-bold uppercase tracking-tight">{t.selectPlayers}</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    onClick={() => startGame(num)}
                    className="group relative bg-zinc-800 hover:bg-yellow-400 hover:text-black transition-all duration-200 p-4 rounded-xl font-bold flex flex-col items-center gap-1"
                  >
                    <span className="text-2xl">{num}</span>
                    <span className="text-[10px] uppercase opacity-60 group-hover:opacity-100">
                      {num === 1 ? t.player : t.players}
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-zinc-800">
                <div className="flex items-center justify-center gap-2 text-zinc-500 mb-3">
                  <Keyboard size={16} />
                  <span className="text-[10px] uppercase font-bold tracking-widest">{t.controls}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-[10px] text-left font-mono text-zinc-400">
                  {PLAYER_CONFIGS.map(config => (
                    <div key={config.id} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
                      <span>{t.player} {config.id}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {gameState === 'CONFIG' && (
          <motion.div
            key="config"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="max-w-4xl w-full bg-zinc-900 border border-zinc-800 p-8 rounded-3xl space-y-8"
          >
            <div className="text-center space-y-2">
              <h2 className="text-4xl font-black italic tracking-tighter uppercase text-yellow-400">{t.configurePlayers}</h2>
              <p className="text-zinc-500 font-mono text-xs uppercase tracking-widest">{t.configureSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {playerConfigs.slice(0, humanCount).map((config, idx) => (
                <div key={config.id} className="bg-zinc-800/50 p-6 rounded-2xl border border-zinc-700 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-black italic uppercase text-zinc-300">{t.player} {config.id}</h3>
                    <input 
                      type="color" 
                      value={config.color}
                      onChange={(e) => {
                        const newConfigs = [...playerConfigs];
                        newConfigs[idx].color = e.target.value;
                        setPlayerConfigs(newConfigs);
                      }}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-none"
                    />
                  </div>
                  
                  {!isMobile && (
                    <div className="grid grid-cols-2 gap-4">
                      {Object.entries(config.keys).map(([dir, key]) => (
                        <div key={dir} className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">
                            {dir === 'up' ? t.up : dir === 'down' ? t.down : dir === 'left' ? t.left : t.right}
                          </label>
                          <input
                            type="text"
                            value={key}
                            readOnly
                            onKeyDown={(e) => {
                              e.preventDefault();
                              const newConfigs = [...playerConfigs];
                              (newConfigs[idx].keys as any)[dir] = e.key;
                              setPlayerConfigs(newConfigs);
                            }}
                            className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded-lg text-xs font-mono text-center focus:border-yellow-400 outline-none cursor-pointer"
                            placeholder="..."
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {isMobile && (
                    <div className="text-center py-4 text-zinc-500 font-mono text-[10px] uppercase tracking-widest">
                      Touch Controls Enabled
                    </div>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={startPlaying}
              className="w-full bg-yellow-400 text-black font-black py-4 rounded-xl uppercase italic tracking-tighter hover:bg-yellow-300 transition-all text-xl"
            >
              {t.startTournament}
            </button>
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <motion.div 
            key="game"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="relative w-full flex flex-col items-center"
          >
            {/* HUD Top Left: Scores */}
            <div className="fixed top-4 left-4 z-50 bg-zinc-900/90 border border-zinc-800 p-3 rounded-xl shadow-2xl backdrop-blur-md min-w-[140px]">
              <table className="w-full text-[10px] font-mono uppercase tracking-tighter">
                <thead>
                  <tr className="text-zinc-500 border-b border-zinc-800">
                    <th className="text-left pb-1">{t.player}</th>
                    <th className="text-right pb-1">{t.score}</th>
                  </tr>
                </thead>
                <tbody>
                  {playerConfigs.map(config => (
                    <tr key={config.id} className="text-zinc-300">
                      <td className="py-1 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
                        P{config.id}
                      </td>
                      <td className="text-right py-1 font-bold">{totalScores[config.id]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* HUD Top Right: Game Info */}
            <div className="fixed top-4 right-16 z-50 flex flex-col gap-2 items-end">
              <div className="bg-zinc-900/90 border border-zinc-800 p-3 rounded-xl shadow-2xl backdrop-blur-md">
                <table className="text-[10px] font-mono uppercase tracking-tighter">
                  <tbody>
                    <tr>
                      <td className="text-zinc-500 pr-4">{t.level}</td>
                      <td className="text-white font-bold">{currentLevel} / 5</td>
                    </tr>
                    <tr>
                      <td className="text-zinc-500 pr-4">{t.mode}</td>
                      <td className="text-yellow-400 font-bold italic">{gameMode === 'SURVIVAL' ? t.survival : t.infection}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Language Switcher during game */}
              <div className="bg-zinc-900/90 border border-zinc-800 p-1 rounded-xl flex items-center gap-1 shadow-2xl backdrop-blur-md">
                <Globe size={12} className="ml-2 text-zinc-500" />
                <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="bg-zinc-900 text-white text-[9px] font-bold uppercase tracking-widest outline-none cursor-pointer pr-2 py-1 rounded-lg"
                >
                  <option value="en">EN</option>
                  <option value="de">DE</option>
                  <option value="fr">FR</option>
                  <option value="es">ES</option>
                  <option value="ru">RU</option>
                  <option value="zh">ZH</option>
                  <option value="ja">JA</option>
                </select>
              </div>
            </div>

            {/* Quick Quit Button */}
            <button
              onClick={() => setGameState('MENU')}
              className="fixed top-4 right-4 z-50 w-10 h-10 bg-zinc-900/90 border border-zinc-800 rounded-xl flex items-center justify-center text-zinc-500 hover:text-white hover:bg-red-600 transition-all shadow-2xl backdrop-blur-md"
              title={t.quitGame}
            >
              <X size={20} />
            </button>

            <Game 
              key={gameKey} 
              humanCount={humanCount} 
              gameMode={gameMode} 
              level={currentLevel}
              playerConfigs={playerConfigs}
              onGameOver={handleGameOver}
              language={language}
              isMobile={isMobile}
            />
          </motion.div>
        )}

        {gameState === 'LEVEL_COMPLETE' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-900 border-4 border-zinc-800 p-12 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] text-center space-y-8 max-w-2xl w-full"
          >
            <div className="space-y-4">
              <Trophy className="mx-auto text-yellow-400" size={80} />
              <h2 className="text-6xl font-black italic tracking-tighter uppercase">
                {t.level} {currentLevel} {t.levelComplete}
              </h2>
              <p className="text-zinc-400 font-mono uppercase tracking-widest">
                {t.currentStandings}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {playerConfigs.map(config => (
                <div key={config.id} className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: config.color }} />
                    <span className="font-bold text-zinc-300 uppercase text-sm">{t.player} {config.id}</span>
                  </div>
                  <span className="text-2xl font-black text-white">{totalScores[config.id]}</span>
                </div>
              ))}
            </div>

            <button
              onClick={nextLevel}
              className="w-full bg-yellow-400 text-black font-black py-6 px-8 rounded-2xl flex items-center justify-center gap-3 hover:bg-yellow-300 transition-all uppercase italic tracking-tighter text-2xl"
            >
              {t.nextLevel} <Play size={28} />
            </button>
          </motion.div>
        )}

        {gameState === 'GAMEOVER' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-900 border-4 border-zinc-800 p-12 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] text-center space-y-8 max-w-2xl w-full"
          >
            <div className="space-y-4">
              <Trophy className="mx-auto text-yellow-400" size={80} />
              <h2 className="text-6xl font-black italic tracking-tighter uppercase">
                {t.finalResults}
              </h2>
              <p className="text-zinc-500 font-mono">
                {t.tournamentEnded}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {playerConfigs.map(config => (
                <div key={config.id} className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: config.color }} />
                    <span className="font-bold text-zinc-300 uppercase text-sm">{t.player} {config.id}</span>
                  </div>
                  <span className="text-2xl font-black text-white">{totalScores[config.id]}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 max-w-xs mx-auto">
              <button
                onClick={() => startGame(humanCount)}
                className="bg-white text-black font-black py-4 px-8 rounded-xl flex items-center justify-center gap-2 hover:bg-yellow-400 transition-colors uppercase italic tracking-tighter"
              >
                <RotateCcw size={20} />
                {t.newTournament}
              </button>
              <button
                onClick={() => setGameState('MENU')}
                className="bg-zinc-800 text-white font-bold py-4 px-8 rounded-xl hover:bg-zinc-700 transition-colors uppercase text-sm tracking-widest"
              >
                {t.mainMenu}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
