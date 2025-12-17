import React, { useState, useEffect } from 'react';
import { GameState, ChatMessage, CharacterState, Enemy, CombatStep, AIResponseParsed } from './types';
import { INITIAL_CHARACTER_STATE, XP_TABLE, getItemStats } from './constants';
import { initializeGame, sendAction, restoreSession, generateAsciiArt, generateCombatNarrative } from './services/geminiService';
import GameInterface from './components/GameInterface';
import StartScreen from './components/StartScreen';
import PlotSelection from './components/PlotSelection';
import CharacterCreation from './components/CharacterCreation';
import LevelUpWindow from './components/LevelUpWindow';

const App = () => {
  const [gameState, setGameState] = useState<GameState>({
    character: INITIAL_CHARACTER_STATE,
    messages: [],
    isLoading: false,
    gameStarted: false,
    availableActions: [],
    phase: 'START',
    selectedPlot: '',
    combat: {
        isActive: false,
        enemies: [],
        step: 'INITIATIVE',
        round: 0,
        log: [],
        currentEnemyId: null
    }
  });
  
  const [pendingLevel, setPendingLevel] = useState<number | null>(null);
  const [hasSave, setHasSave] = useState(false);

  // Check for save on mount
  useEffect(() => {
    const saved = localStorage.getItem('dnd_ai_save');
    if (saved) {
      setHasSave(true);
    }
  }, []);

  // Auto-save
  useEffect(() => {
    if (gameState.gameStarted && gameState.phase === 'GAME') {
      try {
        localStorage.setItem('dnd_ai_save', JSON.stringify(gameState));
        setHasSave(true);
      } catch (e) {
        console.warn("Storage full or error saving state", e);
      }
    }
  }, [gameState]);

  // Check for level up
  useEffect(() => {
    if (gameState.phase === 'GAME') {
      const currentLevel = gameState.character.level;
      const nextLevel = currentLevel + 1;
      const xpThreshold = XP_TABLE[nextLevel];
      
      if (xpThreshold && gameState.character.xp >= xpThreshold) {
        setPendingLevel(nextLevel);
      }
    }
  }, [gameState.character.xp, gameState.character.level, gameState.phase]);

  const updateCharacterState = (update?: Partial<CharacterState>) => {
    if (!update) return;
    setGameState(prev => ({
      ...prev,
      character: { ...prev.character, ...update }
    }));
  };

  const handleVisuals = async (prompt?: string) => {
      if (!prompt) return;
      console.log("Generating ASCII art for:", prompt);
      const art = await generateAsciiArt(prompt);
      if (art) {
          setGameState(prev => ({
              ...prev,
              currentAsciiArt: art
          }));
      }
  };

  const addMessage = (role: 'user' | 'model' | 'system', text: string) => {
      const msg: ChatMessage = {
          id: Date.now().toString(),
          role,
          text,
          timestamp: Date.now()
      };
      setGameState(prev => ({ ...prev, messages: [...prev.messages, msg] }));
  };

  // --- COMBAT LOGIC ---

  const startCombat = (encounter: NonNullable<AIResponseParsed['combatEncounter']>) => {
      const enemies: Enemy[] = encounter.enemies.map((e, idx) => ({
          id: `enemy-${idx}`,
          name: e.name,
          hp: e.hp,
          maxHp: e.hp,
          ac: e.ac,
          initiative: Math.floor(Math.random() * 20) + 1, // Simple initiative for AI
          attacks: [{ name: e.attackName, bonus: e.attackBonus, damage: e.damageString }],
          isDead: false
      }));

      addMessage('system', `[БОЙ НАЧАЛСЯ] Враги: ${enemies.map(e => e.name).join(", ")}. Кидайте Инициативу!`);

      setGameState(prev => ({
          ...prev,
          combat: {
              isActive: true,
              enemies: enemies,
              step: 'INITIATIVE',
              round: 1,
              log: ["Бой начался. Бросьте инициативу."],
              currentEnemyId: enemies[0].id
          }
      }));
  };

  // Helper to narrate combat actions via AI
  const narrateCombatAction = async (
      type: 'INITIATIVE' | 'ATTACK' | 'DAMAGE' | 'ENEMY_ATTACK',
      actor: string,
      target: string,
      roll: number,
      outcome: string
  ) => {
      setGameState(prev => ({ ...prev, isLoading: true }));
      const context = `Character ${gameState.character.name} vs ${gameState.combat.enemies.map(e => e.name).join(", ")}`;
      const narrative = await generateCombatNarrative(context, type, actor, target, roll, outcome);
      
      addMessage('model', narrative);
      setGameState(prev => ({ ...prev, isLoading: false }));
  };

  const handleCombatAction = async (action: string, rollResult?: number) => {
      const { combat, character } = gameState;
      if (!combat.isActive) return;

      const activeEnemies = combat.enemies.filter(e => !e.isDead);
      
      // Safety check: if all dead, ensure we exit
      if (activeEnemies.length === 0) {
          setGameState(prev => ({
              ...prev,
              combat: { ...prev.combat, isActive: false, step: 'VICTORY' }
          }));
          handleUserAction(`[БОЙ ЗАВЕРШЕН] Все враги повержены!`);
          return;
      }

      const targetId = combat.currentEnemyId || activeEnemies[0].id;
      const target = combat.enemies.find(e => e.id === targetId);
      
      if (!target) return; 

      switch (combat.step) {
          case 'INITIATIVE':
              const userInit = rollResult || 10;
              const playerGoesFirst = userInit >= target.initiative;
              
              addMessage('system', `Инициатива: Вы (${userInit}) vs ${target.name} (${target.initiative}). ${playerGoesFirst ? "Ваш ход!" : "Враг ходит первым!"}`);
              
              await narrateCombatAction(
                  'INITIATIVE', 
                  character.name, 
                  target.name, 
                  userInit, 
                  playerGoesFirst ? "Player Wins" : "Enemy Wins"
              );

              setGameState(prev => ({
                  ...prev,
                  combat: {
                      ...prev.combat,
                      log: [...prev.combat.log, `Инициатива: ${userInit} vs ${target.initiative}`],
                      step: playerGoesFirst ? 'PLAYER_ACTION_SELECT' : 'ENEMY_TURN_RESOLVE'
                  }
              }));
              break;

          case 'PLAYER_ACTION_SELECT':
              if (action === 'ATTACK') {
                   setGameState(prev => ({
                      ...prev,
                      combat: { ...prev.combat, step: 'PLAYER_ROLL_ATTACK' }
                   }));
              } else if (action === 'SPELL' || action === 'FLEE') {
                   handleUserAction(`[БОЙ] Я пытаюсь: ${action}`);
              }
              break;

          case 'PLAYER_ROLL_ATTACK':
              const hitRoll = rollResult || 0;
              const weapon = character.equipment.mainHand;
              const stats = getItemStats(weapon);
              const strMod = Math.floor((character.stats.str - 10) / 2);
              const dexMod = Math.floor((character.stats.dex - 10) / 2);
              const mod = (stats.property.includes("Finesse") || stats.type === 'ranged') ? dexMod : strMod;
              const totalHit = hitRoll + mod + 2; 

              const isCrit = hitRoll === 20;
              const isHit = totalHit >= target.ac || isCrit;

              // Detailed Log
              const sign = mod >= 0 ? '+' : '';
              addMessage('system', `Атака: d20(${hitRoll}) ${sign}${mod} + 2 (маст.) = **${totalHit}** vs КД ${target.ac}. ${isHit ? "ПОПАДАНИЕ!" : "ПРОМАХ."}`);
              
              await narrateCombatAction(
                  'ATTACK',
                  character.name,
                  target.name,
                  totalHit,
                  isCrit ? "Critical Hit!" : (isHit ? "Hit" : "Miss")
              );

              setGameState(prev => ({
                  ...prev,
                  combat: {
                      ...prev.combat,
                      log: [...prev.combat.log, `Атака: ${totalHit} vs КД ${target.ac} -> ${isHit ? "HIT" : "MISS"}`],
                      step: isHit ? 'PLAYER_ROLL_DAMAGE' : 'ENEMY_TURN_RESOLVE',
                      lastRoll: hitRoll
                  }
              }));
              break;

          case 'PLAYER_ROLL_DAMAGE':
              let damage = rollResult || 0; // The D20 roll as abstract damage
              // Add weapon modifier to damage
              const wStats = getItemStats(character.equipment.mainHand);
              const dStrMod = Math.floor((character.stats.str - 10) / 2);
              const dDexMod = Math.floor((character.stats.dex - 10) / 2);
              const dmgMod = (wStats.property.includes("Finesse") || wStats.type === 'ranged') ? dDexMod : dStrMod;
              
              // Simulate weapon dice by using D20 roll roughly scaled, but simpler: let's just use the D20 result as the "dice roll" result for now to keep it fun and high variance
              // User asked for "bonuses shown".
              const totalDamage = Math.max(1, Math.floor(damage / 2) + dmgMod); // Half D20 roughly approximates weapon damage + mod

              const newEnemyHp = Math.max(0, target.hp - totalDamage);
              const enemyDied = newEnemyHp === 0;

              const updatedEnemies = combat.enemies.map(e => e.id === target.id ? { ...e, hp: newEnemyHp, isDead: enemyDied } : e);
              const allDead = updatedEnemies.every(e => e.isDead);

              const dmgSign = dmgMod >= 0 ? '+' : '';
              addMessage('system', `Урон: Кость(${Math.floor(damage/2)}) ${dmgSign}${dmgMod} = **${totalDamage}**. ${target.name} ${enemyDied ? "УМЕР." : `осталось ${newEnemyHp} HP.`}`);

              setGameState(prev => ({
                  ...prev,
                  combat: {
                      ...prev.combat,
                      isActive: allDead ? false : true, // Exit combat immediately if all dead
                      enemies: updatedEnemies,
                      log: [...prev.combat.log, `Урон: ${totalDamage} -> ${target.name} ${enemyDied ? "DEAD" : "ALIVE"}`],
                      step: enemyDied ? (allDead ? 'VICTORY' : 'PLAYER_ACTION_SELECT') : 'ENEMY_TURN_RESOLVE'
                  }
              }));

              if (enemyDied && allDead) {
                 // Skip narrateCombatAction to avoid double wait time and "hanging" feeling
                 handleUserAction(`[МЕХАНИКА БОЯ] Я нанес ${totalDamage} урона и убил ${target.name}. Бой окончен. Опиши победу.`);
              } else {
                 await narrateCombatAction(
                    'DAMAGE',
                    character.name,
                    target.name,
                    totalDamage,
                    enemyDied ? "Enemy Killed" : "Wounded"
                 );
              }
              break;

          case 'ENEMY_TURN_RESOLVE':
               const enemyAttack = target.attacks[0];
               const enemyRoll = Math.floor(Math.random() * 20) + 1;
               const enemyTotal = enemyRoll + enemyAttack.bonus;
               
               const playerHit = enemyTotal >= character.ac;
               let enemyDmg = 0;
               
               if (playerHit) {
                   const parts = enemyAttack.damage.split('d');
                   if (parts.length === 2) {
                       const count = parseInt(parts[0]);
                       const rest = parts[1].split('+');
                       const die = parseInt(rest[0]);
                       const bonus = rest[1] ? parseInt(rest[1]) : 0;
                       for(let i=0; i<count; i++) enemyDmg += Math.floor(Math.random() * die) + 1;
                       enemyDmg += bonus;
                   } else {
                       enemyDmg = 4; 
                   }
               }

               const newPlayerHp = Math.max(0, character.hp - enemyDmg);
               
               addMessage('system', `${target.name} атакует: d20(${enemyRoll}) + ${enemyAttack.bonus} = **${enemyTotal}** vs КД ${character.ac}. ${playerHit ? `ПОПАДАНИЕ! -${enemyDmg} HP` : "ПРОМАХ!"}`);

               await narrateCombatAction(
                   'ENEMY_ATTACK',
                   target.name,
                   character.name,
                   enemyTotal,
                   playerHit ? `Hit for ${enemyDmg} damage` : "Missed"
               );

               setGameState(prev => ({
                   ...prev,
                   character: { ...prev.character, hp: newPlayerHp },
                   combat: {
                       ...prev.combat,
                       log: [...prev.combat.log, `Враг: ${enemyTotal} vs AC ${character.ac}`],
                       step: 'PLAYER_ACTION_SELECT',
                       round: prev.combat.round + 1
                   }
               }));
               
               if (newPlayerHp === 0) {
                   handleUserAction(`[МЕХАНИКА БОЯ] Я пал в бою с ${target.name}.`);
               }
               break;
      }
  };


  const handleStartCampaignClick = () => {
    setGameState(prev => ({ ...prev, phase: 'PLOT_SELECTION' }));
  };

  const handleContinueGame = async () => {
    const saved = localStorage.getItem('dnd_ai_save');
    if (saved) {
      try {
        const parsed: GameState = JSON.parse(saved);
        setGameState(parsed);
        
        if (parsed.gameStarted && parsed.phase === 'GAME') {
            setGameState(prev => ({ ...prev, isLoading: true }));
            try {
                await restoreSession(parsed.messages, parsed.character, parsed.selectedPlot);
            } catch (err) {
                console.error("Failed to restore session:", err);
            }
            setGameState(prev => ({ ...prev, isLoading: false }));
        }

      } catch (e) {
        console.error("Save file corrupted", e);
        localStorage.removeItem('dnd_ai_save');
        setHasSave(false);
      }
    }
  };

  const handleNewGame = () => {
    if (hasSave && !confirm("Начать новую игру? Текущий прогресс будет потерян.")) {
      return;
    }
    localStorage.removeItem('dnd_ai_save');
    setGameState({
      character: INITIAL_CHARACTER_STATE,
      messages: [],
      isLoading: false,
      gameStarted: false,
      availableActions: [],
      phase: 'PLOT_SELECTION',
      selectedPlot: '',
      combat: { isActive: false, enemies: [], step: 'INITIATIVE', round: 0, log: [] }
    });
  };

  const handlePlotSelected = (plot: string) => {
    setGameState(prev => ({ ...prev, selectedPlot: plot, phase: 'CHARACTER_CREATION' }));
  };

  const handleCharacterCreated = async (character: CharacterState) => {
    setGameState(prev => ({ 
      ...prev, 
      character: character, 
      isLoading: true,
      phase: 'GAME',
      gameStarted: true
    }));

    const response = await initializeGame(character, gameState.selectedPlot);
    
    setGameState(prev => ({
      ...prev,
      isLoading: false,
      messages: [{
        id: Date.now().toString(),
        role: 'model',
        text: response.narrative,
        timestamp: Date.now()
      }],
      availableActions: response.actions
    }));

    updateCharacterState(response.stateUpdate);
    handleVisuals(response.visualPrompt);
    if (response.combatEncounter) startCombat(response.combatEncounter);
  };

  const handleUserAction = async (actionText: string) => {
    if (gameState.isLoading) return;

    const isOracle = actionText.startsWith("[ОРАКУЛ]");
    
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: isOracle ? 'system' : 'user', 
      text: actionText,
      timestamp: Date.now()
    };

    setGameState(prev => ({
      ...prev,
      messages: [...prev.messages, userMsg],
      isLoading: true,
      availableActions: [] 
    }));

    const response = await sendAction(actionText, gameState.character);

    const aiMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: response.narrative,
      timestamp: Date.now()
    };

    setGameState(prev => ({
      ...prev,
      messages: [...prev.messages, aiMsg],
      isLoading: false,
      availableActions: response.actions
    }));

    updateCharacterState(response.stateUpdate);
    handleVisuals(response.visualPrompt);
    if (response.combatEncounter) startCombat(response.combatEncounter);
  };

  const handleLevelUpConfirm = (updates: Partial<CharacterState>) => {
    updateCharacterState(updates);
    setPendingLevel(null);
  };

  if (!process.env.API_KEY) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-red-500 p-8 text-center">
        <div>
          <h1 className="text-3xl font-bold mb-4">Configuration Error</h1>
          <p>API_KEY environment variable is missing.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {pendingLevel && (
        <LevelUpWindow 
          character={gameState.character} 
          newLevel={pendingLevel} 
          onConfirm={handleLevelUpConfirm} 
        />
      )}

      {(() => {
        switch (gameState.phase) {
          case 'START':
            return <StartScreen 
              onStart={handleStartCampaignClick} 
              onContinue={hasSave ? handleContinueGame : undefined}
              onNewGame={handleNewGame}
            />;
          case 'PLOT_SELECTION':
            return <PlotSelection onSelectPlot={handlePlotSelected} />;
          case 'CHARACTER_CREATION':
            return <CharacterCreation onConfirm={handleCharacterCreated} />;
          case 'GAME':
            return <GameInterface 
              gameState={gameState} 
              onAction={handleUserAction} 
              onStateUpdate={updateCharacterState}
              onCombatAction={handleCombatAction} // Pass Combat Handler
            />;
          default:
            return <div>Error: Unknown Phase</div>;
        }
      })()}
    </>
  );
};

export default App;