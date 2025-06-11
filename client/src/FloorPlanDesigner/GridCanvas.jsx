import React, { useEffect } from 'react';
import { Stage, Layer, Rect, Text } from 'react-konva';
import { getGasSpreadColor } from './SimulationUtils';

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
  gasSpreadMap
}) => {
  const GRID_WIDTH = grid[0].length * cellSize;
  const GRID_HEIGHT = grid.length * cellSize;

  // Path animation effect
  useEffect(() => {
    if (isAnimating && paths.length > 0) {
      let indices = paths.map(() => 0);

      const interval = setInterval(() => {
        setBlinkIndices(indices.map((index, pathIdx) => {
          if (index >= paths[pathIdx].length) {
            return -1;
          }
          return index;
        }));

        // Increment indices for next frame
        indices = indices.map((index, pathIdx) => {
          if (index < paths[pathIdx].length) {
            return index + 1;
          }
          return index;
        });

        // Check if all paths have completed their animation
        const allComplete = indices.every((index, pathIdx) => index >= paths[pathIdx].length);
        if (allComplete) {
          clearInterval(interval);
          setBlinkIndices(paths.map(() => -1)); // Reset all indices
          setIsAnimating(false);
        }
      }, animationSpeed);

      return () => clearInterval(interval);
    }
  }, [paths, isAnimating, animationSpeed, setBlinkIndices, setIsAnimating]);

  const getPathColor = (pathIndex) => {
    const colors = [
      '#FFD700', '#FF6347', '#4169E1', '#32CD32', 
      '#9370DB', '#FF69B4', '#00CED1', '#FFA500'
    ];
    return colors[pathIndex % colors.length];
  };

  const getPathBlinkColor = (pathIndex) => {
    const blinkColors = [
      '#DAA520', '#CD5C5C', '#0000CD', '#006400', 
      '#663399', '#C71585', '#008B8B', '#B8860B'
    ];
    return blinkColors[pathIndex % blinkColors.length];
  };

  const getCellColor = (value, row, col) => {
    // Check for gas spread first
    const gasSpreadLevel = gasSpreadMap && gasSpreadMap[row] && gasSpreadMap[row][col];
    if (gasSpreadLevel && [7, 8, 9].includes(gasSpreadLevel)) {
      return getGasSpreadColor(gasSpreadLevel); // Use distinct colors for gas levels
    }

    // Check for fire cells
    if (value === 4) {
      return 'red'; // Fire color
    }

    // Check which paths contain this cell
    const pathIndices = [];
    paths.forEach((path, index) => {
      if (path.some(([r, c]) => r === row && c === col)) {
        pathIndices.push(index);
      }
    });

    if (pathIndices.length > 0) {
      // Check if it's currently blinking in any path
      for (let i = 0; i < pathIndices.length; i++) {
        const pathIdx = pathIndices[i];
        const blinkIdx = blinkIndices[pathIdx];

        if (blinkIdx !== -1 &&
            blinkIdx < paths[pathIdx].length &&
            paths[pathIdx][blinkIdx][0] === row &&
            paths[pathIdx][blinkIdx][1] === col) {
          return getPathBlinkColor(pathIdx); // Return blink color for this path
        }
      }

      // Not blinking, return the regular path color
      return getPathColor(pathIndices[0]);
    }

    // Default colors for non-path cells
    if (typeof value === 'object' && value.type === 3) {
      return 'blue'; // LED color
    }

    // In the cell rendering logic, add cases for flame and smoke sensors
    switch (value) {
      case 1: return 'black'; // Wall - brown
      case 2: return 'green'; // Exit - green
      case 4: return '#FF4500'; // Fire - red-orange
      case 7: return '#800000'; // Gas level 7 - dark maroon
      case 8: return '#A52A2A'; // Gas level 8 - medium maroon
      case 9: return '#CD5C5C'; // Gas level 9 - light maroon
      case 14: return '#4169E1'; // Flame sensor - blue
      case 15: return '#4169E1'; // Smoke sensor - blue
      default: return '#FFFFFF'; // Empty - white
    }
  };

  const getCellContent = (cellValue) => {
    switch (cellValue) {
      case 14: return '🔥'; // Flame sensor emoji
      case 15: return '💨'; // Smoke sensor emoji
      default: return null;
    }
  };

  return (
    <Stage 
      width={GRID_WIDTH} 
      height={GRID_HEIGHT} 
      onMouseDown={(e) => handleMouseDown(e, e.target.getStage())}
      onMouseMove={(e) => handleMouseMove(e, e.target.getStage())}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ backgroundColor: '#f8f9fa' }}
    >
      <Layer>
        {grid.map((row, y) =>
          row.map((cell, x) => (
            <React.Fragment key={`${y}-${x}`}>
              <Rect
                x={x * cellSize}
                y={y * cellSize}
                width={cellSize}
                height={cellSize}
                fill={getCellColor(cell, y, x)}
                stroke="gray"
              />
              {typeof cell === 'object' && cell.type === 3 && (
                <Text
                  x={x * cellSize + 2}
                  y={y * cellSize + 10}
                  text={cell.label.toString()}
                  fontSize={10}
                  fill="white"
                />
              )}
              {cell === 14 && (
                <Text
                  x={x * cellSize + cellSize / 2}
                  y={y * cellSize + cellSize / 2}
                  text="🔥"
                  fontSize={cellSize * 0.6}
                  fill="white"
                  align="center"
                  offsetX={cellSize * 0.3}
                  offsetY={cellSize * 0.3}
                />
              )}
              {cell === 15 && (
                <Text
                  x={x * cellSize + cellSize / 2}
                  y={y * cellSize + cellSize / 2}
                  text="💨"
                  fontSize={cellSize * 0.6}
                  fill="white"
                  align="center"
                  offsetX={cellSize * 0.3}
                  offsetY={cellSize * 0.3}
                />
              )}
            </React.Fragment>
          ))
        )}
      </Layer>
    </Stage>
  );
};

export default GridCanvas;
