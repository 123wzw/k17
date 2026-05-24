export type ModuleType = 'oscillator' | 'filter' | 'envelope' | 'gain' | 'output';

export type PortType = 'input' | 'output';

export interface Port {
  id: string;
  type: PortType;
  name: string;
}

export interface OscillatorParams {
  type: OscillatorType;
  frequency: number;
  detune: number;
}

export interface FilterParams {
  type: BiquadFilterType;
  frequency: number;
  Q: number;
  gain: number;
}

export interface EnvelopeParams {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface GainParams {
  gain: number;
}

export interface OutputParams {
  volume: number;
}

export type ModuleParams = OscillatorParams | FilterParams | EnvelopeParams | GainParams | OutputParams;

export interface AudioModule {
  id: string;
  type: ModuleType;
  x: number;
  y: number;
  params: ModuleParams;
}

export interface Connection {
  id: string;
  fromModule: string;
  fromPort: string;
  toModule: string;
  toPort: string;
}

export interface Preset {
  id: string;
  name: string;
  createdAt: number;
  modules: AudioModule[];
  connections: Connection[];
}

export interface DragItem {
  type: ModuleType;
}

export interface ModulePorts {
  inputs: Port[];
  outputs: Port[];
}
