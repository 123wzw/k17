import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { AudioModule, Connection, ModuleType, ModuleParams } from '../types';

interface SynthState {
  modules: AudioModule[];
  connections: Connection[];
  selectedModule: string | null;
  draggingConnection: {
    fromModule: string;
    fromPort: string;
    startX: number;
    startY: number;
  } | null;
  activeNotes: Set<string>;
  
  addModule: (type: ModuleType, x: number, y: number) => void;
  removeModule: (id: string) => void;
  updateModulePosition: (id: string, x: number, y: number) => void;
  updateModuleParams: (id: string, params: Partial<ModuleParams>) => void;
  
  addConnection: (fromModule: string, fromPort: string, toModule: string, toPort: string) => void;
  removeConnection: (id: string) => void;
  
  startDraggingConnection: (fromModule: string, fromPort: string, x: number, y: number) => void;
  endDraggingConnection: () => void;
  
  selectModule: (id: string | null) => void;
  
  noteOn: (note: string) => void;
  noteOff: (note: string) => void;
  
  clearAll: () => void;
  loadPreset: (modules: AudioModule[], connections: Connection[]) => void;
}

const getDefaultParams = (type: ModuleType): ModuleParams => {
  switch (type) {
    case 'oscillator':
      return { type: 'sawtooth' as OscillatorType, frequency: 440, detune: 0 };
    case 'filter':
      return { type: 'lowpass' as BiquadFilterType, frequency: 1000, Q: 1, gain: 0 };
    case 'envelope':
      return { attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.3 };
    case 'gain':
      return { gain: 0.5 };
    case 'output':
      return { volume: 0.5 };
    default:
      return { gain: 0.5 };
  }
};

export const useSynthStore = create<SynthState>((set) => ({
  modules: [],
  connections: [],
  selectedModule: null,
  draggingConnection: null,
  activeNotes: new Set(),

  addModule: (type, x, y) => {
    const newModule: AudioModule = {
      id: uuidv4(),
      type,
      x,
      y,
      params: getDefaultParams(type),
    };
    set((state) => ({ modules: [...state.modules, newModule] }));
  },

  removeModule: (id) => {
    set((state) => ({
      modules: state.modules.filter((m) => m.id !== id),
      connections: state.connections.filter(
        (c) => c.fromModule !== id && c.toModule !== id
      ),
    }));
  },

  updateModulePosition: (id, x, y) => {
    set((state) => ({
      modules: state.modules.map((m) =>
        m.id === id ? { ...m, x, y } : m
      ),
    }));
  },

  updateModuleParams: (id, params) => {
    set((state) => ({
      modules: state.modules.map((m) =>
        m.id === id ? { ...m, params: { ...m.params, ...params } as ModuleParams } : m
      ),
    }));
  },

  addConnection: (fromModule, fromPort, toModule, toPort) => {
    const exists = (conn: Connection) =>
      conn.fromModule === fromModule &&
      conn.fromPort === fromPort &&
      conn.toModule === toModule &&
      conn.toPort === toPort;

    set((state) => {
      if (state.connections.some(exists)) return state;
      const newConnection: Connection = {
        id: uuidv4(),
        fromModule,
        fromPort,
        toModule,
        toPort,
      };
      return { connections: [...state.connections, newConnection] };
    });
  },

  removeConnection: (id) => {
    set((state) => ({
      connections: state.connections.filter((c) => c.id !== id),
    }));
  },

  startDraggingConnection: (fromModule, fromPort, x, y) => {
    set({
      draggingConnection: { fromModule, fromPort, startX: x, startY: y },
    });
  },

  endDraggingConnection: () => {
    set({ draggingConnection: null });
  },

  selectModule: (id) => {
    set({ selectedModule: id });
  },

  noteOn: (note) => {
    set((state) => {
      const newNotes = new Set(state.activeNotes);
      newNotes.add(note);
      return { activeNotes: newNotes };
    });
  },

  noteOff: (note) => {
    set((state) => {
      const newNotes = new Set(state.activeNotes);
      newNotes.delete(note);
      return { activeNotes: newNotes };
    });
  },

  clearAll: () => {
    set({ modules: [], connections: [] });
  },

  loadPreset: (modules, connections) => {
    set({ modules, connections });
  },
}));
