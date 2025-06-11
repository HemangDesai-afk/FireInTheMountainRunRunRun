import React, { useEffect, useRef } from 'react';
import Konva from 'konva';
import { getLedColor, getGasSpreadColor } from './SimulationUtils';

const GridCanvas = ({ 
  grid, 
  cellSize, 
  paths, 
  blinkIndices, 
  setBlinkIndices, 
  isAnimating, 
  setIsAnimating, 
  animationSpeed, 
  handleMouseDown, 
  handleMouseMove, 
  handleMouseUp,
  gasSpreadMap = []
}) => {
  const stageRef = useRef();
  const layerRef = useRef();

  useEffect(() => {
    const stage = new Konva.Stage({
      container: 'grid-canvas',
      width: grid[0].length * cellSize,
      height: grid.length * cellSize
    });

    const layer = new Konva.Layer();
    stage.add(layer);

    stageRef.current = stage;
    layerRef.current = layer;

    const drawGrid = () => {
      layer.destroyChildren();
      const rect = new Konva.Rect();

      for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < grid[i].length; j++) {
          const x = j * cellSize;
          const y = i * cellSize;
          let color = 'white';

          if (grid[i][j] === 1) {
            color = 'black'; // Wall
          } else if (grid[i][j] === 2) {
            color = 'green'; // Exit
          } else if (typeof grid[i][j] === 'object' && grid[i][j].type === 3) {
            // LED - get actual color instead of default blue
            const ledLabel = grid[i][j].label;
            const ledColor = getLedColor(ledLabel);
            color = ledColor; // Will be 'green', 'red', or 'blue' (default)
          } else if (grid[i][j] === 4) {
            color = 'red'; // Fire
          } else if (grid[i][j] === 14) {
            color = 'orange'; // Flame
          } else if (grid[i][j] === 15) {
            color = 'gray'; // Smoke sensor
          }

          // Check for gas spread overlay
          const gasSpreadColor = getGasSpreadColor(gasSpreadMap[i] ? gasSpreadMap[i][j] : 0);
          if (gasSpreadColor) {
            color = gasSpreadColor;
          }

          rect.fill(color);
          rect.stroke('black');
          rect.strokeWidth(1);
          rect.x(x);
          rect.y(y);
          rect.width(cellSize);
          rect.height(cellSize);
          layer.add(rect.clone());

          // Add LED label if it's an LED
          if (typeof grid[i][j] === 'object' && grid[i][j].type === 3) {
            const text = new Konva.Text({
              x: x + 2,
              y: y + 2,
              text: grid[i][j].label.toString(),
              fontSize: 10,
              fontFamily: 'Arial',
              fill: 'white', // White text for better visibility on colored LEDs
              fontStyle: 'bold'
            });
            layer.add(text);
          }
        }
      }

      // Draw paths
      if (paths && paths.length > 0) {
        paths.forEach((path, pathIndex) => {
          if (Array.isArray(path) && path.length > 0) {
            path.forEach((point, index) => {
              if (Array.isArray(point) && point.length >= 2) {
                const x = point[1] * cellSize + cellSize / 2;
                const y = point[0] * cellSize + cellSize / 2;

                const circle = new Konva.Circle({
                  x: x,
                  y: y,
                  radius: cellSize / 6,
                  fill: index === blinkIndices[pathIndex] ? 'yellow' : 'blue',
                  stroke: 'darkblue',
                  strokeWidth: 1
                });

                layer.add(circle);
              }
            });
          }
        });
      }

      layer.batchDraw();
    };

    drawGrid();

    // Mouse event handlers
    stage.on('mousedown touchstart', (e) => handleMouseDown(e, stage));
    stage.on('mousemove touchmove', (e) => handleMouseMove(e, stage));
    stage.on('mouseup touchend', handleMouseUp);

    return () => {
      stage.destroy();
    };
  }, [grid, cellSize, paths, blinkIndices, gasSpreadMap]); // Add gasSpreadMap to dependencies

  // Animation effect
  useEffect(() => {
    let animationId;

    const animate = () => {
      if (isAnimating && paths.length > 0) {
        setBlinkIndices(prevIndices => 
          prevIndices.map((index, pathIndex) => {
            const pathLength = paths[pathIndex]?.length || 0;
            return pathLength > 0 ? (index + 1) % pathLength : -1;
          })
        );
      }
      animationId = setTimeout(animate, animationSpeed);
    };

    if (isAnimating) {
      animate();
    }

    return () => {
      if (animationId) {
        clearTimeout(animationId);
      }
    };
  }, [isAnimating, paths, animationSpeed, setBlinkIndices]);

  return <div id="grid-canvas" />;
};

export default GridCanvas;
