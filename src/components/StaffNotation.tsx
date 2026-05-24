import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { DetectedNote } from '../utils/musicTheory';
import { getNoteStaffPosition, isBlackKey, getNoteColor } from '../utils/musicTheory';

interface StaffNotationProps {
  currentNote: DetectedNote | null;
  noteHistory: DetectedNote[];
  width?: number;
  height?: number;
}

export const StaffNotation: React.FC<StaffNotationProps> = ({
  currentNote,
  noteHistory,
  width = 300,
  height = 150,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 20, bottom: 20, left: 30, right: 20 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const lineSpacing = innerHeight / 8;
    const startY = margin.top + lineSpacing;

    const g = svg.append('g');

    for (let i = 0; i < 5; i++) {
      g.append('line')
        .attr('x1', margin.left)
        .attr('y1', startY + i * lineSpacing)
        .attr('x2', width - margin.right)
        .attr('y2', startY + i * lineSpacing)
        .attr('stroke', '#00ffd5')
        .attr('stroke-width', 1)
        .attr('opacity', 0.6);
    }

    g.append('text')
      .attr('x', margin.left - 20)
      .attr('y', startY + 2 * lineSpacing + 4)
      .attr('font-family', 'serif')
      .attr('font-size', '24px')
      .attr('fill', '#00ffd5')
      .text('𝄞');

    const trebleNotes = ['F', 'E', 'D', 'C', 'B', 'A', 'G', 'F', 'E'];
    trebleNotes.forEach((note, i) => {
      if (note === 'C') {
        const y = startY + (i + 1) * lineSpacing;
        g.append('line')
          .attr('x1', innerWidth / 2 + margin.left - 15)
          .attr('y1', y)
          .attr('x2', innerWidth / 2 + margin.left + 15)
          .attr('y2', y)
          .attr('stroke', '#00ffd5')
          .attr('stroke-width', 1)
          .attr('opacity', 0.6);
      }
    });

    const renderNote = (note: DetectedNote, x: number, opacity: number = 1) => {
      const staffPos = getNoteStaffPosition(note.name, note.octave);
      const y = startY + (8 - staffPos) * (lineSpacing / 2);
      const noteColor = getNoteColor(note.name);
      const isSharp = isBlackKey(note.name);

      if (y < startY - lineSpacing || y > startY + 5 * lineSpacing + lineSpacing) {
        const ledgerLines = Math.abs(Math.round((y - startY - 2 * lineSpacing) / lineSpacing));
        for (let i = 1; i <= ledgerLines; i++) {
          const ledgerY = y < startY 
            ? startY - i * lineSpacing 
            : startY + (4 + i) * lineSpacing;
          g.append('line')
            .attr('x1', x - 12)
            .attr('y1', ledgerY)
            .attr('x2', x + 12)
            .attr('y2', ledgerY)
            .attr('stroke', '#00ffd5')
            .attr('stroke-width', 1)
            .attr('opacity', 0.6 * opacity);
        }
      }

      if (isSharp) {
        g.append('text')
          .attr('x', x - 18)
          .attr('y', y + 4)
          .attr('font-size', '14px')
          .attr('fill', noteColor)
          .attr('opacity', opacity)
          .text('♯');
      }

      g.append('ellipse')
        .attr('cx', x)
        .attr('cy', y)
        .attr('rx', 10)
        .attr('ry', 7)
        .attr('fill', noteColor)
        .attr('opacity', opacity)
        .style('filter', `drop-shadow(0 0 6px ${noteColor})`);

      if (y < startY + 2 * lineSpacing) {
        g.append('line')
          .attr('x1', x + 8)
          .attr('y1', y)
          .attr('x2', x + 8)
          .attr('y2', y - 35)
          .attr('stroke', noteColor)
          .attr('stroke-width', 2)
          .attr('opacity', opacity);
      } else {
        g.append('line')
          .attr('x1', x - 8)
          .attr('y1', y)
          .attr('x2', x - 8)
          .attr('y2', y + 35)
          .attr('stroke', noteColor)
          .attr('stroke-width', 2)
          .attr('opacity', opacity);
      }
    };

    noteHistory.slice(-8).forEach((note, i) => {
      const x = margin.left + 40 + i * (innerWidth / 10);
      renderNote(note, x, 0.3 + (i / noteHistory.length) * 0.4);
    });

    if (currentNote) {
      renderNote(currentNote, innerWidth / 2 + margin.left, 1);
    }

  }, [currentNote, noteHistory, width, height]);

  return (
    <div className="bg-black/30 rounded-lg p-2">
      <h4 className="text-xs text-gray-400 mb-2 text-center font-orbitron">五线谱</h4>
      <svg ref={svgRef} width={width} height={height} />
    </div>
  );
};
