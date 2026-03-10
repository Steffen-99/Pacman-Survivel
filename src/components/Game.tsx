import React, { useEffect, useRef, useState } from 'react';
import { 
  Player, 
  ARENA_SIZE, 
  PLAYER_RADIUS, 
  HUNTER_RADIUS, 
  PREY_SPEED, 
  HUNTER_SPEED, 
  PLAYER_CONFIGS,
  ROUND_TIME,
  Obstacle,
  GameMode,
  INFECTION_SPEED_BOOST,
  PlayerConfig,
  FireTrail
} from '../types';

import { translations, Language } from '../translations';

interface GameProps {
  humanCount: number;
  gameMode: GameMode;
  level: number;
  playerConfigs: PlayerConfig[];
  onGameOver: (winnerId: number | null, sessionScores: Record<number, number>) => void;
  language: Language;
  isMobile: boolean;
}

const LEVEL_OBSTACLES: Record<number, Obstacle[]> = {
  1: [
    { x: 250, y: 250, width: 100, height: 100 },
    { x: 150, y: 150, width: 20, height: 100 },
    { x: 430, y: 150, width: 20, height: 100 },
    { x: 150, y: 350, width: 20, height: 100 },
    { x: 430, y: 350, width: 20, height: 100 },
  ],
  2: [
    { x: 0, y: 290, width: 200, height: 20 },
    { x: 400, y: 290, width: 200, height: 20 },
    { x: 290, y: 0, width: 20, height: 200 },
    { x: 290, y: 400, width: 20, height: 200 },
    { x: 150, y: 150, width: 50, height: 50 },
    { x: 400, y: 150, width: 50, height: 50 },
    { x: 150, y: 400, width: 50, height: 50 },
    { x: 400, y: 400, width: 50, height: 50 },
  ],
  3: [
    { x: 120, y: 120, width: 360, height: 20 },
    { x: 120, y: 460, width: 360, height: 20 },
    { x: 120, y: 140, width: 20, height: 80 },
    { x: 460, y: 140, width: 20, height: 80 },
    { x: 120, y: 380, width: 20, height: 80 },
    { x: 460, y: 380, width: 20, height: 80 },
    { x: 200, y: 200, width: 200, height: 200 },
  ],
  4: [
    { x: 150, y: 150, width: 100, height: 100 },
    { x: 350, y: 150, width: 100, height: 100 },
    { x: 150, y: 350, width: 100, height: 100 },
    { x: 350, y: 350, width: 100, height: 100 },
    { x: 290, y: 100, width: 20, height: 400 },
  ],
  5: [
    { x: 100, y: 0, width: 20, height: 200 },
    { x: 200, y: 400, width: 20, height: 200 },
    { x: 300, y: 0, width: 20, height: 200 },
    { x: 400, y: 400, width: 20, height: 200 },
    { x: 500, y: 0, width: 20, height: 200 },
    { x: 0, y: 300, width: 250, height: 20 },
    { x: 350, y: 300, width: 250, height: 20 },
  ]
};

const playPoopSound = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(60, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(20, audioCtx.currentTime + 0.6);

    gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.6);
  } catch (e) {
    console.error("Audio error", e);
  }
};

const Game: React.FC<GameProps> = ({ 
  humanCount, 
  gameMode, 
  level, 
  playerConfigs, 
  onGameOver,
  language,
  isMobile
}) => {
  const t = translations[language];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  const keysPressed = useRef<Set<string>>(new Set());
  const touchStates = useRef<Record<number, Set<string>>>({ 1: new Set(), 2: new Set(), 3: new Set(), 4: new Set() });
  
  const [countdown, setCountdown] = useState(3);
  const [gameTime, setGameTime] = useState(ROUND_TIME);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [fireTrails, setFireTrails] = useState<FireTrail[]>([]);
  const [poopParticles, setPoopParticles] = useState<{x: number, y: number, vx: number, vy: number, life: number}[]>([]);
  const [isPooping, setIsPooping] = useState(false);
  
  const countdownRef = useRef(3);
  const gameTimeRef = useRef(ROUND_TIME);
  const isGameStartedRef = useRef(false);
  const onGameOverRef = useRef(onGameOver);
  const isGameOverRef = useRef(false);
  const playersRef = useRef<Player[]>([]);
  const obstacles = LEVEL_OBSTACLES[level] || LEVEL_OBSTACLES[1];

  useEffect(() => { countdownRef.current = countdown; }, [countdown]);
  useEffect(() => { gameTimeRef.current = gameTime; }, [gameTime]);
  useEffect(() => { isGameStartedRef.current = isGameStarted; }, [isGameStarted]);
  useEffect(() => { onGameOverRef.current = onGameOver; }, [onGameOver]);

  const [players, setPlayers] = useState<Player[]>(() => {
    // Explicitly randomize hunter
    const selectedHunterId = Math.floor(Math.random() * 5) + 1;
    const initialPlayers: Player[] = playerConfigs.map((config, index) => {
      const id = config.id;
      const isHunter = id === selectedHunterId;
      const spawns = [
        { x: 50, y: 50 },
        { x: ARENA_SIZE - 50, y: 50 },
        { x: 50, y: ARENA_SIZE - 50 },
        { x: ARENA_SIZE - 50, y: ARENA_SIZE - 50 },
        { x: ARENA_SIZE / 2, y: ARENA_SIZE / 2 }
      ];
      return {
        id,
        x: spawns[index].x,
        y: spawns[index].y,
        color: config.color,
        isAlive: true,
        isAI: index >= humanCount,
        role: isHunter ? 'HUNTER' : 'PREY',
        score: 0,
        radius: isHunter ? HUNTER_RADIUS : PLAYER_RADIUS,
        angle: isHunter ? 0 : Math.random() * Math.PI * 2,
        mouthOpen: 0,
        spawnGraceTime: 2, // 2 seconds of phasing
        stationaryTime: 0,
        lastX: spawns[index].x,
        lastY: spawns[index].y,
        lastAnchorX: spawns[index].x,
        lastAnchorY: spawns[index].y,
        fireTrailCooldown: 0,
      };
    });
    return initialPlayers;
  });

  useEffect(() => { playersRef.current = players; }, [players]);

  // Countdown and Round Timer
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(prev => prev - 1), 1000);
    } else if (countdown === 0 && !isGameStarted) {
      setIsGameStarted(true);
    } else if (gameTime > 0 && isGameStarted) {
      timer = setTimeout(() => {
        setGameTime(prev => {
          const newTime = prev - 1;
          const elapsed = ROUND_TIME - newTime;
          
          setPlayers(prevPlayers => prevPlayers.map(p => {
            let nextP = { ...p };
            
            // Decrease grace time
            if (nextP.spawnGraceTime && nextP.spawnGraceTime > 0) {
              nextP.spawnGraceTime -= 1;
            }

            // Stationary penalty logic (Box detection)
            if (nextP.isAlive) {
              const BOX_SIZE = 40;
              const isInBox = Math.abs(nextP.x - (nextP.lastAnchorX ?? nextP.x)) < BOX_SIZE / 2 && 
                              Math.abs(nextP.y - (nextP.lastAnchorY ?? nextP.y)) < BOX_SIZE / 2;
              
              if (isInBox) {
                nextP.stationaryTime = (nextP.stationaryTime ?? 0) + 1;
                // If standing for more than 1 second, deduct 1 point every second
                if (nextP.stationaryTime > 1) {
                  nextP.score = Math.max(0, nextP.score - 1);
                }
              } else {
                nextP.stationaryTime = 0;
                nextP.lastAnchorX = nextP.x;
                nextP.lastAnchorY = nextP.y;
              }
              nextP.lastX = nextP.x;
              nextP.lastY = nextP.y;
            }

            if (nextP.role === 'PREY' && nextP.isAlive) {
              if (gameMode === 'SURVIVAL') {
                nextP.score += 1;
              }
              // Infection mode: 10 points every 10 seconds survived
              if (gameMode === 'INFECTION' && elapsed > 0 && elapsed % 10 === 0) {
                nextP.score += 10;
              }
            }
            return nextP;
          }));
          
          return newTime;
        });
      }, 1000);
    } else if (gameTime <= 0 && isGameStarted && !isGameOverRef.current) {
      // Time up! Prey wins
      const pigman = playersRef.current.find(p => p.id === 5);
      const failedHunter = pigman?.role === 'HUNTER';
      
      if (failedHunter) {
        setIsPooping(true);
        setTimeout(() => {
          isGameOverRef.current = true;
          const finalScores: Record<number, number> = {};
          playersRef.current.forEach(p => finalScores[p.id] = p.score);
          onGameOverRef.current(0, finalScores); 
        }, 3000);
      } else {
        isGameOverRef.current = true;
        const finalScores: Record<number, number> = {};
        playersRef.current.forEach(p => finalScores[p.id] = p.score);
        onGameOverRef.current(0, finalScores); 
      }
    }
    return () => clearTimeout(timer);
  }, [countdown, gameTime, isGameStarted]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current.add(key);
      // Prevent scrolling
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const checkWallCollision = (x: number, y: number, radius: number) => {
    for (const obs of obstacles) {
      if (x + radius > obs.x && x - radius < obs.x + obs.width &&
          y + radius > obs.y && y - radius < obs.y + obs.height) {
        return true;
      }
    }
    return false;
  };

  const update = () => {
    if (!isGameStartedRef.current) return;

    // Slow motion effect in last 5 seconds
    const timeScale = gameTimeRef.current <= 5 ? 0.5 : 1.0;

    setPlayers(prevPlayers => {
      const newPlayers = prevPlayers.map(p => ({ ...p }));
      const hunters = newPlayers.filter(p => p.role === 'HUNTER');
      if (hunters.length === 0) return prevPlayers;

      newPlayers.forEach((player, idx) => {
        if (!player.isAlive) return;

        let baseSpeed = player.role === 'HUNTER' ? HUNTER_SPEED : PREY_SPEED;
        // Infection mode is faster
        if (gameMode === 'INFECTION') baseSpeed *= INFECTION_SPEED_BOOST;

        const speed = baseSpeed * timeScale;
        let dx = 0;
        let dy = 0;

        // Stuck detection: If currently in a wall and not phasing, respawn
        const isPhasing = (player.spawnGraceTime || 0) > 0;
        if (!isPhasing && checkWallCollision(player.x, player.y, player.radius)) {
          // Respawn at a corner
          const corners = [
            { x: 50, y: 50 },
            { x: ARENA_SIZE - 50, y: 50 },
            { x: 50, y: ARENA_SIZE - 50 },
            { x: ARENA_SIZE - 50, y: ARENA_SIZE - 50 }
          ];
          const corner = corners[Math.floor(Math.random() * corners.length)];
          player.x = corner.x;
          player.y = corner.y;
          player.spawnGraceTime = 2;
        }

        if (player.isAI) {
          const getAIDirection = (p: Player, targetX: number, targetY: number, isFleeing: boolean) => {
            const numProbes = 16;
            const targetAngle = Math.atan2(targetY - p.y, targetX - p.x);
            let bestAngle = p.angle;
            let maxScore = -Infinity;

            // Detect if we are "stuck" (trying to move but not moving)
            // We'll check this in the update loop and set stuckFrames
            const isStuck = (p.stuckFrames || 0) > 10;
            
            for (let i = 0; i < numProbes; i++) {
              const angle = (i / numProbes) * Math.PI * 2;
              
              // Interest: How much we want to go this way
              let interest = Math.cos(angle - targetAngle);
              if (isFleeing) interest = -interest;

              // Danger: Obstacles in this direction
              let danger = 0;
              const checkDistances = [15, 35, 65];
              const sideOffsets = [-0.15, 0, 0.15];
              
              for (const d of checkDistances) {
                for (const offset of sideOffsets) {
                  if (checkWallCollision(p.x + Math.cos(angle + offset) * d, p.y + Math.sin(angle + offset) * d, p.radius)) {
                    danger += (80 - d) / 80;
                    break;
                  }
                }
              }

              // Persistence: Favor the direction we are already moving in
              const persistence = Math.cos(angle - p.angle) * 0.5;

              // Bias: If stuck, favor one side (left or right) to "hug" the wall
              let bias = 0;
              if (isStuck) {
                // If we don't have a bias yet, pick one based on target
                if (!p.avoidanceBias) {
                  p.avoidanceBias = Math.random() < 0.5 ? -1 : 1;
                }
                // Favor the angle that is 90 degrees from the target
                const biasAngle = targetAngle + (Math.PI / 2) * p.avoidanceBias;
                bias = Math.cos(angle - biasAngle) * 2.0;
              }

              // Weighting: Prioritize not hitting walls over reaching target
              const score = interest - (danger * 4.0) + persistence + bias;
              
              if (score > maxScore) {
                maxScore = score;
                bestAngle = angle;
              }
            }
            return bestAngle;
          };

          if (player.role === 'HUNTER') {
            const preyList = newPlayers.filter(p => p.role === 'PREY' && p.isAlive);
            if (preyList.length > 0) {
              let nearestPrey = preyList[0];
              let minDist = Infinity;
              preyList.forEach(prey => {
                const d = Math.sqrt((prey.x - player.x) ** 2 + (prey.y - player.y) ** 2);
                if (d < minDist) { minDist = d; nearestPrey = prey; }
              });

              const bestAngle = getAIDirection(player, nearestPrey.x, nearestPrey.y, false);
              const angleDiff = bestAngle - player.angle;
              player.angle += Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff)) * 0.25;
              dx = Math.cos(player.angle) * speed;
              dy = Math.sin(player.angle) * speed;
            }
          } else {
            // Prey AI: Avoid nearest Hunter
            let nearestHunter = hunters[0];
            let minDist = Infinity;
            hunters.forEach(h => {
              const d = Math.sqrt((h.x - player.x) ** 2 + (h.y - player.y) ** 2);
              if (d < minDist) { minDist = d; nearestHunter = h; }
            });

            const distToHunter = Math.sqrt((player.x - nearestHunter.x) ** 2 + (player.y - nearestHunter.y) ** 2);
            if (distToHunter < 200) {
              const bestAngle = getAIDirection(player, nearestHunter.x, nearestHunter.y, true);
              const angleDiff = bestAngle - player.angle;
              player.angle += Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff)) * 0.25;
              dx = Math.cos(player.angle) * speed;
              dy = Math.sin(player.angle) * speed;
            } else {
              // Idle/Random wandering
              if (Math.random() < 0.02) player.angle += (Math.random() - 0.5) * 2;
              
              const wanderAngle = getAIDirection(player, player.x + Math.cos(player.angle), player.y + Math.sin(player.angle), false);
              const angleDiff = wanderAngle - player.angle;
              player.angle += Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff)) * 0.15;

              dx = Math.cos(player.angle) * (speed * 0.5);
              dy = Math.sin(player.angle) * (speed * 0.5);
            }
          }
        } else {
          const config = playerConfigs[idx];
          const pTouch = touchStates.current[player.id] || new Set();
          
          if (keysPressed.current.has(config.keys.up.toLowerCase()) || pTouch.has('up')) dy -= speed;
          if (keysPressed.current.has(config.keys.down.toLowerCase()) || pTouch.has('down')) dy += speed;
          if (keysPressed.current.has(config.keys.left.toLowerCase()) || pTouch.has('left')) dx -= speed;
          if (keysPressed.current.has(config.keys.right.toLowerCase()) || pTouch.has('right')) dx += speed;
          if (dx !== 0 || dy !== 0) player.angle = Math.atan2(dy, dx);
        }

        // Apply movement with wall collision
        const nextX = player.x + dx;
        const nextY = player.y + dy;

        // Phasing rule: skip wall collision if grace time > 0
        let moved = false;
        if (isPhasing || !checkWallCollision(nextX, player.y, player.radius)) {
          player.x = Math.max(player.radius, Math.min(ARENA_SIZE - player.radius, nextX));
          moved = true;
        }
        if (isPhasing || !checkWallCollision(player.x, nextY, player.radius)) {
          player.y = Math.max(player.radius, Math.min(ARENA_SIZE - player.radius, nextY));
          moved = true;
        }

        // Stuck detection
        if (player.isAI) {
          if (!moved && (dx !== 0 || dy !== 0)) {
            player.stuckFrames = (player.stuckFrames || 0) + 1;
          } else {
            player.stuckFrames = 0;
            player.avoidanceBias = undefined;
          }
        }

        if (player.role === 'HUNTER') {
          player.mouthOpen = (Math.sin(Date.now() / 100) + 1) / 2;
          
          // Leave fire trail after 30 seconds
          const elapsed = ROUND_TIME - gameTimeRef.current;
          if (elapsed >= 30 && Math.random() < 0.2) {
            setFireTrails(prev => [
              ...prev, 
              { id: Date.now() + Math.random(), x: player.x, y: player.y, ownerId: player.id, life: 1.0 }
            ]);
          }
        }

        if (player.role === 'PREY') {
          // Check fire trail collision
          if ((player.fireTrailCooldown || 0) <= 0) {
            fireTrails.forEach(trail => {
              const dist = Math.sqrt((player.x - trail.x) ** 2 + (player.y - trail.y) ** 2);
              if (dist < player.radius + 10) {
                player.score = Math.max(0, player.score - 10);
                player.fireTrailCooldown = 2; // 2 second cooldown
                
                // Hunter gets 5 points
                const hunter = newPlayers.find(p => p.id === trail.ownerId);
                if (hunter) hunter.score += 5;
              }
            });
          } else {
            player.fireTrailCooldown = Math.max(0, player.fireTrailCooldown - (1/60));
          }
          // Check collision with ANY hunter
          hunters.forEach(h => {
            const dist = Math.sqrt((player.x - h.x) ** 2 + (player.y - h.y) ** 2);
            if (dist < player.radius + h.radius - 8) {
              if (gameMode === 'SURVIVAL') {
                player.isAlive = false;
                // Hunter gets points for elimination
                const hunterInList = newPlayers.find(p => p.id === h.id);
                if (hunterInList) hunterInList.score += 10;
              } else {
                // Infection: Join the team!
                player.role = 'HUNTER';
                player.radius = HUNTER_RADIUS;
                player.spawnGraceTime = 2; // Ghost mode for 2 seconds
                
                // Infector gets points
                const infector = newPlayers.find(p => p.id === h.id);
                if (infector) infector.score += 5;

                // All OTHER prey get points for outlasting this player
                newPlayers.forEach(other => {
                  if (other.role === 'PREY' && other.id !== player.id) {
                    other.score += 10;
                  }
                });
              }
            }
          });
        }
      });

      const alivePrey = newPlayers.filter(p => p.role === 'PREY' && p.isAlive);
      if (alivePrey.length === 0 && !isGameOverRef.current) {
        isGameOverRef.current = true;
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
        
        const finalScores: Record<number, number> = {};
        newPlayers.forEach(p => finalScores[p.id] = p.score);
        
        const firstHunter = newPlayers.find(p => p.role === 'HUNTER');
        setTimeout(() => onGameOverRef.current(firstHunter?.id || 1, finalScores), 100);
      }

      // Poop animation logic
      if (isPooping) {
        const pigman = newPlayers.find(p => p.id === 5);
        if (pigman) {
          const newParticles = [...poopParticles];
          if (Math.random() < 0.3) {
            playPoopSound();
            newParticles.push({
              x: pigman.x - Math.cos(pigman.angle) * 10,
              y: pigman.y - Math.sin(pigman.angle) * 10,
              vx: (Math.random() - 0.5) * 2 - Math.cos(pigman.angle) * 2,
              vy: (Math.random() - 0.5) * 2 - Math.sin(pigman.angle) * 2,
              life: 1.0
            });
          }
          setPoopParticles(newParticles.map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 0.02
          })).filter(p => p.life > 0));
        }
      }

      // Update fire trails
      setFireTrails(prev => prev.map(t => ({ ...t, life: t.life - 0.005 })).filter(t => t.life > 0));

      return newPlayers;
    });
  };

  const draw = (ctx: CanvasRenderingContext2D, currentPlayers: Player[]) => {
    ctx.clearRect(0, 0, ARENA_SIZE, ARENA_SIZE);

    // Grid
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= ARENA_SIZE; i += 50) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, ARENA_SIZE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(ARENA_SIZE, i); ctx.stroke();
    }

    // Obstacles
    ctx.fillStyle = '#222';
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 2;
    obstacles.forEach(obs => {
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    });

    // Border
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, ARENA_SIZE, ARENA_SIZE);

    // Fire Trails
    fireTrails.forEach(trail => {
      ctx.fillStyle = `rgba(255, 69, 0, ${trail.life * 0.6})`;
      ctx.beginPath();
      ctx.arc(trail.x, trail.y, 15 * trail.life, 0, Math.PI * 2);
      ctx.fill();
      // Inner glow
      ctx.fillStyle = `rgba(255, 165, 0, ${trail.life * 0.8})`;
      ctx.beginPath();
      ctx.arc(trail.x, trail.y, 8 * trail.life, 0, Math.PI * 2);
      ctx.fill();
    });

    // Poop Particles
    poopParticles.forEach(p => {
      ctx.fillStyle = `rgba(101, 67, 33, ${p.life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
      ctx.fill();
    });

    // Players
    currentPlayers.forEach(player => {
      if (!player.isAlive) return;
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);

      if (player.role === 'HUNTER') {
        ctx.beginPath();
        const mouthSize = 0.2 * player.mouthOpen;
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, player.radius, mouthSize * Math.PI, (2 - mouthSize) * Math.PI);
        ctx.lineTo(0, 0);
        ctx.fillStyle = player.color;
        // Visual feedback for phasing
        if ((player.spawnGraceTime || 0) > 0) {
          ctx.globalAlpha = 0.5;
        }
        ctx.fill();
        ctx.globalAlpha = 1.0;
        ctx.beginPath();
        ctx.arc(player.radius * 0.3, -player.radius * 0.5, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#000';
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
        ctx.fillStyle = player.color;
        // Visual feedback for phasing
        if ((player.spawnGraceTime || 0) > 0) {
          ctx.globalAlpha = 0.5;
        }
        ctx.fill();
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-player.radius * 0.3, -player.radius * 0.3, player.radius * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      const label = player.isAI ? `AI ${player.id}` : `P${player.id}`;
      ctx.fillText(player.role === 'HUNTER' ? t.hunter : label, player.x, player.y - player.radius - 12);
      
      // Score tag
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText(`+${player.score}`, player.x, player.y + player.radius + 15);
    });

    // UI Overlays
    if (countdownRef.current > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, ARENA_SIZE, ARENA_SIZE);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 120px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(countdownRef.current.toString(), ARENA_SIZE / 2, ARENA_SIZE / 2);
    }

    // Timer
    ctx.fillStyle = gameTimeRef.current < 10 ? '#ef4444' : '#fff';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${gameTimeRef.current}s`, ARENA_SIZE / 2, 40);
    
    if (isPooping) {
      ctx.fillStyle = '#654321';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.pigmanFailed, ARENA_SIZE / 2, ARENA_SIZE / 2 - 50);
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(t.pigmanEmbarrassed, ARENA_SIZE / 2, ARENA_SIZE / 2);
    }
  };

  const loop = () => {
    update();
    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) draw(ctx, players);
  }, [players, countdown, gameTime]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, []);

  const handleTouch = (playerId: number, dir: string, active: boolean) => {
    if (active) {
      touchStates.current[playerId].add(dir);
    } else {
      touchStates.current[playerId].delete(dir);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative bg-black rounded-3xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] border-[12px] border-zinc-900">
        <canvas ref={canvasRef} width={ARENA_SIZE} height={ARENA_SIZE} className="block" />
      </div>

      {isMobile && playerConfigs.slice(0, humanCount).map((config, idx) => {
        const positions = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];
        const pos = positions[idx];
        const posClasses = {
          'bottom-left': 'bottom-4 left-4',
          'bottom-right': 'bottom-4 right-4',
          'top-left': 'top-20 left-4',
          'top-right': 'top-20 right-4',
        }[pos];

        return (
          <div key={config.id} className={`fixed ${posClasses} z-50 grid grid-cols-3 gap-1 opacity-40 active:opacity-100 transition-opacity pointer-events-auto`}>
            <div />
            <button 
              onPointerDown={(e) => { e.preventDefault(); handleTouch(config.id, 'up', true); }} 
              onPointerUp={(e) => { e.preventDefault(); handleTouch(config.id, 'up', false); }}
              onPointerLeave={(e) => { e.preventDefault(); handleTouch(config.id, 'up', false); }}
              className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center border border-zinc-700 active:bg-yellow-400 active:text-black text-xs select-none"
            >⬆️</button>
            <div />
            <button 
              onPointerDown={(e) => { e.preventDefault(); handleTouch(config.id, 'left', true); }} 
              onPointerUp={(e) => { e.preventDefault(); handleTouch(config.id, 'left', false); }}
              onPointerLeave={(e) => { e.preventDefault(); handleTouch(config.id, 'left', false); }}
              className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center border border-zinc-700 active:bg-yellow-400 active:text-black text-xs select-none"
            >⬅️</button>
            <div className="w-10 h-10 rounded-full border-2 flex items-center justify-center text-[8px] font-bold" style={{ borderColor: config.color, color: config.color }}>P{config.id}</div>
            <button 
              onPointerDown={(e) => { e.preventDefault(); handleTouch(config.id, 'right', true); }} 
              onPointerUp={(e) => { e.preventDefault(); handleTouch(config.id, 'right', false); }}
              onPointerLeave={(e) => { e.preventDefault(); handleTouch(config.id, 'right', false); }}
              className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center border border-zinc-700 active:bg-yellow-400 active:text-black text-xs select-none"
            >➡️</button>
            <div />
            <button 
              onPointerDown={(e) => { e.preventDefault(); handleTouch(config.id, 'down', true); }} 
              onPointerUp={(e) => { e.preventDefault(); handleTouch(config.id, 'down', false); }}
              onPointerLeave={(e) => { e.preventDefault(); handleTouch(config.id, 'down', false); }}
              className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center border border-zinc-700 active:bg-yellow-400 active:text-black text-xs select-none"
            >⬇️</button>
            <div />
          </div>
        );
      })}
    </div>
  );
};

export default Game;
