import React, { useEffect, useCallback } from 'react';
import { useSynthStore } from '../store/useSynthStore';
import { audioEngine } from '../audio/AudioEngine';
import type { EnvelopeParams } from '../types';

const whiteKeys = [
  { note: 'C4', key: 'a' },
  { note: 'D4', key: 's' },
  { note: 'E4', key: 'd' },
  { note: 'F4', key: 'f' },
  { note: 'G4', key: 'g' },
  { note: 'A4', key: 'h' },
  { note: 'B4', key: 'j' },
  { note: 'C5', key: 'k' },
];

const blackKeys = [
  { note: 'C#4', key: 'w', left: 28 },
  { note: 'D#4', key: 'e', left: 68 },
  { note: 'F#4', key: 't', left: 148 },
  { note: 'G#4', key: 'y', left: 188 },
  { note: 'A#4', key: 'u', left: 228 },
];

export const VirtualKeyboard: React.FC = () => {
  const { activeNotes, noteOn, noteOff, modules } = useSynthStore();

  const getEnvelopeParams = useCallback((): EnvelopeParams => {
    const envelopeModule = modules.find((m) => m.type === 'envelope');
    if (envelopeModule) {
      return envelopeModule.params as EnvelopeParams;
    }
    return { attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.3 };
  }, [modules]);

  const handleNoteOn = useCallback(
    (note: string) => {
      if (!activeNotes.has(note)) {
        noteOn(note);
        audioEngine.noteOn(note, getEnvelopeParams());
      }
    },
    [activeNotes, noteOn, getEnvelopeParams]
  );

  const handleNoteOff = useCallback(
    (note: string) => {
      noteOff(note);
      audioEngine.noteOff(note, getEnvelopeParams());
    },
    [noteOff, getEnvelopeParams]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      
      const allKeys = [...whiteKeys, ...blackKeys];
      const keyData = allKeys.find((k) => k.key === e.key.toLowerCase());
      if (keyData) {
        handleNoteOn(keyData.note);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const allKeys = [...whiteKeys, ...blackKeys];
      const keyData = allKeys.find((k) => k.key === e.key.toLowerCase());
      if (keyData) {
        handleNoteOff(keyData.note);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleNoteOn, handleNoteOff]);

  return (
    <div className="bg-darker-purple/90 backdrop-blur-sm border-t border-neon-cyan/20 p-4">
      <div className="flex justify-center">
        <div className="relative">
          <div className="flex">
            {whiteKeys.map(({ note, key }) => (
              <div
                key={note}
                className={`piano-key piano-white w-10 h-28 rounded-b-lg cursor-pointer flex items-end justify-center pb-2 ${
                  activeNotes.has(note) ? 'active' : ''
                }`}
                onMouseDown={() => handleNoteOn(note)}
                onMouseUp={() => handleNoteOff(note)}
                onMouseLeave={() => activeNotes.has(note) && handleNoteOff(note)}
              >
                <span className="text-xs text-gray-600 font-jetbrains uppercase">
                  {key}
                </span>
              </div>
            ))}
          </div>
          <div className="absolute top-0 left-0 pointer-events-none">
            {blackKeys.map(({ note, key, left }) => (
              <div
                key={note}
                className={`piano-key piano-black absolute w-6 h-16 rounded-b-lg cursor-pointer flex items-end justify-center pb-1 pointer-events-auto ${
                  activeNotes.has(note) ? 'active' : ''
                }`}
                style={{ left }}
                onMouseDown={() => handleNoteOn(note)}
                onMouseUp={() => handleNoteOff(note)}
                onMouseLeave={() => activeNotes.has(note) && handleNoteOff(note)}
              >
                <span className="text-xs text-gray-400 font-jetbrains uppercase">
                  {key}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-gray-500 mt-3">
        使用键盘 A-K 演奏白键，W/E/T/Y/U 演奏黑键
      </p>
    </div>
  );
};
