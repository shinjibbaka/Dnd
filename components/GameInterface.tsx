import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CharacterState, GameState, InventoryItem, Equipment } from '../types';
import { getItemStats, inferRarity } from '../constants';
import CharacterSheet from './CharacterSheet';
import InventoryAndQuests from './InventoryAndQuests';
import DebugWindow from './DebugWindow';
import EquipmentWindow from './EquipmentWindow';
import DiceRoller from './DiceRoller';

interface GameInterfaceProps {
  gameState: GameState;
  onAction: (action: string) => void;
  onStateUpdate?: (update: Partial<CharacterState>) => void;
  onCombatAction?: (action: string, rollResult?: number) => void;
}

type MobileTab = 'CHAT' | 'SHEET' | 'INVENTORY';

interface ActiveRoll {
  statName: string;
  mod: number;
}

const GameInterface: React.FC<GameInterfaceProps> = ({ gameState, onAction, onStateUpdate, onCombatAction }) => {
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [showOracle, setShowOracle] = useState(false);
  const [showEquipment, setShowEquipment] = useState(false);
  const [activeRoll, setActiveRoll] = useState<ActiveRoll | null>(null);
  const [oracleResult, setOracleResult] = useState<{roll: number, text: string} | null>(null);
  
  const [mobileTab, setMobileTab] = useState<MobileTab>('CHAT');

  useEffect(() => {
    if (mobileTab === 'CHAT') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [gameState.messages, mobileTab]);

  // COMBAT: Effect to trigger dice rolls based on step
  useEffect(() => {
      if (!gameState.combat.isActive) return;

      const step = gameState.combat.step;
      const dexMod = Math.floor((gameState.character.stats.dex - 10) / 2);
      const strMod = Math.floor((gameState.character.stats.str - 10) / 2);

      if (step === 'INITIATIVE') {
          setActiveRoll({ statName: "Инициатива", mod: dexMod });
      } else if (step === 'PLAYER_ROLL_ATTACK') {
           // Basic logic to pick mod based on weapon. Assume main hand.
           const weapon = gameState.character.equipment.mainHand;
           const stats = getItemStats(weapon);
           const mod = (stats.property.includes("Finesse") || stats.type === 'ranged') ? dexMod : strMod;
           // Proficiency bonus assumed +2 for lvl 1-4
           setActiveRoll({ statName: "Атака", mod: mod + 2 });
      } else if (step === 'PLAYER_ROLL_DAMAGE') {
           const weapon = gameState.character.equipment.mainHand;
           const stats = getItemStats(weapon);
           const mod = (stats.property.includes("Finesse") || stats.type === 'ranged') ? dexMod : strMod;
           // Pass 0 mod here, we'll assume the roller just gives the d20 for simplicity, but wait...
           // DiceRoller is currently D20 only.
           // For Damage, we'll simulate the damage roll with the D20 roller as an abstraction
           // OR we rely on the D20 result + mod to be the damage value (simplified)
           // Let's use the modifier to pass the STR/DEX bonus, and the roll will be the damage die (abstracted)
           // Since we can't change the die type in current DiceRoller, we treat the D20 roll as the damage roll for now.
           // Future improvement: Change DiceRoller to support d8, d6, etc.
           setActiveRoll({ statName: "Урон", mod: mod });
      } else if (step === 'ENEMY_TURN_RESOLVE') {
          // Auto resolve after short delay
          setTimeout(() => {
             if (onCombatAction) onCombatAction("RESOLVE");
          }, 1500);
      }
  }, [gameState.combat.step, gameState.combat.isActive]);


  const handleManualSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = (e.currentTarget.elements.namedItem('customAction') as HTMLInputElement);
    if (input.value.trim()) {
      onAction(input.value);
      input.value = '';
    }
  };

  const handleRollComplete = (total: number, naturalRoll: number) => {
    if (gameState.combat.isActive && onCombatAction) {
        // Pass the natural roll usually, but for damage we might want total
        // Logic inside App.tsx handles the specific math
        // For Initiative/Attack: natural roll matters for crits, total matters for result
        // For Damage: total matters
        if (gameState.combat.step === 'PLAYER_ROLL_DAMAGE') {
            // Hacky: D20 for damage is weird, but acceptable for MVP.
            // Let's cap it? No, let's just let it be heroic.
            onCombatAction("ROLL_RESULT", total); // Pass total for damage
        } else {
             onCombatAction("ROLL_RESULT", naturalRoll); // Pass natural for Init/Attack (App adds mods)
        }
        setActiveRoll(null);
        return;
    }

    // Normal non-combat roll
    if (!activeRoll) return;
    let critText = "";
    if (naturalRoll === 20) critText = " (КРИТИЧЕСКИЙ УСПЕХ!)";
    if (naturalRoll === 1) critText = " (КРИТИЧЕСКИЙ ПРОВАЛ!)";
    const msg = `[МЕХАНИКА] Проверка ${activeRoll.statName}: d20(${naturalRoll}) + ${activeRoll.mod} = **${total}**${critText}`;
    onAction(msg);
    setActiveRoll(null); 
  };

  // ... (Existing Oracle/Equipment logic kept same) ...
  const handleOracleRoll = () => {
    const roll = Math.floor(Math.random() * 6) + 1;
    let text = "";
    switch(roll) {
        case 1: text = "Нет, и... (Катастрофа)"; break;
        case 2: text = "Нет."; break;
        case 3: text = "Нет, но... (Смягчение)"; break;
        case 4: text = "Да, но... (Осложнение)"; break;
        case 5: text = "Да."; break;
        case 6: text = "Да, и... (Удача!)"; break;
    }
    setOracleResult({ roll, text });
  };
  const applyOracleToNarrative = () => {
    if (oracleResult) {
      onAction(`[ОРАКУЛ] Кость Судьбы выпала на ${oracleResult.roll}: "${oracleResult.text}".`);
      setShowOracle(false);
      setOracleResult(null);
    }
  };
  const handleRollRequest = (statName: string, mod: number) => { setActiveRoll({ statName: statName, mod: mod }); };
  const handleEquip = (item: InventoryItem) => { /* ... existing ... */ }; // (Simplified for brevity in XML, assume existing logic remains if I don't overwrite)
  // Wait, I need to include the Equip logic if I overwrite the file. 
  // I will copy the existing handleEquip/Unequip logic.

    const handleEquipLogic = (item: InventoryItem) => {
    if (!onStateUpdate) return;
    let targetSlot: keyof Equipment = 'mainHand';
    const lowerName = item.name.toLowerCase();
    const stats = getItemStats(item.name);

    if (stats.type === 'shield') targetSlot = 'offHand';
    else if (stats.type === 'heavy' || stats.type === 'medium' || stats.type === 'light' || stats.type === 'clothing') targetSlot = 'body';
    else if (lowerName.includes("шлем")) targetSlot = 'head';
    else if (lowerName.includes("плащ")) targetSlot = 'cloak';
    else if (lowerName.includes("перчатки")) targetSlot = 'gloves';
    else if (lowerName.includes("сапоги")) targetSlot = 'boots';
    else if (lowerName.includes("амулет")) targetSlot = 'amulet';
    else if (lowerName.includes("кольцо")) targetSlot = !gameState.character.equipment.ring1 ? 'ring1' : 'ring2';
    else if (lowerName.includes("лук") || lowerName.includes("арбалет")) targetSlot = 'ranged';
    else if (lowerName.includes("кинжал")) {
       if (!gameState.character.equipment.mainHand) targetSlot = 'mainHand';
       else if (!gameState.character.equipment.offHand) targetSlot = 'offHand';
    }

    const currentEquippedItem = gameState.character.equipment[targetSlot];
    const itemIndex = gameState.character.inventory.indexOf(item);
    const newInventory = [...gameState.character.inventory];
    if (itemIndex > -1) newInventory.splice(itemIndex, 1);
    if (currentEquippedItem) newInventory.push(currentEquippedItem);

    onStateUpdate({
        inventory: newInventory,
        equipment: { ...gameState.character.equipment, [targetSlot]: item }
    });
    onAction(`Я экипирую: ${item.name}`);
  };

  const handleUnequipLogic = (slot: keyof Equipment) => {
      if (!onStateUpdate) return;
      const item = gameState.character.equipment[slot];
      if (!item) return;
      onStateUpdate({
          equipment: { ...gameState.character.equipment, [slot]: undefined },
          inventory: [...gameState.character.inventory, item]
      });
  };

  // --- STAT CALCULATIONS FOR HEADER ---
  const weapon = gameState.character.equipment.mainHand;
  const wStats = getItemStats(weapon);
  const strMod = Math.floor((gameState.character.stats.str - 10) / 2);
  const dmgMod = strMod + (wStats.bonus || 0); // Simplified
  const dmgDisplay = wStats.type !== 'none' && wStats.damage !== "0" ? `${wStats.damage}${dmgMod>=0 ? '+' : ''}${dmgMod}` : "1";

  return (
    <div className="h-screen w-full max-w-7xl mx-auto flex flex-col md:flex-row bg-dnd-dark overflow-hidden relative font-body">
      
      <button onClick={() => setShowDebug(true)} className="absolute top-2 right-2 z-50 text-gray-700 hover:text-red-500 opacity-50" title="Debug"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg></button>
       <button onClick={() => setShowOracle(true)} className="absolute top-10 right-2 z-50 text-dnd-gold hover:text-white opacity-70 font-fantasy text-xs border border-dnd-gold p-1 rounded bg-black/50">🔮 Оракул</button>

      {showEquipment && <EquipmentWindow character={gameState.character} onUnequip={handleUnequipLogic} onEquip={handleEquipLogic} onClose={() => setShowEquipment(false)} />}

      {/* Oracle Modal */}
      {showOracle && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80" onClick={() => setShowOracle(false)}>
              <div className="bg-dnd-panel border-2 border-dnd-gold p-6 rounded-lg max-w-sm w-full text-center relative" onClick={e => e.stopPropagation()}>
                  <h3 className="text-xl font-fantasy text-dnd-gold mb-4">Оракул (d6)</h3>
                  {!oracleResult ? (
                    <button onClick={handleOracleRoll} className="w-full bg-dnd-gold text-black font-bold py-3 rounded hover:bg-yellow-400 mb-2">Бросок</button>
                  ) : (
                    <div className="mb-4">
                        <div className="text-4xl text-white">{oracleResult.roll}</div>
                        <div className="text-dnd-gold">{oracleResult.text}</div>
                        <button onClick={applyOracleToNarrative} className="w-full mt-2 bg-dnd-gold text-black font-bold py-2 rounded">Внедрить</button>
                    </div>
                  )}
              </div>
          </div>
      )}

      {showDebug && onStateUpdate && <DebugWindow character={gameState.character} onUpdate={onStateUpdate} onClose={() => setShowDebug(false)} />}

      {/* LEFT PANEL */}
      <div className={`${mobileTab === 'SHEET' ? 'block absolute inset-0 z-20 bg-dnd-dark' : 'hidden'} md:flex md:static md:w-1/4 h-full border-r border-gray-700 bg-[#1e1e1e] flex-col`}>
        <div className="flex-1 overflow-y-auto p-4">
            <button onClick={() => setMobileTab('CHAT')} className="md:hidden w-full mb-4 bg-gray-800 text-gray-300 py-2 rounded border border-gray-600">&larr; Чат</button>
            <CharacterSheet character={gameState.character} onUpdate={onStateUpdate} onAction={onAction} onOpenEquipment={() => setShowEquipment(true)} onRollRequest={handleRollRequest} />
        </div>
        <div className="shrink-0 w-full z-10 relative bg-[#1e1e1e] border-t border-gray-800">
             <DiceRoller activeRollRequest={activeRoll ? { statName: activeRoll.statName, modifier: activeRoll.mod } : null} onRollComplete={handleRollComplete} />
        </div>
      </div>

      {/* CENTER PANEL */}
      <div className={`flex-1 h-full flex flex-col relative transition-all duration-1000 ${mobileTab !== 'CHAT' ? 'hidden md:flex' : 'flex'}`}>
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none bg-dnd-dark">
            {gameState.currentAsciiArt ? (
               <div className="w-full h-full flex items-center justify-center opacity-20"><pre className="font-mono text-[10px] md:text-xs leading-none text-gray-400 whitespace-pre text-center">{gameState.currentAsciiArt}</pre></div>
            ) : (<div className="w-full h-full opacity-5 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"></div>)}
        </div>

        {/* Header with HP in Combat & Stats */}
        <div className="bg-dnd-panel/90 border-b border-gray-700 p-2 text-center shadow-lg z-10 flex justify-between items-center px-4 shrink-0 backdrop-blur-sm h-12">
           <button onClick={() => setMobileTab('SHEET')} className="md:hidden text-dnd-gold text-xs border px-2 py-1 rounded">Герой</button>
           
           {gameState.combat.isActive ? (
               <div className="flex gap-4 items-center mx-auto animate-pulse">
                   <span className="text-red-500 font-bold font-fantasy tracking-widest">⚔️ БОЙ ⚔️</span>
                   <span className="text-gray-400 text-xs">Раунд {gameState.combat.round}</span>
               </div>
           ) : (
                <div className="flex items-center gap-4 mx-auto">
                    <h1 className="text-dnd-gold font-fantasy tracking-widest text-lg truncate px-2 hidden md:block">{gameState.character.location}</h1>
                    <div className="flex gap-4 text-xs">
                        <div className="flex items-center gap-1 text-blue-300" title="Класс Доспеха">
                            <span>🛡️</span> <span className="font-bold text-base">{gameState.character.ac}</span>
                        </div>
                        <div className="flex items-center gap-1 text-red-300" title="Урон Оружием">
                             <span>⚔️</span> <span className="font-bold text-base">{dmgDisplay}</span>
                        </div>
                    </div>
                </div>
           )}

           <button onClick={() => setMobileTab('INVENTORY')} className="md:hidden text-dnd-gold text-xs border px-2 py-1 rounded">Инв.</button>
        </div>

        {/* COMBAT ENEMY CARDS OVERLAY */}
        {gameState.combat.isActive && (
            <div className="bg-black/40 p-2 flex gap-2 overflow-x-auto z-10 border-b border-red-900/50 min-h-[80px]">
                {gameState.combat.enemies.map(enemy => (
                    <div key={enemy.id} className={`p-2 rounded border min-w-[120px] transition-all ${enemy.isDead ? 'bg-gray-900 border-gray-700 opacity-50 grayscale' : 'bg-red-900/40 border-red-500 shadow-md'}`}>
                        <div className="font-bold text-xs text-white truncate">{enemy.name}</div>
                        <div className="flex justify-between items-center mt-1">
                             <span className="text-[10px] text-gray-300">HP: {enemy.hp}/{enemy.maxHp}</span>
                             <span className="text-[10px] text-gray-300">AC: {enemy.ac}</span>
                        </div>
                        <div className="w-full bg-gray-800 h-1 mt-1 rounded-full overflow-hidden">
                            <div className="bg-red-500 h-full" style={{ width: `${(enemy.hp / enemy.maxHp) * 100}%` }}></div>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 z-10">
          {/* Combat Log */}
          {gameState.combat.isActive && gameState.combat.log.length > 0 && (
             <div className="bg-black/60 border border-gray-700 rounded p-2 text-xs font-mono text-gray-400 mb-4 max-h-24 overflow-y-auto">
                 {gameState.combat.log.slice(-3).map((log, i) => <div key={i}>&gt; {log}</div>)}
             </div>
          )}

          {gameState.messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[90%] rounded-lg p-3 shadow-xl ${msg.role === 'user' ? 'bg-blue-900/60 text-blue-100' : 'bg-[#2a2a2a]/80 text-gray-200'}`}>
                {msg.role === 'model' && <span className="text-dnd-gold font-bold text-xs block mb-1">МАСТЕР</span>}
                <div className="prose prose-invert max-w-none prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown></div>
              </div>
            </div>
          ))}
          {gameState.isLoading && <div className="text-dnd-muted italic animate-pulse">Мастер думает...</div>}
          <div ref={chatEndRef} />
        </div>

        {/* Action Area - Dynamic based on Combat */}
        <div className="bg-dnd-panel/90 border-t border-gray-700 p-4 shrink-0 z-10 backdrop-blur-sm pb-20 md:pb-4">
          
          {gameState.combat.isActive ? (
             <div className="grid grid-cols-2 gap-2">
                 {gameState.combat.step === 'PLAYER_ACTION_SELECT' ? (
                     <>
                        <button onClick={() => onCombatAction?.("ATTACK")} className="bg-red-900 hover:bg-red-700 text-white font-bold py-3 rounded border border-red-500 uppercase tracking-widest">
                            ⚔️ Атака
                        </button>
                        <button onClick={() => onCombatAction?.("SPELL")} className="bg-blue-900 hover:bg-blue-700 text-white font-bold py-3 rounded border border-blue-500 uppercase tracking-widest">
                            ✨ Заклинание
                        </button>
                        <button onClick={() => onCombatAction?.("FLEE")} className="bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold py-3 rounded border border-gray-500 uppercase tracking-widest">
                            🏃 Отступление
                        </button>
                     </>
                 ) : (
                     <div className="col-span-2 text-center text-dnd-gold font-fantasy text-xl animate-pulse py-2">
                         {gameState.combat.step === 'INITIATIVE' && "БРОСОК ИНИЦИАТИВЫ..."}
                         {gameState.combat.step === 'PLAYER_ROLL_ATTACK' && "БРОСОК АТАКИ..."}
                         {gameState.combat.step === 'PLAYER_ROLL_DAMAGE' && "БРОСОК УРОНА..."}
                         {gameState.combat.step === 'ENEMY_TURN_RESOLVE' && "ХОД ВРАГА..."}
                     </div>
                 )}
             </div>
          ) : (
             <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
                    {gameState.availableActions.slice(0, 4).map((action, index) => (
                    <button key={index} onClick={() => onAction(action)} disabled={gameState.isLoading} className="text-left px-4 py-3 bg-[#1a1a1a]/80 hover:bg-dnd-accent border border-gray-600 hover:border-red-500 rounded text-sm group">
                        <span className="font-bold text-dnd-gold group-hover:text-white mr-2">{index + 1}.</span>
                        <span className="text-gray-300 group-hover:text-white">{action}</span>
                    </button>
                    ))}
                </div>
                <form onSubmit={handleManualSubmit} className="flex gap-2">
                    <input name="customAction" type="text" placeholder="Действие..." className="flex-1 bg-[#151515] border border-gray-600 rounded px-4 py-2 text-white focus:outline-none focus:border-dnd-gold" disabled={gameState.isLoading} />
                    <button type="submit" disabled={gameState.isLoading} className="bg-dnd-gold text-black font-bold px-6 py-2 rounded hover:bg-yellow-400">&rarr;</button>
                </form>
             </>
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
       <div className={`${mobileTab === 'INVENTORY' ? 'block absolute inset-0 z-20 bg-dnd-dark' : 'hidden'} md:block md:static md:w-1/4 h-full border-l border-gray-700 bg-[#1e1e1e] p-4`}>
         <button onClick={() => setMobileTab('CHAT')} className="md:hidden w-full mb-4 bg-gray-800 text-gray-300 py-2 rounded border border-gray-600">&larr; Чат</button>
         <InventoryAndQuests character={gameState.character} onAction={onAction} onEquip={handleEquipLogic} />
      </div>
    </div>
  );
};

export default GameInterface;