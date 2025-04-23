import React, { useState, useEffect } from 'react';
import './FloorPlanDesigner.css';
import Header from './Header';
import Navbar from './Navbar';
import GridControls from './GridControls';
import ToolPanel from './ToolPanel';
import SimulationPanel from './SimulationPanel';
import GridCanvas from './GridCanvas';
import ActionButtons from './ActionButtons';

const FloorPlanDesigner = () => {
  const [gridWidth, setGridWidth] = useState(10);
  const [gridHeight, setGridHeight] = useState(10);
  const [grid, setGrid] = useState(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0)));
  const [tool, setTool] = useState('wall');
  const [isDrawing, setIsDrawing] = useState(false);
  const [nextLedLabel, setNextLedLabel] = useState(5000);
  const [ledCount, setLedCount] = useState(0);
  const [mode, setMode] = useState('plan');
  const [paths, setPaths] = useState([]);
  const [blinkIndices, setBlinkIndices] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(500);
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('A*');
  const [selectedVariant, setSelectedVariant] = useState('Plain');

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
    const newGrid = grid.map((r) => [...r]);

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
    setBlinkIndices(paths.map(() => -1));
    setIsAnimating(paths.length > 0);
  }, [paths]);

  const handleMouseDown = (e, stage) => {
    const pointerPos = stage.getPointerPosition();
    const x = Math.floor(pointerPos.x / CELL_SIZE);
    const y = Math.floor(pointerPos.y / CELL_SIZE);

    if (x >= 0 && x < grid[0].length && y >= 0 && y < grid.length) {
      handleCellChange(y, x);
      setIsDrawing(true);
    }
  };

  const handleMouseMove = (e, stage) => {
    if (!isDrawing) return;

    const pointerPos = stage.getPointerPosition();
    const x = Math.floor(pointerPos.x / CELL_SIZE);
    const y = Math.floor(pointerPos.y / CELL_SIZE);

    if (x >= 0 && x < grid[0].length && y >= 0 && y < grid.length) {
      if (tool === 'led') return;

      if ((tool === 'wall' && grid[y][x] !== 1) || (tool === 'exit' && grid[y][x] !== 2)) {
        const newGrid = grid.map((r) => [...r]);
        newGrid[y][x] = tool === 'wall' ? 1 : 2;
        setGrid(newGrid);
      }
    }
  };

  const handleMouseUp = () => setIsDrawing(false);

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

  const loadFloorPlan = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const loadedGrid = JSON.parse(e.target.result);
          if (Array.isArray(loadedGrid) && loadedGrid.every(row => Array.isArray(row))) {
            setGrid(loadedGrid);
            setGridHeight(loadedGrid.length);
            setGridWidth(loadedGrid[0].length);
            setPaths([]);
            setBlinkIndices([]);
            setIsAnimating(false);
            setNextLedLabel(5000);
            setLedCount(0);
            alert('Floor plan loaded successfully!');
          } else {
            throw new Error('Invalid floor plan format');
          }
        } catch (error) {
          console.error('Error loading floor plan:', error);
          alert('Failed to load floor plan. Please ensure the file is a valid JSON.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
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
      <Header />
      <Navbar mode={mode} switchMode={switchMode} />
      
      <div className="container centered">
        <div className="section">
          <div className="panel">
            <div className="card">
              <div className="card-content">
                <GridControls 
                  gridWidth={gridWidth}
                  gridHeight={gridHeight}
                  setGridWidth={setGridWidth}
                  setGridHeight={setGridHeight}
                  resizeGrid={resizeGrid}
                />
                
                {mode === 'plan' ? (
                  <ToolPanel 
                    mode={mode}
                    tool={tool}
                    handleToolChange={handleToolChange}
                    ledCount={ledCount}
                    nextLedLabel={nextLedLabel}
                    resetLedPlacement={resetLedPlacement}
                  />
                ) : (
                  <SimulationPanel 
                    tool={tool}
                    setTool={setTool}
                    algorithmRoutes={algorithmRoutes}
                    selectedAlgorithm={selectedAlgorithm}
                    setSelectedAlgorithm={setSelectedAlgorithm}
                    selectedVariant={selectedVariant}
                    setSelectedVariant={setSelectedVariant}
                    animationSpeed={animationSpeed}
                    setAnimationSpeed={setAnimationSpeed}
                    runSimulation={runSimulation}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="canvas-container">
            <GridCanvas 
              grid={grid}
              cellSize={CELL_SIZE}
              paths={paths}
              blinkIndices={blinkIndices}
              setBlinkIndices={setBlinkIndices}
              isAnimating={isAnimating}
              setIsAnimating={setIsAnimating}
              animationSpeed={animationSpeed}
              handleMouseDown={handleMouseDown}
              handleMouseMove={handleMouseMove}
              handleMouseUp={handleMouseUp}
            />
          </div>
        </div>

        <ActionButtons 
          exportFloorPlan={exportFloorPlan}
          resetGrid={resetGrid}
          loadFloorPlan={loadFloorPlan}
        />
      </div>
    </div>
  );
};

export default FloorPlanDesigner;