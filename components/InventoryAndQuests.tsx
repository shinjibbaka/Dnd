import React, { useState } from 'react';
import { CharacterState, InventoryItem, Equipment } from '../types';
import Tooltip from './Tooltip';

interface Props {
  character: CharacterState;
  onAction?: (action: string) => void;
  onEquip?: (item: InventoryItem) => void;
}

const InventoryAndQuests: React.FC<Props> = ({ character, onAction, onEquip }) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'quests'>('inventory');

  const handleUseItem = (item: InventoryItem) => {
    if (onAction) {
      onAction(`Я использую предмет: ${item.name || "Неизвестный предмет"}.`);
    }
  };

  const handleEquipItem = (item: InventoryItem) => {
    if (onEquip) {
      onEquip(item);
    }
  };

  // Safe mapping of items to ensure they are objects and have string names
  const safeInventory = character.inventory.map(i => {
    if (typeof i === 'string') {
      return { name: i, description: "Предмет без описания.", type: 'misc' } as InventoryItem;
    }
    // Deep check to ensure i is an object and name is a string
    if (typeof i === 'object' && i !== null) {
        return {
            ...i,
            name: typeof i.name === 'string' ? i.name : "Неизвестный предмет",
            description: typeof i.description === 'string' ? i.description : "Описание отсутствует."
        } as InventoryItem;
    }
    return { name: "Ошибка данных", description: "", type: 'misc' } as InventoryItem;
  });

  // Safe mapping for quests to ensure they are strings
  const safeQuests = character.quests.map(q => {
      if (typeof q === 'string') return q;
      if (typeof q === 'object' && q !== null) {
          // If AI returns an object {name, description, status} or similar
          const obj = q as any;
          const text = obj.description || obj.name || obj.text || obj.title;
          if (text) return text;
          return JSON.stringify(q); // Fallback
      }
      return String(q);
  });

  return (
    <div className="h-full flex flex-col">
      <div className="flex border-b border-gray-700 mb-2">
        <button 
          className={`flex-1 py-2 font-fantasy text-sm ${activeTab === 'inventory' ? 'text-dnd-gold border-b-2 border-dnd-gold' : 'text-dnd-muted hover:text-white'}`}
          onClick={() => setActiveTab('inventory')}
        >
          Инвентарь
        </button>
        <button 
          className={`flex-1 py-2 font-fantasy text-sm ${activeTab === 'quests' ? 'text-dnd-gold border-b-2 border-dnd-gold' : 'text-dnd-muted hover:text-white'}`}
          onClick={() => setActiveTab('quests')}
        >
          Задания
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1">
        {activeTab === 'inventory' ? (
          <ul className="space-y-2">
            {safeInventory.length === 0 && <li className="text-dnd-muted text-sm italic">Рюкзак пуст...</li>}
            {safeInventory.map((item, idx) => (
              <li key={idx} className="bg-dnd-panel border border-gray-700 p-2 rounded text-sm flex flex-col gap-2 shadow-sm hover:border-dnd-gold transition-colors group">
                <div className="flex items-center justify-between">
                   <Tooltip text={item.name} description={item.description}>
                      <div className="flex items-center cursor-help flex-1 min-w-0">
                          <span className="w-2 h-2 bg-dnd-gold rounded-full mr-2 flex-shrink-0"></span>
                          <span className="truncate mr-2 text-white">{item.name}</span>
                      </div>
                   </Tooltip>
                </div>
                
                {/* Actions Row */}
                <div className="flex gap-2 justify-end opacity-50 group-hover:opacity-100 transition-opacity">
                   {onEquip && (
                     <button 
                        onClick={() => handleEquipItem(item)}
                        className="text-[10px] uppercase bg-blue-900 hover:bg-blue-700 text-white px-2 py-1 rounded border border-blue-800"
                        title="Надеть / Взять в руки"
                      >
                        Надеть
                      </button>
                   )}
                   {onAction && (
                      <button 
                        onClick={() => handleUseItem(item)}
                        className="text-[10px] uppercase bg-gray-800 hover:bg-gray-600 text-white px-2 py-1 rounded border border-gray-600"
                        title="Использовать (зелье, свиток и т.д.)"
                      >
                        Исп.
                      </button>
                    )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
             {safeQuests.length === 0 && <li className="text-dnd-muted text-sm italic">Нет активных заданий.</li>}
             {safeQuests.map((quest, idx) => (
              <li key={idx} className="bg-dnd-panel border border-gray-700 p-3 rounded text-sm shadow-sm">
                <div className="font-bold text-dnd-text mb-1">Задание {idx + 1}</div>
                <div className="text-dnd-muted">{quest}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default InventoryAndQuests;