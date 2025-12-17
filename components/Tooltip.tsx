import React, { useState } from 'react';
import { DESCRIPTIONS_DB } from '../constants';

interface TooltipProps {
  text: string;
  description?: string; // New optional prop
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ text, description, children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouseEnter = (e: React.MouseEvent) => {
    setIsVisible(true);
    updatePosition(e);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    updatePosition(e);
  };

  const updatePosition = (e: React.MouseEvent) => {
    // Keep tooltip within viewport logic could be added here, 
    // but for now simple offset is fine
    setPosition({ x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
  };

  // Use provided description OR lookup in DB OR fallback to text
  const finalDescription = description || DESCRIPTIONS_DB[text] || text;

  return (
    <div 
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {isVisible && (
        <div 
          className="fixed z-50 w-64 p-3 text-sm bg-black border border-dnd-gold text-gray-200 rounded shadow-2xl pointer-events-none"
          style={{ 
            left: `${position.x + 15}px`, 
            top: `${position.y + 15}px` 
          }}
        >
          <div className="font-bold text-dnd-gold mb-1 border-b border-gray-700 pb-1">{text}</div>
          <div className="italic leading-relaxed text-gray-400">
            {finalDescription}
          </div>
        </div>
      )}
    </div>
  );
};

export default Tooltip;