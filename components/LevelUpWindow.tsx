import React, { useState } from 'react';
import { CharacterState } from '../types';
import { CLASSES_DATA, CLASS_LEVEL_FEATURES } from '../constants';

interface LevelUpWindowProps {
  character: CharacterState;
  newLevel: number;
  onConfirm: (updates: Partial<CharacterState>) => void;
}

const LevelUpWindow: React.FC<LevelUpWindowProps> = ({ character, newLevel, onConfirm }) => {
  const [asiSelection, setAsiSelection] = useState<string[]>([]);
  const [selectedSubclass, setSelectedSubclass] = useState<any>(null);
  
  // Find Class Data
  const classData = CLASSES_DATA.find(c => c.name === character.class);
  const hitDie = classData ? parseInt(classData.hitDie.replace('d', '')) : 8;
  const conMod = Math.floor((character.stats.con - 10) / 2);
  
  // Solo Balance: Max Hit Die + CON
  const hpGain = hitDie + conMod;
  const newMaxHp = character.maxHp + hpGain;

  // Features
  const featuresMap = CLASS_LEVEL_FEATURES[character.class] || CLASS_LEVEL_FEATURES["default"];
  const newFeatures = featuresMap[newLevel] || [];

  // Check for Ability Score Improvement (Levels 4, 8, 12, 16, 19)
  const isAsiLevel = [4, 8, 12, 16, 19].includes(newLevel);

  // Check for Subclass Selection
  const subclassLevel = classData?.subclassLevel || 0;
  const isSubclassSelectionLevel = newLevel === subclassLevel;

  // Auto-select first subclass if not selected yet to prevent error
  if (isSubclassSelectionLevel && !selectedSubclass && classData?.subclasses.length) {
     setSelectedSubclass(classData.subclasses[0]);
  }

  const handleStatToggle = (stat: string) => {
    if (asiSelection.includes(stat)) {
      setAsiSelection(prev => prev.filter(s => s !== stat));
    } else {
      if (asiSelection.length < 2) {
        setAsiSelection(prev => [...prev, stat]);
      }
    }
  };

  const handleConfirm = () => {
    const updates: Partial<CharacterState> = {
      level: newLevel,
      maxHp: newMaxHp,
      hp: newMaxHp, // Heal to full on level up
      features: [...character.features, ...newFeatures]
    };

    if (isSubclassSelectionLevel && selectedSubclass) {
      updates.subclass = selectedSubclass.name;
      // Add subclass features
      updates.features = [...(updates.features || []), ...selectedSubclass.features];
    }

    if (isAsiLevel && asiSelection.length > 0) {
      const newStats = { ...character.stats };
      if (asiSelection.length === 1) {
        const key = asiSelection[0] as keyof typeof newStats;
        newStats[key] += 2;
      } else if (asiSelection.length === 2) {
        asiSelection.forEach(stat => {
          const key = stat as keyof typeof newStats;
          newStats[key] += 1;
        });
      }
      updates.stats = newStats;
    }

    onConfirm(updates);
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-dnd-panel border-2 border-dnd-gold rounded-lg p-8 max-w-4xl w-full shadow-[0_0_50px_rgba(241,196,15,0.2)] animate-fade-in my-8">
        
        <div className="text-center mb-8">
          <h2 className="text-4xl font-fantasy text-dnd-gold mb-2">НОВЫЙ УРОВЕНЬ!</h2>
          <div className="text-2xl text-white font-bold">
             Уровень {character.level} &rarr; <span className="text-dnd-gold">{newLevel}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          {/* Health Increase */}
          <div className="bg-[#151515] p-4 rounded border border-gray-700">
            <h3 className="text-dnd-muted uppercase font-bold text-sm mb-2">Здоровье (Соло режим: Максимум)</h3>
            <div className="flex items-center justify-center text-3xl font-fantasy text-green-400">
              +{hpGain} <span className="text-sm ml-2 text-gray-500">HP</span>
            </div>
            <div className="text-center text-gray-400 text-sm mt-1">
               {character.maxHp} &rarr; <span className="text-white font-bold">{newMaxHp}</span>
            </div>
          </div>

          {/* New Features List */}
          <div className="bg-[#151515] p-4 rounded border border-gray-700">
            <h3 className="text-dnd-muted uppercase font-bold text-sm mb-2">Новые способности</h3>
            {newFeatures.length > 0 ? (
              <ul className="list-disc list-inside text-gray-200 space-y-1">
                {newFeatures.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            ) : (
              <div className="text-gray-500 italic">Нет новых способностей на этом уровне.</div>
            )}
          </div>
        </div>

        {/* SUBCLASS SELECTION */}
        {isSubclassSelectionLevel && classData && (
          <div className="mb-8 border-t border-gray-700 pt-6">
             <h3 className="text-xl font-fantasy text-dnd-gold text-center mb-4">Выберите Архетип</h3>
             <p className="text-center text-gray-400 text-sm mb-6">
               На {subclassLevel} уровне вы выбираете специализацию, определяющую ваш дальнейший путь.
             </p>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {classData.subclasses.map((sub: any) => (
                 <div 
                   key={sub.name}
                   onClick={() => setSelectedSubclass(sub)}
                   className={`p-4 rounded border cursor-pointer transition-all ${
                     selectedSubclass?.name === sub.name 
                       ? 'bg-[#2a2a2a] border-dnd-gold shadow-[0_0_15px_rgba(241,196,15,0.3)]' 
                       : 'bg-[#151515] border-gray-700 hover:border-gray-500'
                   }`}
                 >
                   <h4 className={`font-fantasy text-lg mb-2 ${selectedSubclass?.name === sub.name ? 'text-dnd-gold' : 'text-gray-300'}`}>
                     {sub.name}
                   </h4>
                   <p className="text-sm text-gray-400 mb-3">{sub.description}</p>
                   <div className="text-xs text-dnd-muted">
                     <span className="font-bold uppercase">Особенности:</span> {sub.features.join(", ")}
                   </div>
                 </div>
               ))}
             </div>
          </div>
        )}

        {/* Ability Score Improvement */}
        {isAsiLevel && (
          <div className="mb-8 border-t border-gray-700 pt-6">
            <h3 className="text-xl font-fantasy text-dnd-gold text-center mb-4">Улучшение Характеристик</h3>
            <p className="text-center text-gray-400 text-sm mb-4">
              Выберите 2 характеристики для +1 или 1 характеристику для +2.
            </p>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {Object.entries(character.stats).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => handleStatToggle(key)}
                  className={`p-2 rounded border text-center transition-all ${
                    asiSelection.includes(key)
                      ? 'bg-dnd-gold text-black border-dnd-gold font-bold'
                      : 'bg-[#1a1a1a] border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}
                  disabled={asiSelection.length >= 2 && !asiSelection.includes(key)}
                >
                  <div className="text-xs uppercase">{key}</div>
                  <div className="text-lg">{val}</div>
                  {asiSelection.includes(key) && (
                     <div className="text-xs font-bold">
                       {asiSelection.length === 1 && asiSelection[0] === key ? '+2' : '+1'}
                     </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-center">
          <button 
            onClick={handleConfirm}
            disabled={
              (isAsiLevel && asiSelection.length === 0) || 
              (isSubclassSelectionLevel && !selectedSubclass)
            }
            className="bg-dnd-gold text-black font-fantasy text-xl px-12 py-3 rounded shadow-lg hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Принять
          </button>
        </div>

      </div>
    </div>
  );
};

export default LevelUpWindow;