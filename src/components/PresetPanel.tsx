import React, { useState, useEffect } from 'react';
import { useSynthStore } from '../store/useSynthStore';
import type { Preset } from '../types';

export const PresetPanel: React.FC = () => {
  const { modules, connections, loadPreset, clearAll } = useSynthStore();
  const [presets, setPresets] = useState<Preset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');

  const API_URL = 'http://localhost:3002';
  
  const fetchPresets = async () => {
    try {
      const response = await fetch(`${API_URL}/api/presets`);
      if (response.ok) {
        const data = await response.json();
        setPresets(data);
      }
    } catch (error) {
      console.error('Failed to fetch presets:', error);
    }
  };

  useEffect(() => {
    fetchPresets();
  }, []);

  const savePreset = async () => {
    if (!newPresetName.trim()) return;
    
    const preset: Omit<Preset, 'id' | 'createdAt'> = {
      name: newPresetName,
      modules,
      connections,
    };

    try {
      const response = await fetch(`${API_URL}/api/presets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preset),
      });
      if (response.ok) {
        setNewPresetName('');
        fetchPresets();
      }
    } catch (error) {
      console.error('Failed to save preset:', error);
    }
  };

  const loadPresetHandler = (preset: Preset) => {
    clearAll();
    setTimeout(() => {
      loadPreset(preset.modules, preset.connections);
    }, 100);
  };

  const deletePreset = async (id: string) => {
    try {
      const response = await fetch(`${API_URL}/api/presets/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchPresets();
      }
    } catch (error) {
      console.error('Failed to delete preset:', error);
    }
  };

  const exportPreset = (preset: Preset) => {
    const blob = new Blob([JSON.stringify(preset, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${preset.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-64 bg-darker-purple/90 backdrop-blur-sm border-l border-neon-cyan/20 flex flex-col h-full">
      <div className="p-4 border-b border-neon-cyan/20">
        <h2 className="font-orbitron text-lg font-bold text-neon-magenta neon-text">
          音色预设
        </h2>
        <p className="text-xs text-gray-400 mt-1">保存/加载配置</p>
      </div>

      <div className="p-4 border-b border-neon-cyan/20">
        <div className="flex gap-2">
          <input
            type="text"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder="预设名称"
            className="flex-1 bg-dark-purple border border-neon-cyan/30 rounded px-2 py-1 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-neon-cyan"
          />
          <button
            onClick={savePreset}
            disabled={!newPresetName.trim()}
            className="px-3 py-1 bg-neon-cyan/20 text-neon-cyan rounded text-sm hover:bg-neon-cyan/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            保存
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {presets.length === 0 ? (
          <div className="text-center text-gray-500 text-sm py-8">
            暂无保存的预设
          </div>
        ) : (
          presets.map((preset) => (
            <div
              key={preset.id}
              className="p-3 rounded-lg module-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white truncate">
                  {preset.name}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => loadPresetHandler(preset)}
                    className="w-6 h-6 flex items-center justify-center text-neon-cyan hover:bg-neon-cyan/20 rounded text-xs transition-colors"
                    title="加载"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => exportPreset(preset)}
                    className="w-6 h-6 flex items-center justify-center text-neon-blue hover:bg-neon-blue/20 rounded text-xs transition-colors"
                    title="导出"
                  >
                    ↗
                  </button>
                  <button
                    onClick={() => deletePreset(preset.id)}
                    className="w-6 h-6 flex items-center justify-center text-red-400 hover:bg-red-400/20 rounded text-xs transition-colors"
                    title="删除"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {preset.modules.length} 模块 · {preset.connections.length} 连接
              </div>
              <div className="text-xs text-gray-600">
                {new Date(preset.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-neon-cyan/20">
        <button
          onClick={clearAll}
          className="w-full py-2 bg-red-500/20 text-red-400 rounded text-sm hover:bg-red-500/30 transition-colors"
        >
          清空画布
        </button>
      </div>
    </div>
  );
};
