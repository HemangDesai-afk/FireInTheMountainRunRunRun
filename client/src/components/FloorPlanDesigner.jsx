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
  const [blinkIndices, setBlinkIndices] = useState([]); // Track blink indices for all paths
  const [isAnimating, setIsAnimating] = useState(false); // Track if animation is in progress
  const [animationSpeed, setAnimationSpeed] = useState(500); // Default speed: 500ms
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('A*'); // Default algorithm
  const [selectedVariant, setSelectedVariant] = useState('Plain'); // Default variant

  // Define routes for different algorithm and variant combinations
  const algorithmRoutes = {
    'Dijkstras': {
      'Plain': 'http://localhost:8000/dijkstra/plain',
      'Safest': 'http://localhost:8000/dijkstra/safest',
      'Modified': 'http://localhost:8000/dijkstra/modified'
    },
    'A*': {
      'Plain': 'http://localhost:8000/astar/plain',
      'Safest': 'http://localhost:8000/astar/safest',
      'Modified': 'http://localhost:8000/astar/modified'
    },
    'ACO': {
      'Plain': 'http://localhost:8000/aco/plain',
      'Safest': 'http://localhost:8000/aco/safest',
      'Modified': 'http://localhost:8000/aco/modified'
    }
  };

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
    // Initialize blink indices when paths change
    setBlinkIndices(paths.map(() => -1));
    setIsAnimating(paths.length > 0);
  }, [paths]);

  useEffect(() => {
    if (isAnimating && paths.length > 0) {
      // Find the longest path length to determine when to stop animation
      const maxPathLength = Math.max(...paths.map(path => path.length));

      // Create a new array to track animation progress for all paths
      let indices = paths.map(() => 0);

      const interval = setInterval(() => {
        setBlinkIndices(prevIndices => {
          // Update indices for each path
          return indices.map((index, pathIdx) => {
            // If this path's animation is complete, keep it at -1
            if (index >= paths[pathIdx].length) {
              return -1;
            }
            return index;
          });
        });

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
  }, [paths, isAnimating, animationSpeed]);

  const getPathColor = (pathIndex) => {
    const colors = [
      '#FFD700', // Gold
      '#FF6347', // Tomato
      '#4169E1', // RoyalBlue
      '#32CD32', // LimeGreen
      '#9370DB', // MediumPurple
      '#FF69B4', // HotPink
      '#00CED1', // DarkTurquoise
      '#FFA500'  // Orange
    ];
    return colors[pathIndex % colors.length];
  };

  const getPathBlinkColor = (pathIndex) => {
    const blinkColors = [
      '#DAA520', // DarkGoldenrod
      '#CD5C5C', // IndianRed
      '#0000CD', // MediumBlue
      '#006400', // DarkGreen
      '#663399', // RebeccaPurple
      '#C71585', // MediumVioletRed
      '#008B8B', // DarkCyan
      '#B8860B'  // DarkGoldenrod
    ];
    return blinkColors[pathIndex % blinkColors.length];
  };

  const getCellColor = (value, row, col) => {
    // Check which paths contain this cell
    const pathIndices = [];
    paths.forEach((path, index) => {
      if (path.some(([r, c]) => r === row && c === col)) {
        pathIndices.push(index);
      }
    });

    if (pathIndices.length > 0) {
      // Cell is part of at least one path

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
      // If cell is part of multiple paths, use the first path's color
      return getPathColor(pathIndices[0]);
    }

    // Default colors for non-path cells remain the same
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

      // Use the selected algorithm and variant to determine the route
      const routeUrl = algorithmRoutes[selectedAlgorithm][selectedVariant];
      console.log(`Making request to: ${routeUrl}`);

      const response = await fetch(routeUrl, {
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
    setBlinkIndices([]);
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
                      
                      {/* Algorithm Selection */}
                      <div className="algorithm-selection" style={{ margin: '10px 0' }}>
                        <div className="selection-label">Algorithm:</div>
                        <div className="selection-buttons" style={{ display: 'flex', gap: '5px' }}>
                          {Object.keys(algorithmRoutes).map(algo => (
                            <button
                              key={algo}
                              onClick={() => setSelectedAlgorithm(algo)}
                              className={`button rounded ${selectedAlgorithm === algo ? 'button-blue' : 'button-outline-blue'}`}
                            >
                              {algo}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      {/* Variant Selection */}
                      <div className="variant-selection" style={{ margin: '10px 0' }}>
                        <div className="selection-label">Variant:</div>
                        <div className="selection-buttons" style={{ display: 'flex', gap: '5px' }}>
                          {['Plain', 'Safest', 'Modified'].map(variant => (
                            <button
                              key={variant}
                              onClick={() => setSelectedVariant(variant)}
                              className={`button rounded ${selectedVariant === variant ? 'button-green' : 'button-outline-green'}`}
                            >
                              {variant}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <button 
                        onClick={runSimulation}
                        className="button button-blue rounded"
                        style={{ marginTop: '10px' }}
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