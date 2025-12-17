import React, { useState } from 'react';
import { CharacterState } from '../types';

interface DebugWindowProps {
  character: CharacterState;
  onUpdate: (update: Partial<CharacterState>) => void;
  onClose: () => void;
}

const DebugWindow: React.FC<DebugWindowProps> = ({ character, onUpdate, onClose }) => {
  const [gold, setGold] = useState(character.gold);
  const [hp, setHp] = useState(character.hp);
  const [xp, setXp] = useState(character.xp);
  const [loc, setLoc] = useState(character.location);
  const [item, setItem] = useState("");

  const applyChanges = () => {
    onUpdate({
      gold,
      hp,
      xp,
      location: loc
    });
  };

  const handleAddItem = () => {
    if (item.trim()) {
      onUpdate({
        inventory: [...character.inventory, { name: item, description: "Добавлено через меню отладки." }]
      });
      setItem("");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-dnd-panel border-2 border-red-500 rounded p-6 w-full max-w-md shadow-[0_0_50px_rgba(255,0,0,0.3)]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-red-500 font-mono">DEBUG / CHEAT MENU</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white">&times;</button>
        </div>

        <div className="space-y-4 font-mono text-sm">
          <div>
            <label className="block text-gray-400 mb-1">HP (Current)</label>
            <input 
              type="number" 
              value={hp}
              onChange={(e) => setHp(parseInt(e.target.value))}
              className="w-full bg-black border border-gray-700 p-2 text-white"
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">Gold</label>
            <input 
              type="number" 
              value={gold}
              onChange={(e) => setGold(parseInt(e.target.value))}
              className="w-full bg-black border border-gray-700 p-2 text-white"
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">XP</label>
            <input 
              type="number" 
              value={xp}
              onChange={(e) => setXp(parseInt(e.target.value))}
              className="w-full bg-black border border-gray-700 p-2 text-white"
            />
          </div>
           <div>
            <label className="block text-gray-400 mb-1">Location Name</label>
            <input 
              type="text" 
              value={loc}
              onChange={(e) => setLoc(e.target.value)}
              className="w-full bg-black border border-gray-700 p-2 text-white"
            />
          </div>
          
          <div className="pt-4 border-t border-gray-800">
             <label className="block text-gray-400 mb-1">Add Item</label>
             <div className="flex gap-2">
               <input 
                  type="text" 
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  className="flex-1 bg-black border border-gray-700 p-2 text-white"
                  placeholder="Item name..."
                />
               <button onClick={handleAddItem} className="bg-blue-900 px-3 text-white border border-blue-700 hover:bg-blue-800">Add</button>
             </div>
          </div>

          <div className="flex gap-2 pt-4">
            <button 
              onClick={applyChanges}
              className="flex-1 bg-green-900 border border-green-700 text-green-100 py-2 hover:bg-green-800"
            >
              Apply Stats
            </button>
             <button 
              onClick={() => onUpdate({ hp: 0 })}
              className="flex-1 bg-red-900 border border-red-700 text-red-100 py-2 hover:bg-red-800"
            >
              KILL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DebugWindow;