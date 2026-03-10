import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Play, Trophy, RotateCcw, Keyboard } from 'lucide-react';
import Game from './components/Game';
import { GameState, PLAYER_CONFIGS, GameMode } from './types';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [gameMode, setGameMode] = useState<GameMode>('SURVIVAL');
  const [humanCount, setHumanCount] = useState(1);
  const [winnerId, setWinnerId] = useState<number | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [totalScores, setTotalScores] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 });

  const startGame = (count: number) => {
    setHumanCount(count);
    setGameState('PLAYING');
    setWinnerId(null);
    setGameKey(prev => prev + 1);
    setCurrentLevel(1);
    setTotalScores({ 1: 0, 2: 0, 3: 0, 4: 0 });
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 font-sans">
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
                ARENA <span className="text-white">SURVIVAL</span>
              </h1>
              <p className="text-zinc-500 font-mono text-sm uppercase tracking-widest">
                Avoid the Pac-Man • Last One Standing Wins
              </p>
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-zinc-400">
                  <Play size={20} />
                  <span className="text-sm font-bold uppercase tracking-tight">Select Game Mode</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setGameMode('SURVIVAL')}
                    className={`p-3 rounded-xl font-bold text-xs uppercase transition-all ${gameMode === 'SURVIVAL' ? 'bg-yellow-400 text-black shadow-[0_0_15px_rgba(250,204,21,0.3)]' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                  >
                    Survival (V1)
                  </button>
                  <button
                    onClick={() => setGameMode('INFECTION')}
                    className={`p-3 rounded-xl font-bold text-xs uppercase transition-all ${gameMode === 'INFECTION' ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                  >
                    Infection (V2)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-zinc-400 mb-4">
                <Users size={20} />
                <span className="text-sm font-bold uppercase tracking-tight">Select Human Players</span>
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
                      {num === 1 ? 'Player' : 'Players'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-zinc-800">
                <div className="flex items-center justify-center gap-2 text-zinc-500 mb-3">
                  <Keyboard size={16} />
                  <span className="text-[10px] uppercase font-bold tracking-widest">Controls</span>
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-[10px] text-left font-mono text-zinc-400">
                  {PLAYER_CONFIGS.map(config => (
                    <div key={config.id} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
                      <span>{config.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <motion.div 
            key="game"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full flex flex-col items-center"
          >
            <div className="flex justify-between items-center mb-6 px-4 w-full max-w-[600px]">
              <div className="flex gap-4">
                <div className="bg-zinc-900/80 border border-zinc-800 px-4 py-2 rounded-xl">
                  <span className="text-zinc-500 text-xs font-bold uppercase block">Level</span>
                  <span className="text-white font-black text-xl">{currentLevel} / 5</span>
                </div>
                <div className="bg-zinc-900/80 border border-zinc-800 px-4 py-2 rounded-xl">
                  <span className="text-zinc-500 text-xs font-bold uppercase block">Mode</span>
                  <span className="text-yellow-400 font-black text-xl uppercase italic">{gameMode}</span>
                </div>
              </div>
              <button
                onClick={() => setGameState('MENU')}
                className="bg-zinc-800 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-xl transition-colors text-sm uppercase"
              >
                Quit Game
              </button>
            </div>
            <Game 
              key={gameKey} 
              humanCount={humanCount} 
              gameMode={gameMode} 
              level={currentLevel}
              onGameOver={handleGameOver} 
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
                Level {currentLevel} Complete!
              </h2>
              <p className="text-zinc-400 font-mono uppercase tracking-widest">
                Current Standings
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {PLAYER_CONFIGS.map(config => (
                <div key={config.id} className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: config.color }} />
                    <span className="font-bold text-zinc-300 uppercase text-sm">Player {config.id}</span>
                  </div>
                  <span className="text-2xl font-black text-white">{totalScores[config.id]}</span>
                </div>
              ))}
            </div>

            <button
              onClick={nextLevel}
              className="w-full bg-yellow-400 text-black font-black py-6 px-8 rounded-2xl flex items-center justify-center gap-3 hover:bg-yellow-300 transition-all uppercase italic tracking-tighter text-2xl"
            >
              Next Level <Play size={28} />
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
                Final Results
              </h2>
              <p className="text-zinc-500 font-mono">
                The tournament has ended!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {PLAYER_CONFIGS.map(config => (
                <div key={config.id} className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: config.color }} />
                    <span className="font-bold text-zinc-300 uppercase text-sm">Player {config.id}</span>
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
                New Tournament
              </button>
              <button
                onClick={() => setGameState('MENU')}
                className="bg-zinc-800 text-white font-bold py-4 px-8 rounded-xl hover:bg-zinc-700 transition-colors uppercase text-sm tracking-widest"
              >
                Main Menu
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
