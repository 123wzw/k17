export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const NOTE_FREQUENCIES: Record<string, number> = {
  'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81,
  'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00,
  'A#3': 233.08, 'B3': 246.94,
  'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63,
  'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00,
  'A#4': 466.16, 'B4': 493.88,
  'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25,
  'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00,
};

export const SCALES: Record<string, number[]> = {
  'C Major': [0, 2, 4, 5, 7, 9, 11],
  'C Minor': [0, 2, 3, 5, 7, 8, 10],
  'C# Major': [1, 3, 5, 6, 8, 10, 0],
  'D Major': [2, 4, 6, 7, 9, 11, 1],
  'D Minor': [2, 4, 5, 7, 9, 10, 0],
  'D# Major': [3, 5, 7, 8, 10, 0, 2],
  'E Major': [4, 6, 8, 9, 11, 1, 3],
  'E Minor': [4, 6, 7, 9, 11, 0, 2],
  'F Major': [5, 7, 9, 10, 0, 2, 4],
  'F Minor': [5, 7, 8, 10, 0, 1, 3],
  'F# Major': [6, 8, 10, 11, 1, 3, 5],
  'G Major': [7, 9, 11, 0, 2, 4, 6],
  'G Minor': [7, 9, 10, 0, 2, 3, 5],
  'G# Major': [8, 10, 0, 1, 3, 5, 7],
  'A Major': [9, 11, 1, 2, 4, 6, 8],
  'A Minor': [9, 11, 0, 2, 4, 5, 7],
  'A# Major': [10, 0, 2, 3, 5, 7, 9],
  'B Major': [11, 1, 3, 4, 6, 8, 10],
  'B Minor': [11, 1, 2, 4, 6, 7, 9],
};

export interface DetectedNote {
  name: string;
  octave: number;
  frequency: number;
  confidence: number;
  noteIndex: number;
}

export interface KeyAnalysis {
  key: string;
  confidence: number;
  notesInKey: number;
  totalNotes: number;
}

export const frequencyToNote = (frequency: number): DetectedNote | null => {
  if (frequency < 20 || frequency > 2000) return null;
  
  const noteNumber = 12 * Math.log2(frequency / 440) + 69;
  const roundedNote = Math.round(noteNumber);
  const cents = Math.round((noteNumber - roundedNote) * 100);
  
  const noteIndex = ((roundedNote % 12) + 12) % 12;
  const octave = Math.floor(roundedNote / 12) - 1;
  
  const exactFreq = 440 * Math.pow(2, (roundedNote - 69) / 12);
  const confidence = Math.max(0, 100 - Math.abs(cents)) / 100;
  
  return {
    name: NOTE_NAMES[noteIndex],
    octave,
    frequency: exactFreq,
    confidence,
    noteIndex,
  };
};

export const detectDominantFrequency = (frequencyData: Uint8Array, sampleRate: number): number => {
  const maxIndex = frequencyData.reduce((maxIdx, value, idx, arr) => 
    value > arr[maxIdx] ? idx : maxIdx, 0);
  
  const nyquist = sampleRate / 2;
  const frequency = (maxIndex / frequencyData.length) * nyquist;
  
  return frequency;
};

export const detectPitchFromSpectrum = (frequencyData: Uint8Array, sampleRate: number): DetectedNote | null => {
  const maxValue = Math.max(...Array.from(frequencyData));
  if (maxValue < 50) return null;
  
  let fundamentalFreq = 0;
  let maxMagnitude = 0;
  
  for (let harmonic = 1; harmonic <= 5; harmonic++) {
    for (let i = 5; i < frequencyData.length / harmonic; i++) {
      const combinedMagnitude = Array.from({ length: harmonic }, (_, h) => 
        frequencyData[i * (h + 1)] || 0
      ).reduce((a, b) => a + b, 0);
      
      if (combinedMagnitude > maxMagnitude) {
        maxMagnitude = combinedMagnitude;
        fundamentalFreq = (i / frequencyData.length) * (sampleRate / 2);
      }
    }
  }
  
  return frequencyToNote(fundamentalFreq);
};

export const analyzeKey = (noteHistory: DetectedNote[]): KeyAnalysis => {
  if (noteHistory.length === 0) {
    return { key: 'Unknown', confidence: 0, notesInKey: 0, totalNotes: 0 };
  }
  
  const noteCounts = new Array(12).fill(0);
  noteHistory.forEach((note) => {
    noteCounts[note.noteIndex] += note.confidence;
  });
  
  let bestKey = 'Unknown';
  let bestScore = 0;
  let bestNotesInKey = 0;
  
  Object.entries(SCALES).forEach(([keyName, scaleNotes]) => {
    let score = 0;
    let notesInKey = 0;
    
    scaleNotes.forEach((noteIndex) => {
      score += noteCounts[noteIndex];
      if (noteCounts[noteIndex] > 0) notesInKey++;
    });
    
    if (score > bestScore) {
      bestScore = score;
      bestKey = keyName;
      bestNotesInKey = notesInKey;
    }
  });
  
  const totalConfidence = noteHistory.reduce((sum, n) => sum + n.confidence, 0);
  const confidence = totalConfidence > 0 ? bestScore / totalConfidence : 0;
  
  return {
    key: bestKey,
    confidence,
    notesInKey: bestNotesInKey,
    totalNotes: noteHistory.filter(n => n.confidence > 0.5).length,
  };
};

export const getNoteStaffPosition = (noteName: string, octave: number): number => {
  const baseNote = NOTE_NAMES.indexOf(noteName);
  const octaveDiff = octave - 4;
  
  const noteToLine: Record<number, number> = {
    0: 7, 1: 6.5, 2: 6, 3: 5.5, 4: 5, 5: 4.5,
    6: 4, 7: 3.5, 8: 3, 9: 2.5, 10: 2, 11: 1.5,
  };
  
  const basePosition = noteToLine[baseNote] || 0;
  return basePosition - octaveDiff * 7;
};

export const isBlackKey = (noteName: string): boolean => {
  return noteName.includes('#');
};

export const getNoteColor = (noteName: string): string => {
  const colors: Record<string, string> = {
    'C': '#ff6b6b',
    'C#': '#ffa502',
    'D': '#ffd93d',
    'D#': '#6bcb77',
    'E': '#4d96ff',
    'F': '#9b59b6',
    'F#': '#e84393',
    'G': '#00cec9',
    'G#': '#fd79a8',
    'A': '#00b894',
    'A#': '#e17055',
    'B': '#6c5ce7',
  };
  return colors[noteName] || '#ffffff';
};
