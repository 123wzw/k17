import React from 'react';
import { useDrag } from 'react-dnd';
import type { ModuleType } from '../types';

const moduleTypes: { type: ModuleType; name: string; icon: string; color: string }[] = [
  { type: 'oscillator', name: '振荡器', icon: '∿', color: '#00ffd5' },
  { type: 'filter', name: '滤波器', icon: '◐', color: '#ff00ff' },
  { type: 'envelope', name: '包络', icon: '◢', color: '#00bfff' },
  { type: 'gain', name: '增益', icon: '◈', color: '#ffff00' },
  { type: 'output', name: '输出', icon: '▶', color: '#ff6b6b' },
];

interface DraggableModuleProps {
  type: ModuleType;
  name: string;
  icon: string;
  color: string;
}

const DraggableModule: React.FC<DraggableModuleProps> = ({ type, name, icon, color }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'MODULE',
    item: { type },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  return (
    <div
      ref={drag}
      className={`p-4 rounded-lg module-card cursor-grab active:cursor-grabbing transition-all ${
        isDragging ? 'opacity-50 scale-95' : 'opacity-100'
      }`}
      style={{ borderLeftColor: color, borderLeftWidth: '3px' }}
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl" style={{ color, textShadow: `0 0 10px ${color}` }}>
          {icon}
        </span>
        <div>
          <div className="text-sm font-medium text-white">{name}</div>
          <div className="text-xs text-gray-400 font-jetbrains">{type}</div>
        </div>
      </div>
    </div>
  );
};

export const ModuleLibrary: React.FC = () => {
  return (
    <div className="w-56 bg-darker-purple/90 backdrop-blur-sm border-r border-neon-cyan/20 flex flex-col h-full">
      <div className="p-4 border-b border-neon-cyan/20">
        <h2 className="font-orbitron text-lg font-bold text-neon-cyan neon-text">
          模块库
        </h2>
        <p className="text-xs text-gray-400 mt-1">拖拽到画布创建</p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {moduleTypes.map((m) => (
          <DraggableModule key={m.type} {...m} />
        ))}
      </div>
      <div className="p-4 border-t border-neon-cyan/20">
        <div className="text-xs text-gray-500 space-y-1">
          <p>● 输出端口：品红</p>
          <p>● 输入端口：青色</p>
          <p>点击端口开始连线</p>
        </div>
      </div>
    </div>
  );
};
