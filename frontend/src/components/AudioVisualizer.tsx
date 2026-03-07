import React, { useRef, useEffect } from 'react';

interface AudioVisualizerProps {
    audioData: Float32Array | number[]; // Array of audio samples (-1.0 to 1.0)
    isActive: boolean;
    width?: number;
    height?: number;
    lineColor?: string;
    backgroundColor?: string;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
    audioData,
    isActive,
    width = 300,
    height = 100,
    lineColor = '#00f0ff', // Cyan for a tech/AI look
    backgroundColor = 'rgba(0, 20, 40, 0.5)', // Semi-transparent dark blue
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear canvas
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);

        if (!isActive || !audioData || audioData.length === 0) {
            // Draw flat line if inactive
            ctx.beginPath();
            ctx.moveTo(0, height / 2);
            ctx.lineTo(width, height / 2);
            ctx.strokeStyle = '#334155'; // Dim gray
            ctx.lineWidth = 2;
            ctx.stroke();
            return;
        }

        // Draw Waveform
        ctx.lineWidth = 2;
        ctx.strokeStyle = lineColor;
        ctx.beginPath();

        const sliceWidth = width * 1.0 / audioData.length;
        let x = 0;

        for (let i = 0; i < audioData.length; i++) {
            const v = typeof audioData[i] === 'number' ? audioData[i] : 0;
            // Map value (-1 to 1) to canvas height
            // v=0 -> y=height/2. v=1 -> y=0. v=-1 -> y=height
            const y = (1 - v) * height / 2;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();

    }, [audioData, isActive, width, height, lineColor, backgroundColor]);

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className="rounded-lg shadow-inner"
        />
    );
};

export default AudioVisualizer;
