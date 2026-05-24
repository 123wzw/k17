import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { audioEngine } from '../audio/AudioEngine';

export const AudioVisualizer: React.FC = () => {
  const waveformRef = useRef<SVGSVGElement>(null);
  const spectrumRef = useRef<SVGSVGElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const waveformSvg = d3.select(waveformRef.current);
    const spectrumSvg = d3.select(spectrumRef.current);

    const width = 400;
    const height = 120;

    waveformSvg.attr('width', width).attr('height', height);
    spectrumSvg.attr('width', width).attr('height', height);

    const xScale = d3.scaleLinear().domain([0, 1024]).range([0, width]);
    const yScale = d3.scaleLinear().domain([0, 255]).range([height, 0]);

    const waveLine = waveformSvg
      .append('path')
      .attr('fill', 'none')
      .attr('stroke', '#00ffd5')
      .attr('stroke-width', 2)
      .style('filter', 'drop-shadow(0 0 4px #00ffd5)');

    const specBars = spectrumSvg.selectAll('rect');

    const draw = () => {
      const waveformData = audioEngine.getWaveformData();
      const spectrumData = audioEngine.getFrequencyData();

      if (waveformData.length > 0) {
        const wavePoints = Array.from(waveformData).map((v, i) => ({
          x: xScale(i),
          y: yScale(v),
        }));

        const lineGenerator = d3
          .line<{ x: number; y: number }>()
          .x((d) => d.x)
          .y((d) => d.y)
          .curve(d3.curveMonotoneX);

        waveLine.datum(wavePoints).attr('d', lineGenerator);
      }

      if (spectrumData.length > 0) {
        const barCount = 64;
        const barWidth = width / barCount - 1;
        const binSize = Math.floor(spectrumData.length / barCount);

        const barData = Array.from({ length: barCount }, (_, i) => {
          const start = i * binSize;
          const end = start + binSize;
          const values = spectrumData.slice(start, end);
          const avg = values.reduce((a, b) => a + b, 0) / values.length;
          return { x: i * (barWidth + 1), height: (avg / 255) * height };
        });

        const bars = specBars.data(barData);

        bars
          .enter()
          .append('rect')
          .merge(bars as any)
          .attr('x', (d) => d.x)
          .attr('y', (d) => height - d.height)
          .attr('width', barWidth)
          .attr('height', (d) => d.height)
          .attr('fill', (_d, i) => {
            const hue = (i / barCount) * 120 + 180;
            return `hsl(${hue}, 100%, 50%)`;
          })
          .style('filter', 'drop-shadow(0 0 2px currentColor)');

        bars.exit().remove();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return (
    <div className="bg-darker-purple/90 backdrop-blur-sm border-t border-neon-cyan/20 p-4">
      <div className="flex gap-6 justify-center">
        <div>
          <h3 className="text-xs text-gray-400 mb-2 text-center font-orbitron">
            波形
          </h3>
          <div className="bg-black/50 rounded-lg p-2">
            <svg ref={waveformRef} />
          </div>
        </div>
        <div>
          <h3 className="text-xs text-gray-400 mb-2 text-center font-orbitron">
            频谱
          </h3>
          <div className="bg-black/50 rounded-lg p-2">
            <svg ref={spectrumRef} />
          </div>
        </div>
      </div>
    </div>
  );
};
