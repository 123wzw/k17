import type { AudioModule, Connection, EnvelopeParams, OscillatorParams, FilterParams, GainParams, OutputParams } from '../types';

type AudioNodeType = OscillatorNode | BiquadFilterNode | GainNode | AnalyserNode | ConstantSourceNode;

interface ModuleAudioNodes {
  nodes: Map<string, AudioNodeType>;
  input?: AudioNode;
  output?: AudioNode;
}

interface ActiveNote {
  id: string;
  oscillator: OscillatorNode;
  envelopeGain: GainNode;
  envelopeParams: EnvelopeParams;
  startTime: number;
  releaseStartTime?: number;
  isReleasing: boolean;
}

export class AudioEngine {
  private context: AudioContext | null = null;
  private moduleNodes: Map<string, ModuleAudioNodes> = new Map();
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private activeNotes: Map<string, ActiveNote> = new Map();
  private baseFrequency: number = 440;
  private audioWorkletNode: AudioWorkletNode | null = null;
  private useWorklet: boolean = true;

  async init() {
    if (this.context) return;
    
    this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = 0.5;
    
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;
    
    try {
      await this.context.audioWorklet.addModule('/audio-processor.js');
      this.audioWorkletNode = new AudioWorkletNode(this.context, 'synth-processor');
      this.audioWorkletNode.connect(this.masterGain);
      this.useWorklet = true;
    } catch (e) {
      console.warn('AudioWorklet not available, falling back to legacy mode');
      this.useWorklet = false;
    }
    
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.context.destination);
  }

  getContext(): AudioContext | null {
    return this.context;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  resume() {
    if (this.context?.state === 'suspended') {
      this.context.resume();
    }
  }

  createModuleNodes(module: AudioModule) {
    if (!this.context) return;
    
    const nodes: Map<string, AudioNodeType> = new Map();
    let input: AudioNode | undefined;
    let output: AudioNode | undefined;

    switch (module.type) {
      case 'oscillator': {
        const params = module.params as OscillatorParams;
        const osc = this.context.createOscillator();
        osc.type = params.type;
        osc.frequency.value = params.frequency;
        osc.detune.value = params.detune;
        nodes.set('osc', osc);
        output = osc;
        osc.start();
        break;
      }
      case 'filter': {
        const params = module.params as FilterParams;
        const filter = this.context.createBiquadFilter();
        filter.type = params.type;
        filter.frequency.value = params.frequency;
        filter.Q.value = params.Q;
        filter.gain.value = params.gain;
        nodes.set('filter', filter);
        input = filter;
        output = filter;
        break;
      }
      case 'envelope': {
        const gain = this.context.createGain();
        gain.gain.value = 1;
        nodes.set('gain', gain);
        input = gain;
        output = gain;
        break;
      }
      case 'gain': {
        const params = module.params as GainParams;
        const gain = this.context.createGain();
        gain.gain.value = params.gain;
        nodes.set('gain', gain);
        input = gain;
        output = gain;
        break;
      }
      case 'output': {
        const params = module.params as OutputParams;
        const gain = this.context.createGain();
        gain.gain.value = params.volume;
        nodes.set('gain', gain);
        input = gain;
        output = gain;
        break;
      }
    }

    this.moduleNodes.set(module.id, { nodes, input, output });
  }

  updateModuleParams(moduleId: string, params: any) {
    const moduleData = this.moduleNodes.get(moduleId);
    if (!moduleData || !this.context) return;

    if (params.type !== undefined) {
      const osc = moduleData.nodes.get('osc') as OscillatorNode;
      if (osc) osc.type = params.type;
      
      const filter = moduleData.nodes.get('filter') as BiquadFilterNode;
      if (filter) filter.type = params.type;
    }

    if (params.frequency !== undefined) {
      const osc = moduleData.nodes.get('osc') as OscillatorNode;
      if (osc) osc.frequency.value = params.frequency;
      
      const filter = moduleData.nodes.get('filter') as BiquadFilterNode;
      if (filter) filter.frequency.value = params.frequency;
    }

    if (params.detune !== undefined) {
      const osc = moduleData.nodes.get('osc') as OscillatorNode;
      if (osc) osc.detune.value = params.detune;
    }

    if (params.Q !== undefined) {
      const filter = moduleData.nodes.get('filter') as BiquadFilterNode;
      if (filter) filter.Q.value = params.Q;
    }

    if (params.gain !== undefined) {
      const gain = moduleData.nodes.get('gain') as GainNode;
      if (gain) gain.gain.value = params.gain;
    }

    if (params.volume !== undefined) {
      const gain = moduleData.nodes.get('gain') as GainNode;
      if (gain) gain.gain.value = params.volume;
    }
  }

  removeModuleNodes(moduleId: string) {
    const moduleData = this.moduleNodes.get(moduleId);
    if (moduleData) {
      moduleData.nodes.forEach((node) => {
        if ('stop' in node && typeof node.stop === 'function') {
          node.stop();
        }
        node.disconnect();
      });
    }
    this.moduleNodes.delete(moduleId);
  }

  connect(fromModuleId: string, toModuleId: string) {
    const fromData = this.moduleNodes.get(fromModuleId);
    const toData = this.moduleNodes.get(toModuleId);

    if (fromData?.output && toData?.input) {
      fromData.output.connect(toData.input);
    }

    if (toModuleId && this.moduleNodes.get(toModuleId)?.output && toModuleId.includes('output')) {
      const outputData = this.moduleNodes.get(toModuleId);
      if (outputData?.output && this.masterGain) {
        outputData.output.connect(this.masterGain);
      }
    }
  }

  disconnect(fromModuleId: string, toModuleId: string) {
    const fromData = this.moduleNodes.get(fromModuleId);
    const toData = this.moduleNodes.get(toModuleId);

    if (fromData?.output && toData?.input) {
      try {
        fromData.output.disconnect(toData.input);
      } catch (e) {
        console.log('Already disconnected');
      }
    }
  }

  noteOn(note: string, envelopeParams: EnvelopeParams) {
    if (!this.context) return;
    
    this.resume();
    
    const noteFreq = this.noteToFrequency(note);
    const uniqueId = `${note}-${this.context.currentTime.toFixed(3)}`;
    
    if (this.useWorklet && this.audioWorkletNode) {
      const oscillatorModule = Array.from(this.moduleNodes.values()).find(
        (data) => data.nodes.has('osc')
      );
      
      if (oscillatorModule) {
        const osc = oscillatorModule.nodes.get('osc') as OscillatorNode;
        this.audioWorkletNode.port.postMessage({
          type: 'noteOn',
          id: uniqueId,
          frequency: noteFreq,
          waveform: osc.type,
          attack: envelopeParams.attack,
          decay: envelopeParams.decay,
          sustain: envelopeParams.sustain,
          startTime: this.context.currentTime,
        });
        return;
      }
    }
    
    this.playNoteLegacy(note, noteFreq, envelopeParams, uniqueId);
  }

  private playNoteLegacy(_note: string, frequency: number, envelopeParams: EnvelopeParams, uniqueId: string) {
    if (!this.context) return;
    
    const oscillatorModule = Array.from(this.moduleNodes.values()).find(
      (data) => data.nodes.has('osc')
    );
    
    if (!oscillatorModule) return;
    
    const templateOsc = oscillatorModule.nodes.get('osc') as OscillatorNode;
    const osc = this.context.createOscillator();
    osc.type = templateOsc.type;
    osc.frequency.value = frequency;
    osc.detune.value = templateOsc.detune.value;
    
    const envGain = this.context.createGain();
    envGain.gain.value = 0;
    
    const now = this.context.currentTime;
    envGain.gain.setValueAtTime(0, now);
    envGain.gain.linearRampToValueAtTime(1, now + envelopeParams.attack);
    envGain.gain.linearRampToValueAtTime(
      envelopeParams.sustain,
      now + envelopeParams.attack + envelopeParams.decay
    );
    
    osc.connect(envGain);
    
    const hasConnections = this.connectToSignalChain(envGain);
    if (!hasConnections && this.masterGain) {
      envGain.connect(this.masterGain);
    }
    
    osc.start();
    
    const activeNote: ActiveNote = {
      id: uniqueId,
      oscillator: osc,
      envelopeGain: envGain,
      envelopeParams,
      startTime: now,
      isReleasing: false,
    };
    
    this.activeNotes.set(uniqueId, activeNote);
    
    osc.onended = () => {
      this.cleanupNote(uniqueId);
    };
  }

  private connectToSignalChain(source: AudioNode): boolean {
    let connected = false;
    
    this.moduleNodes.forEach((moduleData) => {
      if (moduleData.input && !moduleData.nodes.has('osc')) {
        try {
          source.connect(moduleData.input);
          connected = true;
        } catch (e) {
        }
      }
    });
    
    return connected;
  }

  noteOff(note: string, envelopeParams: EnvelopeParams) {
    if (!this.context) return;

    if (this.useWorklet && this.audioWorkletNode) {
      const notePrefix = note + '-';
      this.audioWorkletNode.port.postMessage({
        type: 'noteOff',
        id: notePrefix,
        release: envelopeParams.release,
        stopTime: this.context.currentTime,
      });
    }
    
    const now = this.context.currentTime;
    
    this.activeNotes.forEach((activeNote, key) => {
      if (key.startsWith(note) && !activeNote.isReleasing) {
        this.releaseNote(activeNote, key, envelopeParams.release, now);
      }
    });
  }

  private releaseNote(activeNote: ActiveNote, _key: string, releaseTime: number, now: number) {
    if (!this.context) return;
    
    activeNote.isReleasing = true;
    activeNote.releaseStartTime = now;
    
    const { oscillator, envelopeGain } = activeNote;
    
    envelopeGain.gain.cancelScheduledValues(now);
    envelopeGain.gain.setValueAtTime(envelopeGain.gain.value, now);
    envelopeGain.gain.linearRampToValueAtTime(0, now + releaseTime);
    
    oscillator.stop(now + releaseTime + 0.05);
  }

  private cleanupNote(key: string) {
    const activeNote = this.activeNotes.get(key);
    if (activeNote) {
      try {
        activeNote.oscillator.disconnect();
        activeNote.envelopeGain.disconnect();
      } catch (e) {
      }
      this.activeNotes.delete(key);
    }
  }

  private noteToFrequency(note: string): number {
    const notes: Record<string, number> = {
      'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81,
      'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00,
      'A#3': 233.08, 'B3': 246.94,
      'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63,
      'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00,
      'A#4': 466.16, 'B4': 493.88,
      'C5': 523.25,
    };
    return notes[note] || this.baseFrequency;
  }

  rebuildConnections(modules: AudioModule[], connections: Connection[]) {
    modules.forEach((m) => {
      this.removeModuleNodes(m.id);
      this.createModuleNodes(m);
    });

    connections.forEach((c) => {
      this.connect(c.fromModule, c.toModule);
    });
  }

  getWaveformData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(0);
    const data = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(data);
    return data;
  }

  getFrequencyData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(0);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  setMasterVolume(volume: number) {
    if (this.masterGain) {
      this.masterGain.gain.value = volume;
    }
  }

  destroy() {
    this.activeNotes.forEach((note) => {
      try {
        note.oscillator.stop();
      } catch (e) {}
    });
    this.moduleNodes.forEach((data) => {
      data.nodes.forEach((node) => {
        if ('stop' in node && typeof node.stop === 'function') {
          try {
            node.stop();
          } catch (e) {}
        }
        node.disconnect();
      });
    });
    this.moduleNodes.clear();
    this.activeNotes.clear();
    this.context?.close();
    this.context = null;
  }
}

export const audioEngine = new AudioEngine();
