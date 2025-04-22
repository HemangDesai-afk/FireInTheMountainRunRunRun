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
  const [paths, setPaths] = useState([]); // Store multiple paths
  const [currentPathIndex, setCurrentPathIndex] = useState(0); // Track which path is being animated
  const [currentBlinkIndex, setCurrentBlinkIndex] = useState(-1); // For blinking animation
  const [isAnimating, setIsAnimating] = useState(false); // Track if animation is in progress
  const [animationSpeed, setAnimationSpeed] = useState(500); // Default speed: 500ms

  const CELL_SIZE = 30;
  const GRID_WIDTH = grid[0].length * CELL_SIZE;
  const GRID_HEIGHT = grid.length * CELL_SIZE;

  const resizeGrid = (newWidth, newHeight) => {
    const newGrid = Array(newHeight).fill().map((_, rowIndex) => {
      return Array(newWidth).fill().map((_, colIndex) => {
        if (rowIndex < grid.length && colIndex < grid[0].length) {
          return grid[rowIndex][colIndex];
        }
        return 0;
      });
    });
    setGrid(newGrid);
  };

  const handleCellChange = (row, col) => {
    const newGrid = grid.map((r, i) => [...r]);

    if (tool === 'wall') {
      newGrid[row][col] = newGrid[row][col] === 1 ? 0 : 1;
    } else if (tool === 'exit') {
      newGrid[row][col] = newGrid[row][col] === 2 ? 0 : 2;
    } else if (tool === 'led') {
      if (ledCount < 4) {
        if (typeof newGrid[row][col] === 'object' && newGrid[row][col].type === 3) {
          newGrid[row][col] = 0;
          setNextLedLabel(nextLedLabel - 1);
          setLedCount(prevCount => prevCount - 1);
        } else {
          newGrid[row][col] = { type: 3, label: nextLedLabel };
          setNextLedLabel(nextLedLabel + 1);
          setLedCount(prevCount => prevCount + 1);
        }
      }
    } else if (tool === 'fire') {
      newGrid[row][col] = newGrid[row][col] === 4 ? 0 : 4;
    }

    setGrid(newGrid);
  };

  useEffect(() => {
    setCurrentPathIndex(0);
    setCurrentBlinkIndex(-1);
    setIsAnimating(false);

    if (paths.length > 0) {
      setIsAnimating(true);
    }
  }, [paths]);

  useEffect(() => {
    if (isAnimating && paths.length > 0 && currentPathIndex < paths.length) {
      const currentPath = paths[currentPathIndex];

      let index = 0;
      const interval = setInterval(() => {
        setCurrentBlinkIndex(index);
        index++;

        if (index >= currentPath.length) {
          clearInterval(interval);
          setCurrentBlinkIndex(-1);

          setTimeout(() => {
            if (currentPathIndex < paths.length - 1) {
              setCurrentPathIndex(prevIndex => prevIndex + 1);
            } else {
              setIsAnimating(false);
            }
          }, 1000);
        }
      }, animationSpeed);

      return () => clearInterval(interval);
    }
  }, [paths, currentPathIndex, isAnimating, animationSpeed]);

  const getCellColor = (value, row, col) => {
    const isInAnyPath = paths.some(path =>
      path.some(([r, c]) => r === row && c === col)
    );

    if (isAnimating && currentPathIndex < paths.length) {
      const currentPath = paths[currentPathIndex];
      const isInCurrentPath = currentPath.some(([r, c]) => r === row && c === col);

      if (isInCurrentPath && currentBlinkIndex !== -1 &&
          currentBlinkIndex < currentPath.length &&
          currentPath[currentBlinkIndex][0] === row &&
          currentPath[currentBlinkIndex][1] === col) {
        return 'darkblue';
      }

      if (isInCurrentPath) {
        return 'yellow';
      }

      if (isInAnyPath) {
        return 'lightyellow';
      }
    } else if (isInAnyPath) {
      return 'lightyellow';
    }

    if (typeof value === 'object' && value.type === 3) {
      return 'blue';
    }

    switch (value) {
      case 1: return 'black';
      case 2: return 'green';
      case 4: return 'red';
      default: return 'white';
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
        return;
      }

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
    if (tool === 'led' && newTool !== 'led') {
      if (ledCount === 0 || ledCount === 4) {
        setTool(newTool);
      } else {
        alert('Please place all 4 LEDs or remove them all before switching tools');
      }
    } else if (newTool === 'led') {
      setTool('led');
      setLedCount(0);
    } else {
      setTool(newTool);
    }
  };

  const selectLedTool = () => {
    handleToolChange('led');
  };

  const resetLedPlacement = () => {
    if (ledCount === 4) {
      setLedCount(0);
    }
  };

  const runSimulation = async () => {
    const hasFireCells = grid.some(row => row.some(cell => cell === 4));

    if (!hasFireCells) {
      alert('Please place at least one fire cell before running the simulation.');
      return;
    }

    try {
      const exportGrid = grid.map(row =>
        row.map(cell => {
          if (typeof cell === 'object' && cell.type === 3) {
            return { type: cell.type, label: cell.label };
          }
          return cell;
        })
      );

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

      if (result.result && Array.isArray(result.result)) {
        const allPaths = result.result
          .filter(item => item && Array.isArray(item.path))
          .map(item => item.path);

        setPaths(allPaths);

        if (allPaths.length === 0) {
          alert('No valid paths found in the simulation result.');
        } else {
          alert(`Simulation completed successfully! Found ${allPaths.length} path(s).`);
        }
      } else {
        alert('Unexpected response format from simulation.');
      }
    } catch (error) {
      console.error('Error running simulation:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    if (newMode === 'plan') {
      setTool('wall');
    } else {
      setTool('fire');
    }
  };

  const resetGrid = () => {
    setGrid(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0)));
    setPaths([]);
    setCurrentPathIndex(0);
    setCurrentBlinkIndex(-1);
    setIsAnimating(false);
    setNextLedLabel(5000);
    setLedCount(0);
  };

  return (
    <div className="floor-plan-designer">
      <header className="main-header">
        <h1>Floor Plan Designer</h1>
      </header>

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
                    <div className="tool-buttons">
                      <button 
                        onClick={() => setTool('fire')} 
                        className={`button rounded ${tool === 'fire' ? 'button-red' : 'button-outline-red'}`}
                      >
                        Fire
                      </button>
                      <button 
                        onClick={runSimulation}
                        className="button button-blue rounded"
                      >
                        Simulate
                      </button>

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
                            value={1100 - animationSpeed}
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