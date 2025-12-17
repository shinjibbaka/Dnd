import React, { useState } from 'react';
import { CharacterState, Equipment, InventoryItem, ItemRarity } from '../types';
import { getItemStats, RARITY_COLORS, RARITY_LABELS, inferRarity } from '../constants';

interface EquipmentWindowProps {
  character: CharacterState;
  onUnequip: (slot: keyof Equipment) => void;
  onEquip: (item: InventoryItem) => void;
  onClose: () => void;
}

interface RichTooltipProps {
  item?: InventoryItem | null;
  name?: string;
  children?: React.ReactNode;
}

// Internal Tooltip Component for specific Equipment needs
const RichTooltip: React.FC<RichTooltipProps> = ({ item, name, children }) => {
    const [isHovered, setIsHovered] = useState(false);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    
    // Fallback: if item object is missing but name exists (shouldn't happen with new logic, but safe)
    const displayName = item?.name || name;
    
    if (!displayName) return <>{children}</>;

    const stats = getItemStats(displayName);
    const description = item?.description || "Описание недоступно.";
    const rarity: ItemRarity = item?.rarity || inferRarity(displayName);
    const color = RARITY_COLORS[rarity];

    const handleMouseMove = (e: React.MouseEvent) => {
        setMousePos({ x: e.clientX, y: e.clientY });
    };

    return (
        <div 
            className="relative"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onMouseMove={handleMouseMove}
        >
            {children}
            {isHovered && (
                <div 
                    className="fixed z-[70] w-72 bg-[#1a1a1a] border-2 rounded shadow-[0_0_20px_rgba(0,0,0,0.8)] p-4 pointer-events-none animate-fade-in"
                    style={{ 
                        left: `${mousePos.x + 15}px`, 
                        top: `${mousePos.y + 15}px`,
                        borderColor: color 
                    }}
                >
                    <div className="font-fantasy text-lg mb-1" style={{ color }}>{displayName}</div>
                    <div className="text-xs italic text-gray-400 mb-2 border-b border-gray-700 pb-2 flex justify-between">
                        <span>{RARITY_LABELS[rarity]}</span>
                        <span>{stats.type !== 'none' ? stats.type : 'Предмет'}</span>
                    </div>
                    
                    {/* Stats Section */}
                    <div className="mb-3 space-y-1">
                        {stats.ac > 0 && (
                             <div className="flex justify-between text-sm text-gray-200">
                                <span>Класс Доспеха:</span>
                                <span className="font-bold text-dnd-gold">{stats.ac} {stats.bonus > 0 && `(+${stats.bonus})`}</span>
                             </div>
                        )}
                        {stats.type === 'weapon' && stats.damage !== "0" && (
                            <div className="flex justify-between text-sm text-gray-200">
                                <span>Урон:</span>
                                <span className="font-bold text-red-400">{stats.damage} {stats.bonus > 0 && `+${stats.bonus}`}</span>
                            </div>
                        )}
                         {stats.property && (
                             <div className="text-xs text-dnd-muted mt-1">
                                {stats.property}
                             </div>
                        )}
                    </div>

                    <p className="text-sm text-gray-300 leading-relaxed font-body">
                        {description}
                    </p>
                </div>
            )}
        </div>
    );
};

const EquipmentWindow: React.FC<EquipmentWindowProps> = ({ character, onUnequip, onEquip, onClose }) => {
  const { equipment, stats, inventory } = character;

  // Derived Stats Calculation
  const armorStats = getItemStats(equipment.body);
  const shieldStats = getItemStats(equipment.offHand);
  const dexMod = Math.floor((stats.dex - 10) / 2);
  
  let calculatedAC = 10 + dexMod; // Base Unarmored
  if (armorStats.type === 'heavy') calculatedAC = armorStats.ac;
  else if (armorStats.type === 'medium') calculatedAC = armorStats.ac + Math.min(2, dexMod);
  else if (armorStats.type === 'light') calculatedAC = armorStats.ac + dexMod;
  if (armorStats.type === 'clothing') calculatedAC = 10 + dexMod + (armorStats.bonus || 0);

  if (shieldStats.type === 'shield') calculatedAC += shieldStats.ac;

  // Weapon Stats
  const mainWeapon = getItemStats(equipment.mainHand);
  const strMod = Math.floor((stats.str - 10) / 2);
  const damageMod = strMod + (mainWeapon.bonus || 0); 
  const damageDisplay = (mainWeapon.type === 'weapon' && mainWeapon.damage !== "0") 
    ? `${mainWeapon.damage} ${damageMod >= 0 ? `+ ${damageMod}` : damageMod}` 
    : "1 + СИЛ (Кулак)";

  const Slot = ({ slotName, label, item }: { slotName: keyof Equipment, label: string, item?: InventoryItem }) => {
    // Determine border color based on rarity inference
    const itemName = item?.name;
    const rarity = itemName ? (item.rarity || inferRarity(itemName)) : 'common';
    const borderColor = itemName ? RARITY_COLORS[rarity] : '#374151'; // Gray-700 if empty

    return (
        <div className="relative group">
            <RichTooltip item={item}>
                <div 
                    onClick={() => itemName && onUnequip(slotName)}
                    className="w-16 h-16 md:w-20 md:h-20 border-2 rounded flex items-center justify-center cursor-pointer transition-all bg-black/40 hover:bg-black/60"
                    style={{ borderColor }}
                >
                    {itemName ? (
                        <div className="text-[10px] md:text-xs text-center font-bold text-white overflow-hidden p-1 leading-tight break-words w-full">
                            {itemName}
                        </div>
                    ) : (
                        <div className="text-[9px] md:text-[10px] text-gray-600 uppercase tracking-widest font-bold select-none">{label}</div>
                    )}
                    
                    {/* Unequip Overlay */}
                    {itemName && (
                        <div className="absolute -top-2 -right-2 bg-red-900 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity border border-red-700 shadow-sm z-10">
                            &times;
                        </div>
                    )}
                </div>
            </RichTooltip>
        </div>
    );
  };

  const InventoryItemRow = ({ item }: { item: InventoryItem }) => {
      const rarity = item.rarity || inferRarity(item.name);
      const color = RARITY_COLORS[rarity];
      
      return (
          <div 
            onClick={() => onEquip(item)}
            className="group flex items-center gap-3 p-2 rounded hover:bg-[#2a2a2a] cursor-pointer border border-transparent hover:border-gray-600 transition-all mb-1"
          >
              {/* Icon Placeholder */}
              <div className="w-10 h-10 rounded border bg-black/50 flex items-center justify-center shrink-0" style={{ borderColor: color }}>
                  <span style={{ color }} className="font-bold text-lg">
                      {item.name.charAt(0).toUpperCase()}
                  </span>
              </div>
              
              <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate" style={{ color }}>{item.name}</div>
                  <div className="text-xs text-gray-500 truncate">{RARITY_LABELS[rarity]}</div>
              </div>

              <div className="opacity-0 group-hover:opacity-100 text-xs uppercase font-bold text-dnd-gold">
                  Надеть
              </div>
          </div>
      );
  };

  // Safe Inventory Filter (exclude non-objects strings just in case, though sanitized elsewhere)
  const safeInventory = inventory.filter(i => typeof i === 'object' && i !== null && typeof i.name === 'string');

  return (
    <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#1b1b1b] border-2 border-gray-600 w-full max-w-6xl h-[90vh] rounded-lg shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-700 bg-[#242424] shrink-0">
          <h2 className="text-2xl font-fantasy text-dnd-gold tracking-widest">МЕНЕДЖЕР СНАРЯЖЕНИЯ</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
        </div>

        <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
            
            {/* LEFT PANEL: PAPER DOLL (65%) */}
            <div className="flex-1 overflow-y-auto p-6 bg-[url('https://www.transparenttextures.com/patterns/dark-leather.png')]">
                
                <div className="flex flex-col items-center justify-center gap-8 h-full min-h-[600px]">
                     {/* Top Row */}
                     <div className="flex justify-center gap-12 w-full">
                         <div className="flex flex-col gap-4">
                             <Slot slotName="head" label="Шлем" item={equipment.head} />
                             <Slot slotName="cloak" label="Плащ" item={equipment.cloak} />
                             <Slot slotName="amulet" label="Амулет" item={equipment.amulet} />
                         </div>
                         <div className="flex flex-col gap-4">
                             <Slot slotName="gloves" label="Руки" item={equipment.gloves} />
                             <Slot slotName="body" label="Тело" item={equipment.body} />
                             <Slot slotName="boots" label="Ноги" item={equipment.boots} />
                         </div>
                     </div>

                     {/* Avatar & Stats Centerpiece */}
                     <div className="relative w-full max-w-md flex flex-col items-center">
                         <div className="bg-black/30 p-4 rounded-lg border border-gray-700 w-full flex justify-around mb-6">
                            <div className="text-center">
                                <div className="text-xs text-gray-500 uppercase font-bold">Защита</div>
                                <div className="text-3xl font-fantasy text-blue-400">🛡️ {calculatedAC}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-xs text-gray-500 uppercase font-bold">Атака</div>
                                <div className="text-3xl font-fantasy text-red-400">⚔️ {damageDisplay}</div>
                            </div>
                         </div>
                     </div>

                     {/* Bottom Row: Weapons & Accessories */}
                     <div className="flex justify-center gap-8 w-full border-t border-gray-700/50 pt-8">
                        <div className="flex flex-col items-center gap-2">
                             <Slot slotName="mainHand" label="Основное" item={equipment.mainHand} />
                             <span className="text-[10px] uppercase text-gray-500">Правая рука</span>
                        </div>
                         <div className="flex flex-col items-center gap-2">
                             <Slot slotName="offHand" label="Второе" item={equipment.offHand} />
                             <span className="text-[10px] uppercase text-gray-500">Левая рука</span>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                             <Slot slotName="ranged" label="Дальний" item={equipment.ranged} />
                             <span className="text-[10px] uppercase text-gray-500">Лук/Арбалет</span>
                        </div>
                        
                        <div className="w-px bg-gray-700 mx-2"></div>

                        <div className="flex flex-col gap-2">
                            <Slot slotName="ring1" label="Кольцо" item={equipment.ring1} />
                            <Slot slotName="ring2" label="Кольцо" item={equipment.ring2} />
                        </div>
                         <div className="flex flex-col gap-2">
                            <Slot slotName="instrument" label="Инстр." item={equipment.instrument} />
                        </div>
                     </div>
                </div>

            </div>

            {/* RIGHT PANEL: INVENTORY (35%) */}
            <div className="w-full md:w-[350px] bg-[#151515] border-l border-gray-700 flex flex-col">
                <div className="p-4 bg-[#1a1a1a] border-b border-gray-700">
                    <h3 className="font-fantasy text-dnd-gold text-lg">Рюкзак</h3>
                    <div className="text-xs text-gray-500 mt-1">Вес: Не учитывается (пока)</div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-2">
                    {safeInventory.length === 0 ? (
                        <div className="text-center text-gray-500 mt-10 italic">
                            Рюкзак пуст. Найдите сокровища!
                        </div>
                    ) : (
                        safeInventory.map((item, idx) => (
                             <RichTooltip key={idx} name={item.name} item={item}>
                                <InventoryItemRow item={item} />
                             </RichTooltip>
                        ))
                    )}
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};

export default EquipmentWindow;