import React, { useState, useEffect, useRef } from 'react';
import { useSynthStore } from '../store/useSynthStore';
import { audioEngine } from '../audio/AudioEngine';
import { detectPitchFromSpectrum, analyzeKey, getNoteColor } from '../utils/musicTheory';
import type { DetectedNote, KeyAnalysis } from '../utils/musicTheory';
import { StaffNotation } from './StaffNotation';
import { PianoRoll } from './PianoRoll';

export const MusicTheoryPanel: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [currentNote, setCurrentNote] = useState<DetectedNote | null>(null);
  const [noteHistory, setNoteHistory] = useState<DetectedNote[]>([]);
  const [keyAnalysis, setKeyAnalysis] = useState<KeyAnalysis | null>(null);
  const animationRef = useRef<number>();
  const noteHistoryRef = useRef<DetectedNote[]>([]);
  
  const { activeNotes } = useSynthStore();

  useEffect(() => {
    const analyzeAudio = () => {
      const analyser = audioEngine.getAnalyser();
      const context = audioEngine.getContext();
      
      if (analyser && context) {
        const frequencyData = audioEngine.getFrequencyData();
        const detectedNote = detectPitchFromSpectrum(frequencyData, context.sampleRate);
        
        if (detectedNote && detectedNote.confidence > 0.7) {
          setCurrentNote(detectedNote);
          
          noteHistoryRef.current = [...noteHistoryRef.current, detectedNote].slice(-50);
          setNoteHistory([...noteHistoryRef.current]);
          
          const analysis = analyzeKey(noteHistoryRef.current.filter(n => n.confidence > 0.8));
          setKeyAnalysis(analysis);
        }
      }
      
      animationRef.current = requestAnimationFrame(analyzeAudio);
    };

    animationRef.current = requestAnimationFrame(analyzeAudio);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const clearHistory = () => {
    noteHistoryRef.current = [];
    setNoteHistory([]);
    setKeyAnalysis(null);
  };

  return (
    <div className="absolute top-16 right-72 z-10 w-80">
      <div className="bg-darker-purple/95 backdrop-blur-md rounded-lg border border-neon-cyan/30 shadow-neon overflow-hidden">
        <div 
          className="flex items-center justify-between p-3 cursor-pointer hover:bg-neon-cyan/10 transition-colors"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-2">
            <span className="text-neon-cyan">🎵</span>
            <h3 className="font-orbitron text-sm font-bold text-neon-cyan">乐理辅助</h3>
          </div>
          <span className="text-gray-400 text-xs">
            {isExpanded ? '▼' : '▲'}
          </span>
        </div>

        {isExpanded && (
          <div className="p-3 space-y-4 border-t border-neon-cyan/20">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/30 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">当前音高</div>
                {currentNote ? (
                  <div>
                    <div 
                      className="text-2xl font-bold font-orbitron"
                      style={{ color: getNoteColor(currentNote.name), textShadow: `0 0 10px ${getNoteColor(currentNote.name)}` }}
                    >
                      {currentNote.name}{currentNote.octave}
                    </div>
                    <div className="text-xs text-gray-500">
                      {currentNote.frequency.toFixed(1)} Hz
                    </div>
                    <div className="text-xs text-gray-500">
                      置信度: {(currentNote.confidence * 100).toFixed(0)}%
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-500 text-sm">--</div>
                )}
              </div>

              <div className="bg-black/30 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">检测调式</div>
                {keyAnalysis && keyAnalysis.key !== 'Unknown' ? (
                  <div>
                    <div className="text-lg font-bold font-orbitron text-neon-magenta neon-text">
                      {keyAnalysis.key}
                    </div>
                    <div className="text-xs text-gray-500">
                      匹配度: {(keyAnalysis.confidence * 100).toFixed(0)}%
                    </div>
                    <div className="text-xs text-gray-500">
                      {keyAnalysis.notesInKey}/{keyAnalysis.totalNotes} 音符
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-500 text-sm">分析中...</div>
                )}
              </div>
            </div>

            <StaffNotation 
              currentNote={currentNote}
              noteHistory={noteHistory.slice(-8)}
              width={296}
              height={130}
            />

            <PianoRoll
              currentNote={currentNote}
              noteHistory={noteHistory.slice(-20)}
              activeNotes={activeNotes}
              width={296}
              height={180}
            />

            <button
              onClick={clearHistory}
              className="w-full py-2 text-xs text-gray-400 hover:text-neon-cyan hover:bg-neon-cyan/10 rounded transition-colors"
            >
              清除历史记录
            </button>

            <div className="text-xs text-gray-500 space-y-1 border-t border-neon-cyan/20 pt-2">
              <p>💡 演奏时自动识别音高和调式</p>
              <p>📊 五线谱和钢琴卷帘实时显示</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
