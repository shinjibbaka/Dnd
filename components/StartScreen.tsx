import React from 'react';

interface StartScreenProps {
  onStart: () => void; // Legacy prop, kept for compatibility if needed, though App.tsx handles logic
  onContinue?: () => void;
  onNewGame?: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart, onContinue, onNewGame }) => {
  return (
    <div className="h-screen w-full flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] bg-dnd-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-black/50 z-0"></div>
      
      <div className="z-10 text-center p-8 max-w-2xl animate-fade-in">
        <h1 className="text-6xl font-fantasy text-dnd-gold mb-2 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
          Dungeons & Dragons
        </h1>
        <h2 className="text-2xl font-body text-gray-300 mb-8 tracking-widest uppercase">
          AI Dungeon Master
        </h2>
        
        <p className="text-gray-400 mb-12 text-lg font-body leading-relaxed">
          Добро пожаловать в бесконечное приключение. Исследуйте миры, сражайтесь с чудовищами и создавайте свою легенду с помощью искусственного интеллекта.
        </p>

        <div className="flex flex-col gap-4 items-center">
          {onContinue && (
             <button 
              onClick={onContinue}
              className="w-64 px-8 py-3 bg-dnd-gold text-black font-fantasy text-xl uppercase tracking-widest hover:bg-yellow-400 transition-all shadow-lg rounded"
            >
              Продолжить
            </button>
          )}

          <button 
            onClick={onNewGame || onStart}
            className={`w-64 px-8 py-3 bg-transparent border-2 border-dnd-gold text-dnd-gold font-fantasy text-xl uppercase tracking-widest hover:bg-dnd-gold hover:text-black transition-all duration-300 ${!onContinue ? 'shadow-[0_0_15px_rgba(241,196,15,0.3)]' : ''}`}
          >
            {onContinue ? 'Новая игра' : 'Начать кампанию'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StartScreen;