import React from 'react';
import { CharacterState } from '../types';
import Tooltip from './Tooltip';

interface CharacterSheetProps {
  character: CharacterState;
  onUpdate?: (update: Partial<CharacterState>) => void;
  onAction?: (action: string) => void;
  onOpenEquipment?: () => void;
  onRollRequest?: (statName: string, mod: number) => void; // New prop for visual rolling
}

const StatBox = ({ label, value, onRoll }: { label: string; value: number, onRoll?: () => void }) => {
  const mod = Math.floor((value - 10) / 2);
  const sign = mod >= 0 ? '+' : '';
  
  return (
    <Tooltip text={label} description="Нажмите, чтобы сделать проверку характеристики (d20 + мод)">
      <div 
        onClick={onRoll}
        className="bg-dnd-panel border border-gray-700 p-2 rounded text-center shadow-md cursor-pointer hover:border-dnd-gold hover:bg-[#2a2a2a] transition-all active:scale-95 group"
      >
        <div className="text-xs text-dnd-muted uppercase tracking-wider font-bold group-hover:text-white">{label}</div>
        <div className="text-xl font-fantasy text-dnd-text group-hover:text-dnd-gold transition-colors">{value}</div>
        <div className="text-xs text-dnd-gold font-bold">{sign}{mod}</div>
      </div>
    </Tooltip>
  );
};

const CharacterSheet: React.FC<CharacterSheetProps> = ({ character, onUpdate, onAction, onOpenEquipment, onRollRequest }) => {
  
  const handleStatRoll = (statName: string, value: number) => {
    const mod = Math.floor((value - 10) / 2);
    
    // If we have the visual roller capability, use it
    if (onRollRequest) {
        onRollRequest(statName, mod);
    } else if (onAction) {
        // Fallback to text only
        const d20 = Math.floor(Math.random() * 20) + 1;
        const total = d20 + mod;
        let critText = "";
        if (d20 === 20) critText = " (КРИТИЧЕСКИЙ УСПЕХ!)";
        if (d20 === 1) critText = " (КРИТИЧЕСКИЙ ПРОВАЛ!)";
        onAction(`[МЕХАНИКА] Проверка ${statName}: d20(${d20}) + ${mod} = **${total}**${critText}`);
    }
  };

  const handleSpendInspiration = () => {
    if (character.heroicInspiration && onUpdate && onAction) {
       onUpdate({ heroicInspiration: false });
       onAction("Я трачу Героическое Вдохновение, чтобы перебросить последний результат!");
    }
  };

  const handleRest = (type: 'SHORT' | 'LONG') => {
    if (!onAction || !onUpdate) return;
    
    if (type === 'LONG') {
       onAction("Я устраиваю ДЛИТЕЛЬНЫЙ ОТДЫХ (Long Rest), разбивая лагерь на 8 часов.");
       // Optimistic update
       onUpdate({ 
           hp: character.maxHp, 
           exhaustion: Math.max(0, character.exhaustion - 1),
           classResource: character.classResource ? { ...character.classResource, current: character.classResource.max } : undefined
       });
    } else {
       onAction("Я устраиваю КОРОТКИЙ ОТДЫХ (Short Rest) на 1 час, чтобы перевязать раны.");
    }
  };

  const updateResource = (delta: number) => {
    if (character.classResource && onUpdate) {
      const newVal = Math.min(character.classResource.max, Math.max(0, character.classResource.current + delta));
      onUpdate({
        classResource: { ...character.classResource, current: newVal }
      });
    }
  };

  const exhaustionPenalty = character.exhaustion * 2;
  const speedPenalty = character.exhaustion * 5;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center space-x-4 mb-4">
        <img 
          src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${character.name}`}
          alt="Avatar" 
          className="w-16 h-16 rounded-full border-2 border-dnd-gold shadow-lg bg-gray-800"
        />
        <div>
          <h2 className="text-xl font-fantasy text-dnd-gold">{character.name}</h2>
          <p className="text-sm text-dnd-muted">
            {character.race} {character.class} 
            {character.subclass && <span className="text-gray-400"> ({character.subclass})</span>}
          </p>
          <p className="text-xs text-dnd-muted">Предыстория: {character.background}</p>
        </div>
      </div>

      {/* Vitals */}
      <div className="grid grid-cols-3 gap-2 text-center mb-4">
        <div className="bg-red-900/30 border border-red-900 p-2 rounded">
          <div className="text-xs text-red-300">ОЗ (HP)</div>
          <div className="font-bold">{character.hp} / {character.maxHp}</div>
        </div>
        <div className="bg-blue-900/30 border border-blue-900 p-2 rounded">
          <div className="text-xs text-blue-300">КД (AC)</div>
          <div className="font-bold">{character.ac}</div>
        </div>
        <Tooltip 
          text="Истощение (2024)" 
          description={`-2 * Уровень (${exhaustionPenalty}) ко всем броскам. -${speedPenalty} скорости. Смерть на 6.`}
        >
           <div className={`bg-gray-900/30 border p-2 rounded cursor-help ${character.exhaustion > 0 ? 'border-purple-500 bg-purple-900/20' : 'border-gray-700'}`}>
             <div className="text-xs text-gray-300">Истощ.</div>
             <div className="font-bold">
                {character.exhaustion} <span className="text-[10px] text-red-400">(-{exhaustionPenalty})</span>
             </div>
           </div>
        </Tooltip>
      </div>

      {/* Class Resource Tracker */}
      {character.classResource && (
        <div className="bg-[#1a1a1a] border border-gray-600 rounded p-2 mb-4">
          <div className="flex justify-between text-xs uppercase font-bold text-dnd-gold mb-1">
             <span>{character.classResource.name}</span>
             <span>{character.classResource.current} / {character.classResource.max}</span>
          </div>
          <div className="flex gap-1 h-6">
            <button 
              onClick={() => updateResource(-1)}
              className="w-8 bg-gray-700 hover:bg-red-900 text-white rounded font-bold"
            >-</button>
            <div className="flex-1 bg-gray-800 rounded overflow-hidden relative border border-gray-600">
               <div 
                 className="bg-blue-600 h-full transition-all duration-300" 
                 style={{ width: `${(character.classResource.current / character.classResource.max) * 100}%` }}
               ></div>
            </div>
            <button 
              onClick={() => updateResource(1)}
              className="w-8 bg-gray-700 hover:bg-green-900 text-white rounded font-bold"
            >+</button>
          </div>
        </div>
      )}

      {/* Heroic Inspiration Toggle */}
      <div 
        onClick={handleSpendInspiration}
        className={`p-2 rounded border mb-4 flex items-center justify-between cursor-pointer transition-all ${
          character.heroicInspiration 
            ? 'bg-yellow-900/40 border-dnd-gold hover:bg-yellow-900/60' 
            : 'bg-[#1a1a1a] border-gray-700 opacity-50 cursor-not-allowed'
        }`}
      >
         <span className="text-xs uppercase font-bold text-dnd-gold">Героическое Вдохновение</span>
         <div className={`w-3 h-3 rounded-full ${character.heroicInspiration ? 'bg-dnd-gold shadow-[0_0_8px_#f1c40f]' : 'bg-gray-600'}`}></div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2">
        <StatBox label="СИЛ" value={character.stats.str} onRoll={() => handleStatRoll("СИЛЫ", character.stats.str)} />
        <StatBox label="ЛОВ" value={character.stats.dex} onRoll={() => handleStatRoll("ЛОВКОСТИ", character.stats.dex)} />
        <StatBox label="ТЕЛ" value={character.stats.con} onRoll={() => handleStatRoll("ТЕЛОСЛОЖЕНИЯ", character.stats.con)} />
        <StatBox label="ИНТ" value={character.stats.int} onRoll={() => handleStatRoll("ИНТЕЛЛЕКТА", character.stats.int)} />
        <StatBox label="МУД" value={character.stats.wis} onRoll={() => handleStatRoll("МУДРОСТИ", character.stats.wis)} />
        <StatBox label="ХАР" value={character.stats.cha} onRoll={() => handleStatRoll("ХАРИЗМЫ", character.stats.cha)} />
      </div>

      {/* Equipment Button */}
      <div className="mt-6">
        <button 
            onClick={onOpenEquipment}
            className="w-full bg-[#2a2a2a] hover:bg-dnd-gold hover:text-black border border-dnd-gold text-dnd-gold font-fantasy py-3 px-4 rounded transition-all shadow-lg flex items-center justify-center gap-2"
        >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>
            Открыть Снаряжение
        </button>
      </div>

      {/* Resting Buttons */}
      <div className="mt-6 border-t border-gray-700 pt-4">
         <h3 className="text-dnd-gold font-fantasy mb-2 text-center text-sm">Привал и Отдых</h3>
         <div className="flex gap-2">
             <button 
               onClick={() => handleRest('SHORT')}
               className="flex-1 bg-[#2a2a2a] hover:bg-gray-700 border border-gray-600 text-xs py-2 rounded text-gray-300 active:scale-95 transition-transform"
             >
               Короткий (1ч)
             </button>
             <button 
               onClick={() => handleRest('LONG')}
               className="flex-1 bg-dnd-panel hover:bg-blue-900 border border-gray-600 text-xs py-2 rounded text-dnd-text active:scale-95 transition-transform"
             >
               Длительный (8ч)
             </button>
         </div>
      </div>

      {/* Features */}
      {character.features && character.features.length > 0 && (
        <div className="mt-4">
          <h3 className="text-dnd-gold font-fantasy border-b border-gray-700 pb-1 mb-2">Умения</h3>
          <div className="flex flex-wrap gap-1">
            {character.features.map((feat, idx) => {
              // Extract name and potentially description from feature object
              let featName = "";
              let featDesc = undefined;
              
              if (typeof feat === 'string') {
                  featName = feat;
                  // Try to split "Trait: Description" if AI formatted it that way
                  if (feat.includes(":")) {
                      const parts = feat.split(":");
                      featName = parts[0].trim();
                      featDesc = parts.slice(1).join(":").trim();
                  }
              } else if (typeof feat === 'object' && feat !== null) {
                  const featObj = feat as any;
                  featName = featObj.name || featObj.title || "Неизвестное умение";
                  featDesc = featObj.description || featObj.desc || featObj.text;
              }

              return (
                <Tooltip key={idx} text={featName} description={featDesc}>
                    <span className="text-[10px] bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-600 cursor-help hover:bg-gray-700 transition-colors">
                    {featName}
                    </span>
                </Tooltip>
              );
            })}
          </div>
        </div>
      )}
      
       {/* XP Bar */}
       <div className="mt-4 mb-2">
         <div className="flex justify-between text-xs mb-1">
           <span>Опыт (XP)</span>
           <span>{character.xp}</span>
         </div>
         <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
           <div className="bg-dnd-gold h-full" style={{ width: `${Math.min(100, character.xp / 10)}%` }}></div>
         </div>
       </div>
    </div>
  );
};

export default CharacterSheet;