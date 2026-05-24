import React, { useEffect, useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { ModuleLibrary } from './components/ModuleLibrary';
import { SynthCanvas } from './components/SynthCanvas';
import { AudioVisualizer } from './components/AudioVisualizer';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { PresetPanel } from './components/PresetPanel';
import { MusicTheoryPanel } from './components/MusicTheoryPanel';
import { audioEngine } from './audio/AudioEngine';

const App: React.FC = () => {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initAudio = async () => {
      await audioEngine.init();
      setIsInitialized(true);
    };

    const handleFirstInteraction = () => {
      initAudio();
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('keydown', handleFirstInteraction);
    };

    document.addEventListener('click', handleFirstInteraction);
    document.addEventListener('keydown', handleFirstInteraction);

    return () => {
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('keydown', handleFirstInteraction);
    };
  }, []);

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen w-screen flex flex-col bg-darker-purple overflow-hidden">
        <header className="h-12 bg-dark-purple/80 backdrop-blur-sm border-b border-neon-cyan/20 flex items-center px-4">
          <h1 className="font-orbitron text-xl font-bold bg-gradient-to-r from-neon-cyan to-neon-magenta bg-clip-text text-transparent neon-text">
            MODULAR SYNTH
          </h1>
          <div className="flex-1" />
          <div className="text-xs text-gray-400">
            {!isInitialized && (
              <span className="text-neon-cyan animate-pulse">点击任意处启动音频引擎</span>
            )}
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <ModuleLibrary />
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <SynthCanvas />
            <MusicTheoryPanel />
            <AudioVisualizer />
            <VirtualKeyboard />
          </div>
          <PresetPanel />
        </div>
      </div>
    </DndProvider>
  );
};

export default App;
