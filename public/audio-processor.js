class SynthProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    
    this.oscillators = new Map();
    this.envelopes = new Map();
    this.sampleRate = sampleRate;
    this.startTime = currentTime;
    this.sampleCount = 0;
    
    this.port.onmessage = (event) => {
      const { type, id, frequency, waveform, attack, decay, sustain, release } = event.data;
      
      if (type === 'noteOn') {
        this.startNote(id, frequency, waveform, attack, decay, sustain);
      } else if (type === 'noteOff') {
        this.stopNote(id, release);
      }
    };
  }

  get currentTime() {
    return this.startTime + this.sampleCount / this.sampleRate;
  }

  startNote(id, frequency, waveform, attack, decay, sustain) {
    const osc = this.createOscillator(frequency, waveform);
    const env = {
      attack,
      decay,
      sustain,
      release: 0.3,
      startTime: this.currentTime,
      stopTime: null,
      currentGain: 0,
      phase: 'attack',
    };
    
    this.oscillators.set(id, osc);
    this.envelopes.set(id, env);
  }

  stopNote(idPrefix, release) {
    this.envelopes.forEach((env, id) => {
      if (id.startsWith(idPrefix) && env.phase !== 'release') {
        env.release = release;
        env.stopTime = this.currentTime;
        env.phase = 'release';
        env.releaseStartGain = env.currentGain;
      }
    });
  }

  createOscillator(frequency, waveform) {
    return {
      frequency,
      waveform,
      phase: 0,
      phaseIncrement: (2 * Math.PI * frequency) / this.sampleRate,
    };
  }

  generateSample(osc) {
    let sample;
    const t = osc.phase;
    
    switch (osc.waveform) {
      case 'sine':
        sample = Math.sin(t);
        break;
      case 'square':
        sample = Math.sin(t) >= 0 ? 1 : -1;
        break;
      case 'sawtooth':
        sample = 2 * (t / (2 * Math.PI) - Math.floor(t / (2 * Math.PI) + 0.5));
        break;
      case 'triangle':
        sample = 2 * Math.abs(2 * (t / (2 * Math.PI) - Math.floor(t / (2 * Math.PI) + 0.5))) - 1;
        break;
      default:
        sample = Math.sin(t);
    }
    
    osc.phase += osc.phaseIncrement;
    if (osc.phase >= 2 * Math.PI) {
      osc.phase -= 2 * Math.PI;
    }
    
    return sample;
  }

  processEnvelope(env, currentTime) {
    const timeSinceStart = currentTime - env.startTime;
    
    if (env.phase === 'attack') {
      if (timeSinceStart < env.attack) {
        env.currentGain = timeSinceStart / env.attack;
      } else {
        env.phase = 'decay';
      }
    }
    
    if (env.phase === 'decay') {
      const decayTime = timeSinceStart - env.attack;
      if (decayTime < env.decay) {
        env.currentGain = 1 - (1 - env.sustain) * (decayTime / env.decay);
      } else {
        env.phase = 'sustain';
        env.currentGain = env.sustain;
      }
    }
    
    if (env.phase === 'sustain') {
      env.currentGain = env.sustain;
    }
    
    if (env.phase === 'release' && env.stopTime !== null) {
      const releaseTime = currentTime - env.stopTime;
      if (releaseTime < env.release) {
        env.currentGain = env.releaseStartGain * (1 - releaseTime / env.release);
      } else {
        env.currentGain = 0;
        return 'done';
      }
    }
    
    return 'active';
  }

  process(inputs, outputs, parameters) {
    const output = outputs[0];
    const channel = output[0];
    
    if (!channel) return true;
    
    for (let i = 0; i < channel.length; i++) {
      let sample = 0;
      const sampleTime = this.currentTime;
      
      const idsToRemove = [];
      
      this.oscillators.forEach((osc, id) => {
        const env = this.envelopes.get(id);
        if (osc && env) {
          const oscSample = this.generateSample(osc);
          const envStatus = this.processEnvelope(env, sampleTime);
          sample += oscSample * env.currentGain * 0.3;
          
          if (envStatus === 'done') {
            idsToRemove.push(id);
          }
        }
      });
      
      idsToRemove.forEach((id) => {
        this.oscillators.delete(id);
        this.envelopes.delete(id);
      });
      
      channel[i] = sample;
      this.sampleCount++;
    }
    
    return true;
  }
}

registerProcessor('synth-processor', SynthProcessor);
