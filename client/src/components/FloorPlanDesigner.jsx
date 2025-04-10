import React, { useState } from 'react';
import { Stage, Layer, Rect } from 'react-konva';

const FloorPlanDesigner = () => {
  const [gridWidth, setGridWidth] = useState(10);
  const [gridHeight, setGridHeight] = useState(10);
  const [grid, setGrid] = useState(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0)));
  const [tool, setTool] = useState('wall'); // 'wall' or 'exit'
  const [isDrawing, setIsDrawing] = useState(false);
  
  const CELL_SIZE = 30;
  const GRID_WIDTH = grid[0].length * CELL_SIZE;
  const GRID_HEIGHT = grid.length * CELL_SIZE;
  
  const resizeGrid = (newWidth, newHeight) => {
    // Create new grid with desired dimensions
    const newGrid = Array(newHeight).fill().map((_, rowIndex) => {
      return Array(newWidth).fill().map((_, colIndex) => {
        // Preserve existing cells when possible
        if (rowIndex < grid.length && colIndex < grid[0].length) {
          return grid[rowIndex][colIndex];
        }
        return 0; // Default to empty for new cells
      });
    });
    setGrid(newGrid);
  };

  const handleCellChange = (row, col) => {
    const newGrid = grid.map((r, i) => [...r]); // Create deep copy
    if (tool === 'wall') {
      newGrid[row][col] = newGrid[row][col] === 1 ? 0 : 1;
    } else if (tool === 'exit') {
      newGrid[row][col] = newGrid[row][col] === 2 ? 0 : 2;
    }
    setGrid(newGrid);
  };
  
  const getCellColor = (value) => {
    switch (value) {
      case 1: return 'black'; // wall
      case 2: return 'green'; // exit
      default: return 'white'; // empty
    }
  };
  
  const handleMouseDown = (e) => {
    const stage = e.target.getStage();
    const pointerPos = stage.getPointerPosition();
    const x = Math.floor(pointerPos.x / CELL_SIZE);
    const y = Math.floor(pointerPos.y / CELL_SIZE);
    
    if (x >= 0 && x < grid[0].length && y >= 0 && y < grid.length) {
      handleCellChange(y, x);
      setIsDrawing(true);
    }
  };
  
  const handleMouseMove = (e) => {
    if (!isDrawing) return;
    
    const stage = e.target.getStage();
    const pointerPos = stage.getPointerPosition();
    const x = Math.floor(pointerPos.x / CELL_SIZE);
    const y = Math.floor(pointerPos.y / CELL_SIZE);
    
    if (x >= 0 && x < grid[0].length && y >= 0 && y < grid.length) {
      // Don't modify if already changed to prevent unnecessary re-renders
      if ((tool === 'wall' && grid[y][x] !== 1) || (tool === 'exit' && grid[y][x] !== 2)) {
        const newGrid = grid.map((r, i) => [...r]);
        newGrid[y][x] = tool === 'wall' ? 1 : 2;
        setGrid(newGrid);
      }
    }
  };
  
  const handleMouseUp = () => {
    setIsDrawing(false);
  };
  
  const exportFloorPlan = () => {
    const floorPlan = JSON.stringify(grid);
    const blob = new Blob([floorPlan], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'floorPlan.json';
    link.click();
  };

  return (
    <div>
      <h1>Floor Plan Designer</h1>
      <div className="controls" style={{ marginBottom: 10 }}>
        <div className="grid-size-controls" style={{ marginBottom: 10 }}>
          <label style={{ marginRight: 10 }}>
            Width:
            <input
              type="number"
              min="1"
              value={gridWidth}
              onChange={(e) => setGridWidth(Math.max(1, parseInt(e.target.value) || 1))}
              style={{ marginLeft: 5, width: '50px' }}
            />
          </label>
          <label style={{ marginRight: 10 }}>
            Height:
            <input
              type="number"
              min="1"
              value={gridHeight}
              onChange={(e) => setGridHeight(Math.max(1, parseInt(e.target.value) || 1))}
              style={{ marginLeft: 5, width: '50px' }}
            />
          </label>
          <button onClick={() => resizeGrid(gridWidth, gridHeight)}>
            Apply Size
          </button>
        </div>
        <div className="toolbar">
          <button 
            onClick={() => setTool('wall')} 
            style={{ 
              backgroundColor: tool === 'wall' ? 'black' : 'white',
              color: tool === 'wall' ? 'white' : 'black',
              marginRight: 5 
            }}
          >
            Wall
          </button>
          <button 
            onClick={() => setTool('exit')} 
            style={{ 
              backgroundColor: tool === 'exit' ? 'green' : 'white',
              color: tool === 'exit' ? 'white' : 'black' 
            }}
          >
            Exit
          </button>
        </div>
      </div>
      <Stage 
        width={GRID_WIDTH} 
        height={GRID_HEIGHT} 
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <Layer>
          {grid.map((row, y) =>
            row.map((cell, x) => (
              <Rect
                key={`${y}-${x}`}
                x={x * CELL_SIZE}
                y={y * CELL_SIZE}
                width={CELL_SIZE}
                height={CELL_SIZE}
                fill={getCellColor(cell)}
                stroke="gray"
              />
            ))
          )}
        </Layer>
      </Stage>
      <button onClick={exportFloorPlan} style={{ marginTop: 10 }}>Export Floor Plan</button>
    </div>
  );
};

export default FloorPlanDesigner;