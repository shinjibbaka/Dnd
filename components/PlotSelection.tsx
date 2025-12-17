import React, { useState } from 'react';
import { PRESET_PLOTS } from '../constants';

interface PlotSelectionProps {
  onSelectPlot: (plot: string) => void;
}

const PlotSelection: React.FC<PlotSelectionProps> = ({ onSelectPlot }) => {
  const [customPlot, setCustomPlot] = useState('');

  return (
    <div className="h-screen w-full bg-dnd-dark text-dnd-text p-4 md:p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-4xl font-fantasy text-dnd-gold text-center mb-8 border-b border-gray-700 pb-4">
          Выберите своё приключение
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {PRESET_PLOTS.map((plot, idx) => (
            <div 
              key={idx}
              onClick={() => onSelectPlot(plot.description)}
              className="bg-dnd-panel border border-gray-600 p-6 rounded-lg cursor-pointer hover:border-dnd-gold hover:shadow-[0_0_15px_rgba(241,196,15,0.2)] transition-all group flex flex-col h-full"
            >
              <h3 className="text-xl font-bold text-gray-200 group-hover:text-dnd-gold mb-3 font-fantasy">
                {plot.title}
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed flex-grow">
                {plot.description}
              </p>
              <div className="mt-4 text-dnd-gold text-xs uppercase tracking-wider font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                Выбрать сюжет &rarr;
              </div>
            </div>
          ))}
        </div>

        <div className="bg-dnd-panel border border-gray-600 p-6 rounded-lg max-w-2xl mx-auto">
          <h3 className="text-xl font-bold text-dnd-gold mb-4 font-fantasy text-center">
            Или напишите свой сюжет
          </h3>
          <textarea
            className="w-full bg-[#151515] border border-gray-700 rounded p-4 text-gray-200 focus:border-dnd-gold focus:outline-none min-h-[120px]"
            placeholder="Опишите мир, завязку сюжета или стартовую ситуацию..."
            value={customPlot}
            onChange={(e) => setCustomPlot(e.target.value)}
          />
          <button
            onClick={() => {
              if (customPlot.trim()) onSelectPlot(customPlot);
            }}
            disabled={!customPlot.trim()}
            className="w-full mt-4 bg-gray-800 border border-gray-600 text-gray-300 py-3 rounded uppercase font-bold tracking-wider hover:bg-dnd-gold hover:text-black hover:border-dnd-gold disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Начать свое приключение
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlotSelection;