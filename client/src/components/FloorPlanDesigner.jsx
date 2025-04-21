import React, { useState, useEffect } from 'react';
import { Stage, Layer, Rect, Text } from 'react-konva';
import './FloorPlanDesigner.css';

const FloorPlanDesigner = () => {
  const [gridWidth, setGridWidth] = useState(10);
  const [gridHeight, setGridHeight] = useState(10);
  const [grid, setGrid] = useState(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0)));
  const [tool, setTool] = useState('wall'); // 'wall', 'exit', 'led', or 'fire'
  const [isDrawing, setIsDrawing] = useState(false);
  const [nextLedLabel, setNextLedLabel] = useState(5000);
  const [ledCount, setLedCount] = useState(0);
  const [mode, setMode] = useState('plan'); // 'plan' or 'simulate'
  const [path, setPath] = useState([]); // Store the path
  const [currentBlinkIndex, setCurrentBlinkIndex] = useState(-1); // For blinking animation
  const [animationSpeed, setAnimationSpeed] = useState(500); // Default speed: 500ms
  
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
    } else if (tool === 'led') {
      // Only allow LED placement if we haven't placed 4 already
      if (ledCount < 4) {
        // If cell already has an LED, remove it
        if (typeof newGrid[row][col] === 'object' && newGrid[row][col].type === 3) {
          newGrid[row][col] = 0;
          setNextLedLabel(nextLedLabel - 1);
          setLedCount(prevCount => prevCount - 1);
        } else {
          // Place a new LED
          newGrid[row][col] = { type: 3, label: nextLedLabel };
          setNextLedLabel(nextLedLabel + 1);
          setLedCount(prevCount => prevCount + 1);
        }
      }
    } else if (tool === 'fire') {
      newGrid[row][col] = newGrid[row][col] === 4 ? 0 : 4; // Use 4 instead of 3 to avoid conflict with LED
    }
    
    setGrid(newGrid);
  };
  
  useEffect(() => {
    if (path.length > 0) {
      let index = 0;
      const interval = setInterval(() => {
        setCurrentBlinkIndex(index);
        index++;
        if (index >= path.length) {
          clearInterval(interval);
          setCurrentBlinkIndex(-1); // Reset after animation
        }
      }, animationSpeed); // Use the animation speed state variable
      return () => clearInterval(interval);
    }
  }, [path, animationSpeed]); // Add animationSpeed as a dependency

  const getCellColor = (value, row, col) => {
    if (path.some(([r, c]) => r === row && c === col)) {
      if (currentBlinkIndex !== -1 && path[currentBlinkIndex][0] === row && path[currentBlinkIndex][1] === col) {
        return 'darkblue'; // Blinking tile
      }
      return 'yellow'; // Highlighted path
    }
    if (typeof value === 'object' && value.type === 3) {
      return 'blue'; // LED color
    }
    switch (value) {
      case 1: return 'black'; // wall
      case 2: return 'green'; // exit
      case 4: return 'red'; // fire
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
      if (tool === 'led') {
        // For LEDs, we handle in mouseDown only to control the count precisely
        return;
      }
      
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
    // Convert grid with objects to a simpler format for export
    const exportGrid = grid.map(row => 
      row.map(cell => {
        if (typeof cell === 'object' && cell.type === 3) {
          return { type: cell.type, label: cell.label };
        }
        return cell;
      })
    );
    
    const floorPlan = JSON.stringify(exportGrid);
    const blob = new Blob([floorPlan], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'floorPlan.json';
    link.click();
  };
  
  const handleToolChange = (newTool) => {
    // If currently in LED mode, only allow switching if placed 0 or 4 LEDs
    if (tool === 'led' && newTool !== 'led') {
      if (ledCount === 0 || ledCount === 4) {
        setTool(newTool);
      } else {
        // Optionally show a message that they need to place all 4 LEDs
        alert('Please place all 4 LEDs or remove them all before switching tools');
      }
    } else if (newTool === 'led') {
      // Switching to LED mode
      setTool('led');
      setLedCount(0); // Reset LED count when selecting the tool
    } else {
      // Switching between non-LED tools
      setTool(newTool);
    }
  };
  
  // Replace selectLedTool with simpler implementation that uses handleToolChange
  const selectLedTool = () => {
    handleToolChange('led');
  };

  const resetLedPlacement = () => {
    if (ledCount === 4) {
      // All 4 LEDs placed, reset count for next batch
      setLedCount(0);
    }
  };

  const runSimulation = async () => {
    // Check if any fire has been placed
    const hasFireCells = grid.some(row => row.some(cell => cell === 4));
    
    if (!hasFireCells) {
      alert('Please place at least one fire cell before running the simulation.');
      return;
    }
    
    try {
      // Export grid for API request
      const exportGrid = grid.map(row => 
        row.map(cell => {
          if (typeof cell === 'object' && cell.type === 3) {
            return { type: cell.type, label: cell.label };
          }
          return cell;
        })
      );
      
      // Make POST request to backend
      const response = await fetch('http://localhost:8000/astar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(exportGrid),
      });
      
      if (!response.ok) {
        throw new Error('Failed to run simulation');
      }
      
      const result = await response.json();
      console.log('Simulation result:', result);

      if (result.result && result.result[0] && result.result[0].path) {
        setPath(result.result[0].path); // Set the path for visualization
      }
      
      alert('Simulation completed successfully!');
    } catch (error) {
      console.error('Error running simulation:', error);
      alert(`Error: ${error.message}`);
    }
  };
  
  const switchMode = (newMode) => {
    setMode(newMode);
    // Reset tool on mode switch
    if (newMode === 'plan') {
      setTool('wall');
    } else {
      setTool('fire');
    }
  };

  const resetGrid = () => {
    setGrid(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0))); // Clear the grid
    setPath([]); // Clear the path
    setCurrentBlinkIndex(-1); // Reset blinking animation
    setNextLedLabel(5000); // Reset LED labels
    setLedCount(0); // Reset LED count
  };

  return (
    <div className="floor-plan-designer">
      {/* Main Header */}
      <header className="main-header">
        <h1>Floor Plan Designer</h1>
      </header>
      
      {/* Navigation */}
      <nav className="navbar">
        <div className="container">
          <span className="navbar-title">Design Control Panel</span>
        </div>
      </nav>

      <div className="container centered">
        <div className="section">
          <div className="panel">
            <div className="card">
              <div className="card-content">
                <div className="form-row">
                  <label className="form-group">
                    <span className="form-label">Width:</span>
                    <input
                      type="number"
                      min="1"
                      value={gridWidth}
                      onChange={(e) => setGridWidth(Math.max(1, parseInt(e.target.value) || 1))}
                      className="form-input"
                    />
                  </label>
                  <label className="form-group">
                    <span className="form-label">Height:</span>
                    <input
                      type="number"
                      min="1"
                      value={gridHeight}
                      onChange={(e) => setGridHeight(Math.max(1, parseInt(e.target.value) || 1))}
                      className="form-input"
                    />
                  </label>
                  <button 
                    onClick={() => resizeGrid(gridWidth, gridHeight)}
                    className="button button-outline-blue rounded"
                  >
                    Apply Size
                  </button>
                </div>

                {/* Mode Tabs */}
                <div className="tabs-container">
                  <div className="tabs">
                    <button 
                      onClick={() => switchMode('plan')} 
                      className={`tab-button ${mode === 'plan' ? 'active' : ''}`}
                    >
                      Plan
                    </button>
                    <button 
                      onClick={() => switchMode('simulate')} 
                      className={`tab-button ${mode === 'simulate' ? 'active' : ''}`}
                    >
                      Simulate
                    </button>
                  </div>
                </div>

                <div className="tools-container">
                  {mode === 'plan' ? (
                    /* Plan mode tools */
                    <div className="tool-buttons">
                      <button 
                        onClick={() => handleToolChange('wall')} 
                        className={`button rounded ${tool === 'wall' ? 'button-gray' : 'button-outline-gray'}`}
                      >
                        Wall
                      </button>
                      <button 
                        onClick={() => handleToolChange('exit')} 
                        className={`button rounded ${tool === 'exit' ? 'button-green' : 'button-outline-green'}`}
                      >
                        Exit
                      </button>
                      <button 
                        onClick={() => handleToolChange('led')} 
                        className={`button rounded ${tool === 'led' ? 'button-blue' : 'button-outline-blue'}`}
                      >
                        LED
                      </button>
                    </div>
                  ) : (
                    /* Simulate mode tools */
                    <div className="tool-buttons">
                      <button 
                        onClick={() => setTool('fire')} 
                        className={`button rounded ${tool === 'fire' ? 'button-red' : 'button-outline-red'}`}
                      >
                        Fire
                      </button>
                      <button 
                        onClick={runSimulation} // Trigger simulation and path highlighting
                        className="button button-blue rounded"
                      >
                        Simulate
                      </button>
                      
                      {/* Animation speed slider */}
                      <div className="simulation-speed">
                        <label htmlFor="speed-slider" className="speed-label">
                          Simulation Speed:
                        </label>
                        <div className="slider-container">
                          <span>Slow</span>
                          <input
                            id="speed-slider"
                            type="range"
                            min="100"
                            max="1000"
                            step="100"
                            value={1100 - animationSpeed} // Invert value (low ms = fast)
                            onChange={(e) => setAnimationSpeed(1100 - parseInt(e.target.value))}
                            className="speed-slider"
                          />
                          <span>Fast</span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {tool === 'led' && (
                    <div className="led-info">
                      <span className="led-count">LEDs placed: {ledCount}/4</span>
                      {ledCount === 4 && (
                        <button onClick={resetLedPlacement} className="button small button-outline-blue">
                          Place Next Set
                        </button>
                      )}
                      <div className="led-label">
                        Current LED Label: {nextLedLabel}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="canvas-container">
            <Stage 
              width={GRID_WIDTH} 
              height={GRID_HEIGHT} 
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{ backgroundColor: '#f8f9fa' }}
            >
              <Layer>
                {grid.map((row, y) =>
                  row.map((cell, x) => (
                    <React.Fragment key={`${y}-${x}`}>
                      <Rect
                        x={x * CELL_SIZE}
                        y={y * CELL_SIZE}
                        width={CELL_SIZE}
                        height={CELL_SIZE}
                        fill={getCellColor(cell, y, x)}
                        stroke="gray"
                      />
                      {typeof cell === 'object' && cell.type === 3 && (
                        <Text
                          x={x * CELL_SIZE + 2}
                          y={y * CELL_SIZE + 10}
                          text={cell.label.toString()}
                          fontSize={10}
                          fill="white"
                        />
                      )}
                    </React.Fragment>
                  ))
                )}
              </Layer>
            </Stage>
          </div>
        </div>

        <div className="export-container">
          <button 
            onClick={exportFloorPlan} 
            className="export-button rounded"
          >
            Export Floor Plan
          </button>
          <button 
            onClick={resetGrid} 
            className="reset-button rounded"
          >
            Reset Grid
          </button>
        </div>
      </div>
    </div>
  );
};

export default FloorPlanDesigner;