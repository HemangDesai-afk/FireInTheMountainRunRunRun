import React, { useState, useEffect, useRef } from 'react';
import Header from './Header';
import Navbar from './Navbar';
import GridControls from './GridControls';
import ToolPanel from './ToolPanel';
import SimulationPanel from './SimulationPanel';
import GridCanvas from './GridCanvas';
import ActionButtons from './ActionButtons';
import AlgorithmPanel from './AlgorithmPanel';
import NotificationBar from './NotificationBar'; // Changed from DialogBox
import {
  startFireSpread,
  stopFireSpread,
  pauseFireSpread,
  resumeFireSpread,
  resetSimulation,
  runSimulation as runSimulationUtil
} from './SimulationUtils';
// Removed imports for FloorPlanDesigner.css and FloorPlanDesigner_New.css as styles will be handled by Tailwind

const FloorPlanDesigner = () => {
  const [gridWidth, setGridWidth] = useState(10);
  const [gridHeight, setGridHeight] = useState(10);
  const [inputGridWidth, setInputGridWidth] = useState(10);
  const [inputGridHeight, setInputGridHeight] = useState(10);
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
  const [fireSpreadInterval, setFireSpreadInterval] = useState(1); // Fire spread interval in seconds
  const [timer, setTimer] = useState(0); // Timer for simulation
  const [fireSpreadTimeout, setFireSpreadTimeout] = useState(null); // Timeout for fire spread
  const [gasSpreadMap, setGasSpreadMap] = useState([]); // Map to track gas spread levels
  const intervalIdRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedAlgorithms, setSelectedAlgorithms] = useState([]);
  const [isWideGrid, setIsWideGrid] = useState(false);

  // Notification state (renamed from dialog)
  const [notification, setNotification] = useState({
    isVisible: false,
    message: '',
    type: 'success' // 'success' or 'error'
  });

  const [fireCollisionNotification, setFireCollisionNotification] = useState(false);

  // Show notification helper function
  const showNotification = (message, type = 'success') => {
    setNotification({
      isVisible: true,
      message,
      type
    });
  };

  // Close notification helper function
  const closeNotification = () => {
    setNotification(prev => ({ ...prev, isVisible: false }));
  };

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

  const resizeGrid = () => {
    const newWidth = inputGridWidth;
    const newHeight = inputGridHeight;
    
    const newGrid = Array(newHeight).fill().map((_, rowIndex) => {
      return Array(newWidth).fill().map((_, colIndex) => {
        if (rowIndex < grid.length && colIndex < grid[0].length) {
          return grid[rowIndex][colIndex];
        }
        return 0;
      });
    });
    
    setGridWidth(newWidth);
    setGridHeight(newHeight);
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

  useEffect(() => {
    if (grid.length > 0 && grid[0].length > 0) {
      setGasSpreadMap(Array(grid.length).fill().map(() => Array(grid[0].length).fill(0)));
    }
  }, [grid.length, grid[0].length]);

  useEffect(() => {
    const checkCollision = () => {
      for (const path of paths) {
        for (const [row, col] of path) {
          if (grid[row][col] === 4 || [7, 8, 9].includes(gasSpreadMap[row][col])) { // Fire or gas collision
            setFireCollisionNotification(true);
            showNotification(
              'Fire or gas detected on a path! Recalculation needed.',
              'error'
            );
            handleTogglePause(); // Pause the simulation
            return;
          }
        }
      }
    };

    checkCollision();
  }, [grid, paths, gasSpreadMap]);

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
            setInputGridHeight(loadedGrid.length);
            setInputGridWidth(loadedGrid[0].length);
            setPaths([]);
            setBlinkIndices([]);
            setIsAnimating(false);
            setNextLedLabel(5000);
            setLedCount(0);
            showNotification('Floor plan loaded successfully!', 'success');
          } else {
            throw new Error('Invalid floor plan format');
          }
        } catch (error) {
          console.error('Error loading floor plan:', error);
          showNotification('Failed to load floor plan. Please ensure the file is a valid JSON.', 'error');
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
        showNotification('Please place all 4 LEDs or remove them all before switching tools', 'error');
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

  const handleStartFireSpread = () => {
    startFireSpread(
      grid,
      setGrid,
      setTimer,
      setGasSpreadMap,
      fireSpreadInterval,
      intervalIdRef,
      setFireSpreadTimeout
    );
    setIsPaused(false);
  };

  const handleStopFireSpread = () => {
    stopFireSpread(
      grid,
      setGrid,
      intervalIdRef,
      setFireSpreadTimeout,
      setTimer,
      setGasSpreadMap
    );
    setIsPaused(false);
  };

  const handleTogglePause = () => {
    if (isPaused) {
      // Resume the simulation
      resumeFireSpread(
        grid,
        setGrid,
        setTimer,
        setGasSpreadMap,
        fireSpreadInterval,
        intervalIdRef,
        setFireSpreadTimeout,
        timer
      );
      setIsPaused(false);
    } else {
      // Pause the simulation
      if (pauseFireSpread(intervalIdRef)) {
        setIsPaused(true);
      }
    }
  };

  const handleResetSimulation = () => {
    resetSimulation(
      setGrid,
      intervalIdRef,
      setFireSpreadTimeout,
      setTimer,
      setGasSpreadMap
    );
    setIsPaused(false);
  };

  const handleRunSimulation = async () => {
    await runSimulationUtil(
      grid,
      algorithmRoutes,
      selectedAlgorithm,
      selectedVariant,
      setPaths,
      handleStartFireSpread,
      showNotification // Pass the showNotification function
    );
  };

  const recalculatePaths = async () => {
    await runSimulationUtil(
      grid,
      algorithmRoutes,
      selectedAlgorithm,
      selectedVariant,
      setPaths,
      handleStartFireSpread,
      showNotification
    );
    setFireCollisionNotification(false);
  };

  useEffect(() => {
    return () => {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
      }
    };
  }, []);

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
    handleStopFireSpread();
    setIsPaused(false);
  };

  const checkGridWidth = () => {
    const screenWidth = window.innerWidth;
    const estimatedGridWidth = (gridWidth * CELL_SIZE) + 400; // Grid width + algorithm panel
    setIsWideGrid(estimatedGridWidth > screenWidth * 0.7); // If grid is > 80% of screen width
  };

  useEffect(() => {
    checkGridWidth();
    
    // Add resize event listener
    window.addEventListener('resize', checkGridWidth);
    
    // Cleanup
    return () => window.removeEventListener('resize', checkGridWidth);
  }, [gridWidth]);

  return (
    <div className="flex flex-col min-h-screen bg-gray-100 font-sans">
      {/* Header and Navbar Container */}
      <div className="bg-gray-800"> {/* Assuming Header and Navbar might have dark backgrounds */}
        <Header />
        <Navbar mode={mode} switchMode={switchMode} />
      </div>

      {/* Main Content Area */}
      <div 
        className={`flex flex-1 p-4 ${isWideGrid ? 'flex-col space-y-4 items-center' : 'flex-row space-x-4'}`}
      >
        {/* Left/Top Section: Grid, Algorithms, Actions */}
        <div 
          className={`flex flex-col space-y-4 ${isWideGrid ? 'w-full items-center' : 'w-3/5'}`} // Adjusted width proportions
          style={{ minWidth: isWideGrid ? '100%' : `${(gridWidth * CELL_SIZE) + (2 * 16) + 250 + 20}px` }} // p-4 on parent, algo panel width, space
        >
          <div className={`flex ${isWideGrid ? 'flex-col items-center space-y-4' : 'flex-row space-x-4'}`}>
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
              gasSpreadMap={gasSpreadMap}
            />
            {/* AlgorithmPanel can be wide, ensure it doesn't overflow excessively or stacks appropriately */}
            <div className={isWideGrid ? 'w-full max-w-md' : 'w-auto'}> {/* Constrain width in wide mode */}
              <AlgorithmPanel
                algorithmRoutes={algorithmRoutes}
                selectedAlgorithms={selectedAlgorithms}
                setSelectedAlgorithms={setSelectedAlgorithms}
              />
            </div>
          </div>
          <ActionButtons
            exportFloorPlan={exportFloorPlan}
            resetGrid={resetGrid}
            loadFloorPlan={loadFloorPlan}
          />
        </div>

        {/* Right/Bottom Section: Controls, Tools/Simulation */}
        <div className={`flex flex-col space-y-4 ${isWideGrid ? 'w-full items-center' : 'w-2/5'}`}> {/* Adjusted width proportions */}
          <div className={`p-4 bg-white rounded-lg shadow ${isWideGrid ? 'w-full max-w-md' : ''}`}>
            <GridControls
              gridWidth={gridWidth}
              gridHeight={gridHeight}
              inputGridWidth={inputGridWidth}
              inputGridHeight={inputGridHeight}
              setInputGridWidth={setInputGridWidth}
              setInputGridHeight={setInputGridHeight}
              resizeGrid={resizeGrid}
            />
          </div>
          
          <div className={`p-4 bg-white rounded-lg shadow ${isWideGrid ? 'w-full max-w-md' : ''}`}>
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
                animationSpeed={animationSpeed}
                setAnimationSpeed={setAnimationSpeed}
                fireSpreadInterval={fireSpreadInterval}
                setFireSpreadInterval={setFireSpreadInterval}
                timer={timer}
                runSimulation={handleRunSimulation}
                stopFireSpread={handleStopFireSpread}
                isPaused={isPaused}
                togglePause={handleTogglePause}
                resetSimulation={handleResetSimulation}
              />
            )}
          </div>
        </div>
      </div>

      {/* Notification Bar - Positioned at the bottom of the viewport */}
      <NotificationBar
        isVisible={notification.isVisible}
        message={notification.message}
        type={notification.type}
        onClose={closeNotification}
      >
        {fireCollisionNotification && (
          <button 
            onClick={recalculatePaths} 
            // Added Tailwind classes for the recalculate button
            className="mt-2 px-3 py-1.5 bg-yellow-500 text-white text-xs font-semibold rounded-md hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-75"
          >
            Recalculate Paths
          </button>
        )}
      </NotificationBar>
    </div>
  );
};

export default FloorPlanDesigner;