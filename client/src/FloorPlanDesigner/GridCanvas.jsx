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

  // Define colors for different paths
  const pathColors = [
    '#0066CC', // Blue
    '#FF6600', // Orange
    '#9900CC', // Purple
    '#00CC66', // Green
    '#CC0066', // Pink
    '#CCCC00', // Yellow
    '#CC6600', // Brown
    '#00CCCC', // Cyan
  ];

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
      const gap = 0.5; // Reduced gap between cells for closer squares

      // Function to darken a color
      const darkenColor = (color) => {
        // Convert hex to RGB if it's a hex color
        if (color.startsWith('#')) {
          const hex = color.replace('#', '');
          const r = parseInt(hex.substr(0, 2), 16);
          const g = parseInt(hex.substr(2, 2), 16);
          const b = parseInt(hex.substr(4, 2), 16);
          
          // Darken by reducing each component by 40%
          const newR = Math.max(0, Math.floor(r * 0.6));
          const newG = Math.max(0, Math.floor(g * 0.6));
          const newB = Math.max(0, Math.floor(b * 0.6));
          
          return `rgb(${newR}, ${newG}, ${newB})`;
        }
        
        // For named colors, return a darker version
        const colorMap = {
          'black': '#000000',
          'red': '#800000',
          'green': '#006600',
          'blue': '#000080',
          'orange': '#cc3300',
          'gray': '#333333',
          'white': '#cccccc'
        };
        
        return colorMap[color] || '#333333';
      };

      // Create a map to track which cells are part of paths
      const pathCellsMap = new Map();
      if (paths && paths.length > 0) {
        paths.forEach((path, pathIndex) => {
          if (Array.isArray(path) && path.length > 0) {
            path.forEach((point, pointIndex) => {
              if (Array.isArray(point) && point.length >= 2) {
                const cellKey = `${point[0]},${point[1]}`;
                pathCellsMap.set(cellKey, {
                  pathIndex,
                  pointIndex,
                  isBlinking: pointIndex === blinkIndices[pathIndex]
                });
              }
            });
          }
        });
      }

      for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < grid[i].length; j++) {
          const x = j * cellSize + gap;
          const y = i * cellSize + gap;
          let color = 'white';

          // Check if this cell is part of a path
          const cellKey = `${i},${j}`;
          const pathInfo = pathCellsMap.get(cellKey);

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
          } else if (pathInfo) {
            // This cell is part of a path - light it up
            const basePathColor = pathColors[pathInfo.pathIndex % pathColors.length];
            if (pathInfo.isBlinking) {
              color = darkenColor(basePathColor); // Darker version of the path color
            } else {
              color = basePathColor;
            }
          }

          // Check for gas spread overlay (only if not a path cell to maintain path visibility)
          if (!pathInfo) {
            const gasSpreadColor = getGasSpreadColor(gasSpreadMap[i] ? gasSpreadMap[i][j] : 0);
            if (gasSpreadColor) {
              color = gasSpreadColor;
            }
          }

          // If this cell is blinking and has an underlying color (not a path), lighten that color
          if (pathInfo && pathInfo.isBlinking && !pathInfo.pathIndex && color !== 'white') {
            color = darkenColor(color);
          }

          rect.fill(color);
          rect.stroke('darkgray');
          rect.strokeWidth(0.5);
          rect.x(x);
          rect.y(y);
          rect.width(cellSize - gap * 2);
          rect.height(cellSize - gap * 2);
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
  }, [grid, cellSize, paths, blinkIndices, gasSpreadMap]);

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
