import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { AudioModule, Port } from '../types';
import { useSynthStore } from '../store/useSynthStore';
import { audioEngine } from '../audio/AudioEngine';
import type { OscillatorParams, FilterParams, EnvelopeParams, GainParams, OutputParams } from '../types';

interface ModuleNodeProps {
  module: AudioModule;
}

const moduleConfig: Record<string, { inputs: Port[]; outputs: Port[] }> = {
  oscillator: {
    inputs: [],
    outputs: [{ id: 'out', type: 'output', name: 'OUT' }],
  },
  filter: {
    inputs: [{ id: 'in', type: 'input', name: 'IN' }],
    outputs: [{ id: 'out', type: 'output', name: 'OUT' }],
  },
  envelope: {
    inputs: [{ id: 'in', type: 'input', name: 'IN' }],
    outputs: [{ id: 'out', type: 'output', name: 'OUT' }],
  },
  gain: {
    inputs: [{ id: 'in', type: 'input', name: 'IN' }],
    outputs: [{ id: 'out', type: 'output', name: 'OUT' }],
  },
  output: {
    inputs: [{ id: 'in', type: 'input', name: 'IN' }],
    outputs: [],
  },
};

const moduleColors: Record<string, string> = {
  oscillator: '#00ffd5',
  filter: '#ff00ff',
  envelope: '#00bfff',
  gain: '#ffff00',
  output: '#ff6b6b',
};

const moduleNames: Record<string, string> = {
  oscillator: '振荡器',
  filter: '滤波器',
  envelope: '包络',
  gain: '增益',
  output: '输出',
};

const moduleIcons: Record<string, string> = {
  oscillator: '∿',
  filter: '◐',
  envelope: '◢',
  gain: '◈',
  output: '▶',
};

export const ModuleNode: React.FC<ModuleNodeProps> = ({ module }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const moduleRef = useRef<HTMLDivElement>(null);
  
  const { updateModulePosition, updateModuleParams, removeModule, startDraggingConnection, selectModule, selectedModule } = useSynthStore();
  
  const config = moduleConfig[module.type] || { inputs: [], outputs: [] };
  const color = moduleColors[module.type];
  const isSelected = selectedModule === module.id;

  useEffect(() => {
    audioEngine.createModuleNodes(module);
    return () => {
      audioEngine.removeModuleNodes(module.id);
    };
  }, [module.id]);

  useEffect(() => {
    audioEngine.updateModuleParams(module.id, module.params);
  }, [module.id, module.params]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).classList.contains('port')) return;
    
    e.stopPropagation();
    setIsDragging(true);
    selectModule(module.id);
    
    const rect = moduleRef.current?.getBoundingClientRect();
    if (rect) {
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  }, [module.id, selectModule]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const canvas = document.getElementById('synth-canvas');
      if (!canvas) return;
      
      const canvasRect = canvas.getBoundingClientRect();
      const newX = e.clientX - canvasRect.left - dragOffset.x;
      const newY = e.clientY - canvasRect.top - dragOffset.y;
      
      updateModulePosition(module.id, Math.max(0, newX), Math.max(0, newY));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, module.id, updateModulePosition]);

  const handlePortClick = (portType: 'input' | 'output', portId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (portType === 'output') {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      const canvas = document.getElementById('synth-canvas');
      if (canvas) {
        const canvasRect = canvas.getBoundingClientRect();
        startDraggingConnection(
          module.id,
          portId,
          rect.left - canvasRect.left + 6,
          rect.top - canvasRect.top + 6
        );
      }
    }
  };

  const handleParamChange = (key: string, value: number | string) => {
    updateModuleParams(module.id, { [key]: value });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeModule(module.id);
  };

  const renderParams = () => {
    switch (module.type) {
      case 'oscillator': {
        const params = module.params as OscillatorParams;
        return (
          <div className="space-y-2 mt-3">
            <div>
              <label className="text-xs text-gray-400">波形类型</label>
              <select
                value={params.type}
                onChange={(e) => handleParamChange('type', e.target.value)}
                className="w-full mt-1"
              >
                <option value="sine">正弦</option>
                <option value="square">方波</option>
                <option value="sawtooth">锯齿</option>
                <option value="triangle">三角</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400">频率: {params.frequency.toFixed(0)}Hz</label>
              <input
                type="range"
                min="20"
                max="2000"
                value={params.frequency}
                onChange={(e) => handleParamChange('frequency', Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">音调: {params.detune}</label>
              <input
                type="range"
                min="-100"
                max="100"
                value={params.detune}
                onChange={(e) => handleParamChange('detune', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        );
      }
      case 'filter': {
        const params = module.params as FilterParams;
        return (
          <div className="space-y-2 mt-3">
            <div>
              <label className="text-xs text-gray-400">滤波类型</label>
              <select
                value={params.type}
                onChange={(e) => handleParamChange('type', e.target.value)}
                className="w-full mt-1"
              >
                <option value="lowpass">低通</option>
                <option value="highpass">高通</option>
                <option value="bandpass">带通</option>
                <option value="notch">陷波</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400">截止: {params.frequency.toFixed(0)}Hz</label>
              <input
                type="range"
                min="20"
                max="20000"
                value={params.frequency}
                onChange={(e) => handleParamChange('frequency', Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">Q值: {params.Q.toFixed(2)}</label>
              <input
                type="range"
                min="0.1"
                max="20"
                step="0.1"
                value={params.Q}
                onChange={(e) => handleParamChange('Q', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        );
      }
      case 'envelope': {
        const params = module.params as EnvelopeParams;
        return (
          <div className="space-y-2 mt-3">
            <div>
              <label className="text-xs text-gray-400">起音: {params.attack.toFixed(3)}s</label>
              <input
                type="range"
                min="0.001"
                max="2"
                step="0.001"
                value={params.attack}
                onChange={(e) => handleParamChange('attack', Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">衰减: {params.decay.toFixed(3)}s</label>
              <input
                type="range"
                min="0.001"
                max="2"
                step="0.001"
                value={params.decay}
                onChange={(e) => handleParamChange('decay', Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">持续: {params.sustain.toFixed(2)}</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={params.sustain}
                onChange={(e) => handleParamChange('sustain', Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">释放: {params.release.toFixed(3)}s</label>
              <input
                type="range"
                min="0.001"
                max="3"
                step="0.001"
                value={params.release}
                onChange={(e) => handleParamChange('release', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        );
      }
      case 'gain': {
        const params = module.params as GainParams;
        return (
          <div className="space-y-2 mt-3">
            <div>
              <label className="text-xs text-gray-400">增益: {(params.gain * 100).toFixed(0)}%</label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.01"
                value={params.gain}
                onChange={(e) => handleParamChange('gain', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        );
      }
      case 'output': {
        const params = module.params as OutputParams;
        return (
          <div className="space-y-2 mt-3">
            <div>
              <label className="text-xs text-gray-400">音量: {(params.volume * 100).toFixed(0)}%</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={params.volume}
                onChange={(e) => handleParamChange('volume', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div
      ref={moduleRef}
      className={`absolute module-card rounded-lg p-3 min-w-[180px] select-none transition-shadow ${
        isDragging ? 'shadow-neon z-50' : ''
      } ${isSelected ? 'ring-2 ring-neon-cyan' : ''}`}
      style={{
        left: module.x,
        top: module.y,
        borderTopColor: color,
        borderTopWidth: '3px',
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span style={{ color, textShadow: `0 0 8px ${color}` }}>
            {moduleIcons[module.type]}
          </span>
          <span className="text-sm font-medium text-white">{moduleNames[module.type]}</span>
        </div>
        <button
          onClick={handleDelete}
          className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-red-400 text-xs transition-colors"
        >
          ✕
        </button>
      </div>

      {renderParams()}

      <div className="flex justify-between mt-4 -mx-3 px-3">
        <div className="flex flex-col gap-2">
          {config.inputs.map((port) => (
            <div key={port.id} className="flex items-center gap-2">
              <div
                className="port port-input"
                data-port-id={port.id}
                data-port-type="input"
                data-module-id={module.id}
              />
              <span className="text-xs text-gray-400">{port.name}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2 items-end">
          {config.outputs.map((port) => (
            <div key={port.id} className="flex items-center gap-2">
              <span className="text-xs text-gray-400">{port.name}</span>
              <div
                className="port port-output"
                data-port-id={port.id}
                data-port-type="output"
                data-module-id={module.id}
                onClick={(e) => handlePortClick('output', port.id, e)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
