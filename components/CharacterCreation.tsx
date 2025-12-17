import React, { useState, useEffect } from 'react';
import { CharacterState, InventoryItem } from '../types';
import { SPECIES_DATA, CLASSES_DATA, BACKGROUNDS_DATA, getStartingResource } from '../constants';
import Tooltip from './Tooltip';

interface CharacterCreationProps {
  onConfirm: (character: CharacterState) => void;
}

type Step = 'SPECIES' | 'CLASS' | 'BACKGROUND' | 'STATS'; // Changed REVIEW to STATS

const CharacterCreation: React.FC<CharacterCreationProps> = ({ onConfirm }) => {
  const [step, setStep] = useState<Step>('SPECIES');
  const [selectedSpecies, setSelectedSpecies] = useState(SPECIES_DATA[0]);
  const [selectedClass, setSelectedClass] = useState(CLASSES_DATA[0]);
  const [selectedSubclass, setSelectedSubclass] = useState(CLASSES_DATA[0].subclasses[0]);
  const [selectedBackground, setSelectedBackground] = useState(BACKGROUNDS_DATA[0]);
  
  const [name, setName] = useState('');
  
  // State for base stats (before background bonuses)
  const [baseStats, setBaseStats] = useState<number[]>([15, 14, 13, 12, 10, 8]); // Default Standard Array
  const [rollMode, setRollMode] = useState<'STANDARD' | 'ROLLED'>('STANDARD');

  // Helper: Roll 4d6 drop lowest
  const rollStat = () => {
    const rolls = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1);
    rolls.sort((a, b) => a - b);
    return rolls.slice(1).reduce((a, b) => a + b, 0);
  };

  const handleRollStats = () => {
    const newStats = Array.from({ length: 6 }, rollStat).sort((a, b) => b - a);
    setBaseStats(newStats);
    setRollMode('ROLLED');
  };

  const handleStandardArray = () => {
    setBaseStats([15, 14, 13, 12, 10, 8]);
    setRollMode('STANDARD');
  };

  // Smartly distribute stats based on Class priority
  const getDistrubutedStats = () => {
    const sortedValues = [...baseStats].sort((a, b) => b - a); // Highest to lowest
    const stats = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    
    // Priority map based on class
    let priority: (keyof typeof stats)[] = ['str', 'con', 'dex', 'wis', 'int', 'cha']; // Fallback (Fighter-ish)

    switch (selectedClass.name) {
      case "Варвар": priority = ['str', 'con', 'dex', 'wis', 'cha', 'int']; break;
      case "Бард": priority = ['cha', 'dex', 'con', 'wis', 'int', 'str']; break;
      case "Жрец": priority = ['wis', 'con', 'str', 'int', 'dex', 'cha']; break;
      case "Друид": priority = ['wis', 'con', 'dex', 'int', 'str', 'cha']; break;
      case "Воин": priority = ['str', 'con', 'dex', 'wis', 'int', 'cha']; break; // Str build default
      case "Монах": priority = ['dex', 'wis', 'con', 'str', 'int', 'cha']; break;
      case "Паладин": priority = ['str', 'cha', 'con', 'wis', 'dex', 'int']; break;
      case "Следопыт": priority = ['dex', 'wis', 'con', 'str', 'int', 'cha']; break;
      case "Плут": priority = ['dex', 'int', 'con', 'wis', 'cha', 'str']; break;
      case "Чародей": priority = ['cha', 'con', 'dex', 'wis', 'int', 'str']; break;
      case "Колдун": priority = ['cha', 'con', 'dex', 'wis', 'int', 'str']; break;
      case "Волшебник": priority = ['int', 'con', 'dex', 'wis', 'cha', 'str']; break;
    }

    // Assign highest values to highest priority stats
    priority.forEach((stat, index) => {
      stats[stat] = sortedValues[index];
    });

    return stats;
  };

  const getFinalStats = () => {
    const distributed = getDistrubutedStats();
    const bonuses = selectedBackground.bonuses as any;
    
    return {
      str: distributed.str + (bonuses.str || 0),
      dex: distributed.dex + (bonuses.dex || 0),
      con: distributed.con + (bonuses.con || 0),
      int: distributed.int + (bonuses.int || 0),
      wis: distributed.wis + (bonuses.wis || 0),
      cha: distributed.cha + (bonuses.cha || 0),
    };
  };

  const getModifier = (val: number) => Math.floor((val - 10) / 2);

  const handleFinish = () => {
    if (!name.trim()) return;

    const finalStats = getFinalStats();
    const hitDieValue = parseInt(selectedClass.hitDie.replace('d', ''));
    const hp = hitDieValue + getModifier(finalStats.con);

    const hasSubclass = selectedClass.subclassLevel === 1;
    const finalSubclass = hasSubclass ? selectedSubclass.name : undefined;
    const subclassFeatures = hasSubclass ? selectedSubclass.features : [];

    // Expanded Explorer's Pack items
    const startingInventory: InventoryItem[] = [
        { name: "Рюкзак", description: "Вместительный кожаный рюкзак.", type: 'misc', rarity: 'common' },
        { name: "Спальник", description: "Свернутый теплый спальный мешок.", type: 'misc', rarity: 'common' },
        { name: "Столовый набор", description: "Металлическая миска, кружка и ложка.", type: 'misc', rarity: 'common' },
        { name: "Трутница", description: "Коробочка с кремнем и кресалом.", type: 'misc', rarity: 'common' },
        { name: "Факелы (10 шт)", description: "Связка факелов. Горят 1 час.", type: 'consumable', rarity: 'common' },
        { name: "Рацион (10 дней)", description: "Сухари, вяленое мясо и орехи.", type: 'consumable', rarity: 'common' },
        { name: "Бурдюк", description: "Кожаный мешок с водой (2 литра).", type: 'consumable', rarity: 'common' },
        { name: "Веревка (50 фт)", description: "Прочная пеньковая веревка.", type: 'misc', rarity: 'common' }
    ];

    const newChar: CharacterState = {
      name,
      race: selectedSpecies.name,
      class: selectedClass.name,
      subclass: finalSubclass,
      background: selectedBackground.name,
      level: 1,
      xp: 0,
      hp: hp,
      maxHp: hp,
      ac: 10 + getModifier(finalStats.dex),
      gold: 15,
      stats: finalStats,
      inventory: startingInventory,
      equipment: selectedClass.equipment,
      quests: [],
      location: "Начало пути",
      features: [
        ...selectedSpecies.features, 
        ...selectedClass.features, 
        ...subclassFeatures,
        `Черта: ${selectedBackground.feat}`
      ],
      heroicInspiration: false,
      exhaustion: 0,
      originFeat: selectedBackground.feat,
      classResource: getStartingResource(selectedClass.name, 1)
    };

    onConfirm(newChar);
  };

  // --- RENDERERS ---

  const renderSpeciesStep = () => (
    <div className="h-full flex flex-col">
      <h2 className="text-3xl font-fantasy text-dnd-gold text-center mb-4">Вид (Species)</h2>
      <p className="text-center text-gray-400 mb-6 text-sm">В правилах 2024 Вид определяет ваши физические свойства, но не характеристики.</p>
      
      <div className="flex-1 flex gap-4 overflow-hidden">
        <div className="w-1/3 overflow-y-auto space-y-2">
          {SPECIES_DATA.map((r) => (
            <div 
              key={r.name}
              onClick={() => setSelectedSpecies(r)}
              className={`p-3 rounded border cursor-pointer ${selectedSpecies.name === r.name ? 'bg-dnd-panel border-dnd-gold text-white' : 'bg-[#151515] border-gray-700 text-gray-400'}`}
            >
              <div className="font-bold">{r.name}</div>
            </div>
          ))}
        </div>
        <div className="w-2/3 bg-dnd-panel border border-gray-700 p-6 rounded overflow-y-auto">
           <h3 className="text-2xl font-fantasy text-dnd-gold mb-4">{selectedSpecies.name}</h3>
           <p className="text-gray-300 italic mb-4">{selectedSpecies.description}</p>
           <h4 className="text-dnd-muted text-xs uppercase font-bold mb-2">Особенности</h4>
           <ul className="list-disc list-inside text-gray-200 text-sm space-y-1">
             {selectedSpecies.features.map(f => <li key={f}>{f}</li>)}
           </ul>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button onClick={() => setStep('CLASS')} className="bg-dnd-gold text-black font-bold px-6 py-2 rounded">Далее &rarr;</button>
      </div>
    </div>
  );

  const renderClassStep = () => (
    <div className="h-full flex flex-col">
      <h2 className="text-3xl font-fantasy text-dnd-gold text-center mb-6">Класс</h2>
      <div className="flex-1 flex gap-4 overflow-hidden">
        <div className="w-1/3 overflow-y-auto space-y-2">
          {CLASSES_DATA.map((c) => (
            <div 
              key={c.name}
              onClick={() => {
                setSelectedClass(c);
                setSelectedSubclass(c.subclasses[0]);
              }}
              className={`p-3 rounded border cursor-pointer ${selectedClass.name === c.name ? 'bg-dnd-panel border-dnd-gold text-white' : 'bg-[#151515] border-gray-700 text-gray-400'}`}
            >
              <div className="font-bold">{c.name}</div>
            </div>
          ))}
        </div>
        <div className="w-2/3 bg-dnd-panel border border-gray-700 p-6 rounded overflow-y-auto">
           <h3 className="text-2xl font-fantasy text-dnd-gold mb-2">{selectedClass.name}</h3>
           <p className="text-gray-300 italic mb-4 text-sm">{selectedClass.description}</p>
           
           <div className="grid grid-cols-2 gap-4 text-sm">
             <div>
               <h4 className="text-dnd-muted font-bold">Кость Хитов</h4>
               <span>{selectedClass.hitDie}</span>
             </div>
             <div>
               <h4 className="text-dnd-muted font-bold">Главная хар-ка</h4>
               <span>{selectedClass.primaryAbility}</span>
             </div>
           </div>

           {selectedClass.subclassLevel === 1 && (
             <div className="mt-4 border-t border-gray-600 pt-4">
               <h4 className="text-dnd-gold font-bold mb-2">Выберите Подкласс (1 ур.)</h4>
               <div className="flex gap-2">
                 {selectedClass.subclasses.map(sub => (
                   <button 
                    key={sub.name}
                    onClick={() => setSelectedSubclass(sub)}
                    className={`flex-1 p-2 rounded border text-xs ${selectedSubclass.name === sub.name ? 'bg-yellow-900 border-dnd-gold text-white' : 'border-gray-600 text-gray-400'}`}
                   >
                     {sub.name}
                   </button>
                 ))}
               </div>
               <p className="text-xs text-gray-400 mt-2 italic">{selectedSubclass.description}</p>
             </div>
           )}
        </div>
      </div>
      <div className="mt-4 flex justify-between">
        <button onClick={() => setStep('SPECIES')} className="text-gray-400 px-4">Назад</button>
        <button onClick={() => setStep('BACKGROUND')} className="bg-dnd-gold text-black font-bold px-6 py-2 rounded">Далее &rarr;</button>
      </div>
    </div>
  );

  const renderBackgroundStep = () => (
    <div className="h-full flex flex-col">
      <h2 className="text-3xl font-fantasy text-dnd-gold text-center mb-2">Предыстория (Background)</h2>
      <p className="text-center text-gray-400 mb-6 text-sm">В 2024 году Предыстория дает Характеристики и Начальную Черту.</p>

      <div className="flex-1 flex gap-4 overflow-hidden">
        <div className="w-1/3 overflow-y-auto space-y-2">
          {BACKGROUNDS_DATA.map((b) => (
            <div 
              key={b.name}
              onClick={() => setSelectedBackground(b)}
              className={`p-3 rounded border cursor-pointer ${selectedBackground.name === b.name ? 'bg-dnd-panel border-dnd-gold text-white' : 'bg-[#151515] border-gray-700 text-gray-400'}`}
            >
              <div className="font-bold">{b.name}</div>
            </div>
          ))}
        </div>
        <div className="w-2/3 bg-dnd-panel border border-gray-700 p-6 rounded overflow-y-auto">
           <h3 className="text-2xl font-fantasy text-dnd-gold mb-2">{selectedBackground.name}</h3>
           <p className="text-gray-300 italic mb-4">{selectedBackground.description}</p>
           
           <div className="mb-4">
             <h4 className="text-dnd-muted font-bold uppercase text-xs">Бонусы Характеристик</h4>
             <div className="flex gap-2 mt-1">
               {Object.entries(selectedBackground.bonuses).map(([k, v]) => (
                 <span key={k} className="bg-green-900 text-green-100 px-2 py-1 rounded text-xs uppercase font-bold">{k} +{v}</span>
               ))}
             </div>
           </div>

           <div className="mb-4">
             <h4 className="text-dnd-muted font-bold uppercase text-xs">Начальная Черта (Origin Feat)</h4>
             <div className="text-dnd-gold font-bold mt-1">{selectedBackground.feat}</div>
           </div>
           
           <div>
             <h4 className="text-dnd-muted font-bold uppercase text-xs">Владения</h4>
             <div className="text-sm text-gray-300">{selectedBackground.proficiencies.join(", ")}</div>
           </div>
        </div>
      </div>
      <div className="mt-4 flex justify-between">
        <button onClick={() => setStep('CLASS')} className="text-gray-400 px-4">Назад</button>
        <button onClick={() => setStep('STATS')} className="bg-dnd-gold text-black font-bold px-6 py-2 rounded">Далее &rarr;</button>
      </div>
    </div>
  );

  const renderStatsAndReviewStep = () => {
    const finalStats = getFinalStats();
    
    return (
      <div className="h-full flex flex-col items-center justify-center">
         <h2 className="text-3xl font-fantasy text-dnd-gold text-center mb-6">Характеристики и Финал</h2>
         <div className="w-full max-w-4xl bg-dnd-panel border border-gray-700 p-6 rounded shadow-lg flex flex-col md:flex-row gap-6">
            
            {/* LEFT: Stats Generation */}
            <div className="flex-1 border-r border-gray-700 pr-6">
                <h3 className="text-xl font-bold text-white mb-4">Генерация Характеристик</h3>
                <div className="flex gap-2 mb-4">
                    <button 
                        onClick={handleStandardArray}
                        className={`flex-1 py-2 text-sm rounded border ${rollMode === 'STANDARD' ? 'bg-dnd-gold text-black border-dnd-gold' : 'bg-transparent text-gray-400 border-gray-600'}`}
                    >
                        Стандартный (15,14...)
                    </button>
                    <button 
                        onClick={handleRollStats}
                        className={`flex-1 py-2 text-sm rounded border ${rollMode === 'ROLLED' ? 'bg-dnd-gold text-black border-dnd-gold' : 'bg-transparent text-gray-400 border-gray-600'}`}
                    >
                        Бросить кости (4d6)
                    </button>
                </div>

                <div className="bg-[#151515] p-3 rounded mb-4 text-center">
                    <div className="text-xs text-dnd-muted mb-2">ВАШИ ЗНАЧЕНИЯ (РАСПРЕДЕЛЯЮТСЯ АВТОМАТИЧЕСКИ)</div>
                    <div className="flex justify-center gap-2">
                        {baseStats.map((v, i) => (
                            <span key={i} className="bg-gray-800 text-white font-bold w-8 h-8 flex items-center justify-center rounded border border-gray-600">
                                {v}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(finalStats).map(([k, v]) => {
                      const bonus = (selectedBackground.bonuses as any)[k] || 0;
                      return (
                        <div key={k} className="bg-[#1a1a1a] p-2 rounded flex justify-between items-center border border-gray-700">
                            <span className="uppercase text-xs font-bold text-gray-400">{k}</span>
                            <div className="flex items-center">
                                <span className="font-bold text-white text-lg">{v}</span>
                                {bonus > 0 && <span className="ml-1 text-[10px] text-green-400">(+{bonus})</span>}
                            </div>
                        </div>
                      );
                  })}
                </div>
                <div className="text-xs text-gray-500 mt-2 italic text-center">
                    Система автоматически назначает лучшие значения под класс {selectedClass.name}.
                </div>
            </div>

            {/* RIGHT: Final Details */}
            <div className="flex-1 flex flex-col">
                <h3 className="text-xl font-bold text-white mb-4">Герой</h3>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#151515] border border-gray-600 rounded p-4 text-xl text-white mb-4 font-fantasy focus:border-dnd-gold outline-none"
                  placeholder="Введите имя..."
                />
                
                <div className="space-y-2 text-sm text-gray-300 flex-1">
                   <div className="flex justify-between border-b border-gray-800 pb-1"><span>Вид:</span> <span className="text-white">{selectedSpecies.name}</span></div>
                   <div className="flex justify-between border-b border-gray-800 pb-1"><span>Класс:</span> <span className="text-white">{selectedClass.name}</span></div>
                   <div className="flex justify-between border-b border-gray-800 pb-1"><span>Предыстория:</span> <span className="text-white">{selectedBackground.name}</span></div>
                   <div className="flex justify-between border-b border-gray-800 pb-1">
                       <span>Черта:</span> 
                       <Tooltip text={selectedBackground.feat}>
                         <span className="text-dnd-gold cursor-help">{selectedBackground.feat}</span>
                       </Tooltip>
                   </div>
                   <div className="flex justify-between pt-2">
                       <span>Здоровье (HP):</span> 
                       <span className="text-green-400 font-bold">
                           {parseInt(selectedClass.hitDie.replace('d', '')) + getModifier(finalStats.con)}
                       </span>
                   </div>
                </div>

                <button 
                    onClick={handleFinish}
                    disabled={!name.trim()}
                    className="w-full mt-6 bg-dnd-gold text-black font-fantasy text-xl py-3 rounded hover:bg-yellow-400 disabled:opacity-50 transition-all shadow-lg"
                >
                    Начать Игру
                </button>
            </div>
         </div>
         <button onClick={() => setStep('BACKGROUND')} className="mt-4 text-gray-500">Назад</button>
      </div>
    );
  };

  return (
    <div className="h-screen w-full bg-dnd-dark flex flex-col p-4 md:p-8">
      <div className="flex-1 max-w-5xl mx-auto w-full pt-6">
        {step === 'SPECIES' && renderSpeciesStep()}
        {step === 'CLASS' && renderClassStep()}
        {step === 'BACKGROUND' && renderBackgroundStep()}
        {step === 'STATS' && renderStatsAndReviewStep()}
      </div>
    </div>
  );
};

export default CharacterCreation;