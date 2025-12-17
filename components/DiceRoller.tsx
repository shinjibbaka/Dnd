import React, { useEffect, useState, useRef } from 'react';

interface ActiveRollRequest {
  statName: string;
  modifier: number;
}

interface DiceRollerProps {
  activeRollRequest: ActiveRollRequest | null;
  onRollComplete: (total: number, naturalRoll: number) => void;
}

// SVG D20 Component to ensure perfect geometry and "fake" 3D look
const D20Icon = ({ number, isCrit, isFail }: { number: number, isCrit: boolean, isFail: boolean }) => {
    // Colors
    const baseColor = "#7f1d1d"; // Dark Red
    const sideColorDark = "#450a0a"; // Darker Red for shadow
    const sideColorLight = "#991b1b"; // Lighter Red for highlight
    const strokeColor = "#fbbf24"; // Gold
    
    // Text Color
    let textColor = "#fbbf24"; // Gold
    if (isCrit) textColor = "#4ade80"; // Green
    if (isFail) textColor = "#ef4444"; // Red

    return (
        <svg viewBox="0 0 100 100" className="w-24 h-24 drop-shadow-2xl filter">
            <defs>
                <linearGradient id="mainFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#991b1b" />
                    <stop offset="100%" stopColor="#7f1d1d" />
                </linearGradient>
            </defs>

            {/* Background / Depth faces */}
            <path d="M50 5 L93 27 L50 50 Z" fill={sideColorLight} stroke={strokeColor} strokeWidth="1" strokeLinejoin="round"/>
            <path d="M93 27 L93 73 L50 50 Z" fill={sideColorDark} stroke={strokeColor} strokeWidth="1" strokeLinejoin="round"/>
            <path d="M93 73 L50 95 L50 50 Z" fill={sideColorDark} stroke={strokeColor} strokeWidth="1" strokeLinejoin="round"/>
            <path d="M50 95 L7 73 L50 50 Z" fill={sideColorDark} stroke={strokeColor} strokeWidth="1" strokeLinejoin="round"/>
            <path d="M7 73 L7 27 L50 50 Z" fill={sideColorDark} stroke={strokeColor} strokeWidth="1" strokeLinejoin="round"/>
            <path d="M7 27 L50 5 L50 50 Z" fill={sideColorLight} stroke={strokeColor} strokeWidth="1" strokeLinejoin="round"/>

            {/* THE MAIN FACE (Center Triangle) */}
            <path d="M7 27 L93 27 L50 95 Z" fill="url(#mainFaceGrad)" stroke={strokeColor} strokeWidth="2" strokeLinejoin="round" />

            <text 
                x="50" 
                y="55" 
                textAnchor="middle" 
                dominantBaseline="middle" 
                fontFamily="'Cinzel', serif" 
                fontSize="32" 
                fontWeight="900" 
                fill={textColor}
                style={{ textShadow: "0px 2px 2px rgba(0,0,0,0.5)" }}
            >
                {number}
            </text>
        </svg>
    );
};

const DiceRoller: React.FC<DiceRollerProps> = ({ activeRollRequest, onRollComplete }) => {
  const [isRolling, setIsRolling] = useState(false);
  const [resultDisplay, setResultDisplay] = useState<{total: number, natural: number} | null>(null);
  const [labelDisplay, setLabelDisplay] = useState<string>("");

  // Visual State
  const [die1, setDie1] = useState(20);
  const [die2, setDie2] = useState(1);

  const rollIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeRollRequest) {
      performRoll(activeRollRequest.modifier, activeRollRequest.statName, true);
    }
  }, [activeRollRequest]);

  const performRoll = (modifier: number = 0, label: string = "", isOfficial: boolean = false) => {
    if (isRolling) return;
    
    setIsRolling(true);
    setResultDisplay(null); 
    setLabelDisplay(isOfficial ? label : "Roll");
    
    // Digital Shuffle Animation
    let steps = 0;
    const maxSteps = 20; // 1 second of rolling
    
    rollIntervalRef.current = window.setInterval(() => {
        setDie1(Math.floor(Math.random() * 20) + 1);
        setDie2(Math.floor(Math.random() * 20) + 1);
        
        steps++;
        if (steps >= maxSteps) {
            if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
        }
    }, 50);

    // Final Landing
    setTimeout(() => {
        if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
        
        const d20 = Math.floor(Math.random() * 20) + 1;
        const total = d20 + modifier;
        
        // --- KEY FIX: Set visual dice numbers BEFORE showing the overlay ---
        setDie1(d20);
        // Secondary die is decorative, but let's give it a random value
        setDie2(Math.floor(Math.random() * 20) + 1); 

        // Stop the shaking animation
        setIsRolling(false);
        
        if (isOfficial) {
            // Delay the "Result" overlay so the user sees the die land on the number first
            setTimeout(() => {
                setResultDisplay({ total, natural: d20 });
                
                // Clear the result after a delay
                setTimeout(() => {
                    onRollComplete(total, d20);
                    setResultDisplay(null); 
                    setLabelDisplay("");
                }, 1500);
            }, 600); // 600ms delay to admire the rolled number
        }

    }, 1000); // Roll duration matches maxSteps * interval approx
  };

  const handleManualClick = () => {
    if (!isRolling) {
      performRoll(0, "Test", false);
    }
  };

  return (
    <div className="w-full flex justify-center py-4 bg-[#1e1e1e]">
       {/* THE PIT - WIDER CONTAINER (w-80) */}
       <div 
         onClick={handleManualClick}
         className={`dice-pit-wrapper w-80 h-40 cursor-pointer group transition-all duration-300 relative flex items-center justify-center ${activeRollRequest ? 'ring-2 ring-dnd-gold shadow-[0_0_20px_rgba(241,196,15,0.4)]' : ''}`}
       >
          {/* Wood Texture Background */}
          <div className="wood-grain"></div>

          {/* Labels & Results Overlay */}
          <div className="absolute top-1 left-0 right-0 text-center z-20 pointer-events-none">
             {labelDisplay && (
                 <span className="text-[10px] uppercase font-bold text-dnd-gold bg-black/80 px-3 py-1 rounded border border-dnd-gold tracking-wider shadow-lg">
                     {labelDisplay}
                 </span>
             )}
          </div>

          {/* Result Overlay */}
          {resultDisplay && (
             <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/70 backdrop-blur-[2px] animate-fade-in pointer-events-none">
                 <div className="text-[12px] text-dnd-gold uppercase mb-1 font-bold tracking-widest shadow-black drop-shadow-md">Итог</div>
                 <div className={`text-6xl font-fantasy font-bold drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] ${resultDisplay.natural === 20 ? 'text-green-400' : resultDisplay.natural === 1 ? 'text-red-500' : 'text-white'}`}>
                     {resultDisplay.total}
                 </div>
                 {resultDisplay.natural === 20 && <div className="text-sm text-green-400 uppercase font-bold animate-pulse mt-2 border-t border-green-400 pt-1">КРИТИЧЕСКИЙ УСПЕХ!</div>}
                 {resultDisplay.natural === 1 && <div className="text-sm text-red-500 uppercase font-bold animate-pulse mt-2 border-t border-red-500 pt-1">КРИТИЧЕСКИЙ ПРОВАЛ!</div>}
             </div>
          )}
          
          {/* 2D SVG Dice with Tumble Animation */}
          <div className={`flex gap-8 z-10 transform translate-y-1`}>
             
             {/* Die 1 (Main Result) */}
             <div className="relative">
                 <div className={`transform transition-transform ${isRolling ? 'animate-tumble blur-[1px]' : 'hover:scale-105 duration-300'}`}>
                    <D20Icon number={die1} isCrit={die1 === 20} isFail={die1 === 1} />
                 </div>
                 {/* Shadow */}
                 <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-16 h-2 bg-black/50 rounded-full blur-md"></div>
             </div>
             
             {/* Die 2 (Decorative / Second Die) */}
             <div className="relative">
                <div 
                    className={`transform transition-transform ${isRolling ? 'animate-tumble blur-[1px]' : 'hover:scale-105 duration-300 rotate-12 opacity-80 scale-90'}`}
                    style={{ animationDelay: '0.1s' }}
                >
                    <D20Icon number={die2} isCrit={false} isFail={false} />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-16 h-2 bg-black/50 rounded-full blur-md"></div>
             </div>

          </div>
          
          <div className="absolute bottom-2 text-center w-full opacity-30 text-[9px] uppercase tracking-[0.2em] text-dnd-gold pointer-events-none font-bold">
              Нажми для броска
          </div>
       </div>
    </div>
  );
};

export default DiceRoller;