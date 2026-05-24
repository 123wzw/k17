import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useDrop } from 'react-dnd';
import { useSynthStore } from '../store/useSynthStore';
import { audioEngine } from '../audio/AudioEngine';
import { ModuleNode } from './ModuleNode';
import type { ModuleType, AudioModule, Connection } from '../types';

const getPortPosition = (module: AudioModule, portType: 'input' | 'output'): { x: number; y: number } => {
  const moduleWidth = 200;
  const headerHeight = 40;
  
  if (portType === 'output') {
    return {
      x: module.x + moduleWidth - 6,
      y: module.y + headerHeight + 80,
    };
  } else {
    return {
      x: module.x + 6,
      y: module.y + headerHeight + 80,
    };
  }
};

export const SynthCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  
  const {
    modules,
    connections,
    addModule,
    addConnection,
    removeConnection,
    draggingConnection,
    endDraggingConnection,
    selectModule,
  } = useSynthStore();

  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'MODULE',
    drop: (item: { type: ModuleType }, monitor) => {
      const offset = monitor.getClientOffset();
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      if (offset && canvasRect) {
        const x = offset.x - canvasRect.left - 100;
        const y = offset.y - canvasRect.top - 80;
        addModule(item.type, Math.max(0, x), Math.max(0, y));
      }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
    }),
  }));

  useEffect(() => {
    audioEngine.rebuildConnections(modules, connections);
  }, [connections]);

  const handleCanvasClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    if (draggingConnection && target.classList.contains('port-input')) {
      const toModule = target.dataset.moduleId;
      const toPort = target.dataset.portId;
      
      if (toModule && toPort && draggingConnection.fromModule !== toModule) {
        addConnection(
          draggingConnection.fromModule,
          draggingConnection.fromPort,
          toModule,
          toPort
        );
      }
      endDraggingConnection();
      return;
    }

    if (draggingConnection && !target.classList.contains('port')) {
      endDraggingConnection();
      return;
    }

    if (target.id === 'synth-canvas' || target.tagName === 'svg') {
      selectModule(null);
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const canvas = document.getElementById('synth-canvas');
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  }, []);

  useEffect(() => {
    if (draggingConnection) {
      window.addEventListener('mousemove', handleMouseMove);
      return () => window.removeEventListener('mousemove', handleMouseMove);
    }
  }, [draggingConnection, handleMouseMove]);

  const handleConnectionClick = (conn: Connection, e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.detail === 2) {
      audioEngine.disconnect(conn.fromModule, conn.toModule);
      removeConnection(conn.id);
    }
  };

  const renderConnections = () => {
    return connections.map((conn) => {
      const fromModule = modules.find((m) => m.id === conn.fromModule);
      const toModule = modules.find((m) => m.id === conn.toModule);
      
      if (!fromModule || !toModule) return null;

      const start = getPortPosition(fromModule, 'output');
      const end = getPortPosition(toModule, 'input');
      
      const dx = end.x - start.x;
      const controlOffset = Math.min(Math.abs(dx) * 0.5, 100);
      
      const path = `M ${start.x} ${start.y} C ${start.x + controlOffset} ${start.y}, ${end.x - controlOffset} ${end.y}, ${end.x} ${end.y}`;

      return (
        <path
          key={conn.id}
          d={path}
          className="connection-line cursor-pointer"
          onClick={(e) => handleConnectionClick(conn, e)}
        />
      );
    });
  };

  const renderTempConnection = () => {
    if (!draggingConnection) return null;

    const fromModule = modules.find((m) => m.id === draggingConnection.fromModule);
    if (!fromModule) return null;

    const start = getPortPosition(fromModule, 'output');
    const dx = mousePos.x - start.x;
    const controlOffset = Math.min(Math.abs(dx) * 0.5, 100);
    
    const path = `M ${start.x} ${start.y} C ${start.x + controlOffset} ${start.y}, ${mousePos.x - controlOffset} ${mousePos.y}, ${mousePos.x} ${mousePos.y}`;

    return <path d={path} className="temp-connection" />;
  };

  return (
    <div
      id="synth-canvas"
      ref={(node) => {
        if (node) {
          (canvasRef as any).current = node;
        }
        drop(node);
      }}
      className={`flex-1 relative overflow-hidden grid-bg ${
        isOver ? 'bg-neon-cyan/5' : ''
      }`}
      onClick={handleCanvasClick}
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00ffd5" />
            <stop offset="100%" stopColor="#ff00ff" />
          </linearGradient>
        </defs>
        <g style={{ pointerEvents: 'stroke' }}>
          {renderConnections()}
        </g>
        {renderTempConnection()}
      </svg>

      {modules.map((module) => (
        <ModuleNode key={module.id} module={module} />
      ))}

      {modules.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="text-6xl mb-4 opacity-30">∿</div>
            <p className="text-gray-500 text-lg">从左侧模块库拖拽模块到这里</p>
            <p className="text-gray-600 text-sm mt-2">点击输出端口（品红）开始连线</p>
          </div>
        </div>
      )}
    </div>
  );
};
