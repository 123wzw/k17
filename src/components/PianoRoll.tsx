import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { DetectedNote } from '../utils/musicTheory';
import { NOTE_NAMES, getNoteColor, isBlackKey } from '../utils/musicTheory';

interface PianoRollProps {
  currentNote: DetectedNote | null;
  noteHistory: DetectedNote[];
  activeNotes: Set<string>;
  width?: number;
  height?: number;
}

export const PianoRoll: React.FC<PianoRollProps> = ({
  currentNote,
  noteHistory,
  activeNotes,
  width = 300,
  height = 200,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 10, bottom: 10, left: 50, right: 10 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const startOctave = 3;
    const endOctave = 5;
    const totalNotes = (endOctave - startOctave + 1) * 12;
    const noteHeight = innerHeight / totalNotes;

    const g = svg.append('g');

    const displayNotes: { name: string; octave: number; y: number }[] = [];
    for (let octave = endOctave; octave >= startOctave; octave--) {
      for (let i = NOTE_NAMES.length - 1; i >= 0; i--) {
        const noteIndex = (octave - startOctave) * 12 + (11 - i);
        displayNotes.push({
          name: NOTE_NAMES[i],
          octave,
          y: margin.top + noteIndex * noteHeight,
        });
      }
    }

    displayNotes.forEach((note) => {
      const isBlack = isBlackKey(note.name);
      g.append('rect')
        .attr('x', margin.left)
        .attr('y', note.y)
        .attr('width', innerWidth)
        .attr('height', noteHeight - 1)
        .attr('fill', isBlack ? 'rgba(50, 50, 50, 0.5)' : 'rgba(30, 20, 50, 0.5)')
        .attr('stroke', 'rgba(0, 255, 213, 0.1)')
        .attr('stroke-width', 0.5);

      if (note.name === 'C') {
        g.append('line')
          .attr('x1', margin.left)
          .attr('y1', note.y)
          .attr('x2', width - margin.right)
          .attr('y2', note.y)
          .attr('stroke', 'rgba(0, 255, 213, 0.3)')
          .attr('stroke-width', 1);
      }

      if (!isBlack) {
        g.append('text')
          .attr('x', margin.left - 5)
          .attr('y', note.y + noteHeight / 2 + 3)
          .attr('text-anchor', 'end')
          .attr('font-size', '9px')
          .attr('fill', 'rgba(255, 255, 255, 0.5)')
          .text(`${note.name}${note.octave}`);
      }
    });

    const historyLength = 20;
    activeNotes.forEach((noteKey) => {
      const match = noteKey.match(/([A-G]#?)(\d)/);
      if (match) {
        const [, name, octave] = match;
        const noteIndex = (endOctave - parseInt(octave)) * 12 + (11 - NOTE_NAMES.indexOf(name));
        const noteY = margin.top + noteIndex * noteHeight;
        const noteColor = getNoteColor(name);

        if (noteY >= margin.top && noteY < height - margin.bottom) {
          g.append('rect')
            .attr('x', margin.left + innerWidth - 20)
            .attr('y', noteY + 1)
            .attr('width', 15)
            .attr('height', noteHeight - 2)
            .attr('fill', noteColor)
            .attr('rx', 2)
            .style('filter', `drop-shadow(0 0 8px ${noteColor})`);
        }
      }
    });

    noteHistory.slice(-historyLength).forEach((note, index) => {
      const noteIndex = (endOctave - note.octave) * 12 + (11 - NOTE_NAMES.indexOf(note.name));
      const noteY = margin.top + noteIndex * noteHeight;
      const noteColor = getNoteColor(note.name);
      const x = margin.left + (index / historyLength) * (innerWidth - 30);

      if (noteY >= margin.top && noteY < height - margin.bottom) {
        g.append('rect')
          .attr('x', x)
          .attr('y', noteY + 1)
          .attr('width', (innerWidth - 30) / historyLength - 2)
          .attr('height', noteHeight - 2)
          .attr('fill', noteColor)
          .attr('opacity', 0.3 + (index / historyLength) * 0.5)
          .attr('rx', 2);
      }
    });

    if (currentNote) {
      const noteIndex = (endOctave - currentNote.octave) * 12 + (11 - NOTE_NAMES.indexOf(currentNote.name));
      const noteY = margin.top + noteIndex * noteHeight;
      const noteColor = getNoteColor(currentNote.name);

      if (noteY >= margin.top && noteY < height - margin.bottom) {
        g.append('rect')
          .attr('x', margin.left + innerWidth - 20)
          .attr('y', noteY + 1)
          .attr('width', 15)
          .attr('height', noteHeight - 2)
          .attr('fill', noteColor)
          .attr('rx', 2)
          .style('filter', `drop-shadow(0 0 10px ${noteColor})`);
      }
    }

  }, [currentNote, noteHistory, activeNotes, width, height]);

  return (
    <div className="bg-black/30 rounded-lg p-2">
      <h4 className="text-xs text-gray-400 mb-2 text-center font-orbitron">钢琴卷帘</h4>
      <svg ref={svgRef} width={width} height={height} />
    </div>
  );
};
