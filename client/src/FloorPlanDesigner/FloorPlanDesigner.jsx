import React, { useState, useEffect, useRef } from 'react';
import './FloorPlanDesigner.css';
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
  runSimulation as runSimulationUtil,
  spreadFire,
  controlLedColors // Add this import
} from './SimulationUtils';
import './styles/FloorPlanDesigner_New.css'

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
  const [ledStartingPositions, setLedStartingPositions] = useState([]);
  const [ledColorUpdate, setLedColorUpdate] = useState(0); // Add this to trigger re-renders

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
    },
    'GBFS': {
      'Plain': 'http://localhost:8000/gbfs/plain',
      'Safest': 'http://localhost:8000/gbfs/safest',
      'Modified': 'http://localhost:8000/gbfs/modified'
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
    } else if (tool === 'flame') {
      newGrid[row][col] = newGrid[row][col] === 14 ? 0 : 14;
    } else if (tool === 'smoke') {
      newGrid[row][col] = newGrid[row][col] === 15 ? 0 : 15;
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
    const checkCollision = async () => {
      for (const path of paths) {
        for (const [row, col] of path) {
          if (grid[row][col] === 4 || [7, 8, 9].includes(gasSpreadMap[row][col])) {
            
            // Check if any selected algorithms are NOT 'Plain' before showing notification
            const hasNonPlainAlgorithms = selectedAlgorithms.some(algo => 
              algo.variant && algo.variant.toLowerCase() !== 'plain'
            );
            
            if (hasNonPlainAlgorithms) {
              setFireCollisionNotification(true);
              showNotification(
                'Fire or gas detected on a path! Recalculating automatically...',
                'warning'
              );
              handleTogglePause(); // Pause the simulation
              
              // Get the updated gas spread map from spreadFire function
              console.log("Automatically recalculating paths after collision...");
              console.table(grid);
              
              const { spreadMap: newSpreadMap } = spreadFire(
                grid,
                gasSpreadMap,
                paths,
                algorithmRoutes,
                selectedAlgorithms,
                setPaths,
                null,
                null,
                null,
                ledStartingPositions // Pass LED clusters
              );
              
              console.log('🔄 Non-plain algorithms detected - proceeding with collision-based path recalculation');
              
              // Automatically recalculate paths with the new spread map using same logic as SimulationUtils
              try {
                // Create combined grid with gas spread information while preserving LEDs
                const exportGrid = grid.map((row, i) =>
                  row.map((cell, j) => {
                    // First, check if this is an LED from the original canvas grid
                    if (typeof cell === 'object' && cell.type === 3) {
                      return { type: cell.type, label: cell.label }; // Preserve LED
                    }
                    
                    // Then check if there's gas spread at this position
                    if (newSpreadMap[i] && newSpreadMap[i][j] && newSpreadMap[i][j] > 0 && newSpreadMap[i][j] !== 4) {
                      return newSpreadMap[i][j]; // Use gas spread level
                    }
                    
                    // Otherwise, use the original cell value
                    return cell;
                  })
                );

                // Make parallel requests for all algorithms
                const requestPromises = selectedAlgorithms.map(async ({ algorithm, variant }) => {
                  const routeUrl = algorithmRoutes[algorithm][variant];
                  console.log(`📍 COLLISION RECALCULATION REQUEST: ${algorithm} - ${variant} => ${routeUrl}`);
                  
                  const response = await fetch(routeUrl, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(exportGrid),
                  });

                  if (!response.ok) {
                    throw new Error(`Failed to recalculate ${algorithm} - ${variant} paths`);
                  }

                  const result = await response.json();
                  console.log(`✅ Collision recalculation response received from: ${routeUrl}`);
                  return {
                    algorithm,
                    variant,
                    result
                  };
                });

                const results = await Promise.all(requestPromises);
                
                // Process and select the shortest path for each LED position (same logic as SimulationUtils)
                const pathsByLedIndex = {};
                let allPaths = [];

                results.forEach(({ algorithm, variant, result }) => {
                  if (result.result && Array.isArray(result.result)) {
                    const algorithmPaths = result.result
                      .filter(item => item && Array.isArray(item.path) && typeof item.length === 'number');
                    
                    if (algorithmPaths.length > 0) {
                      // Group paths by their index (corresponding to LED positions)
                      algorithmPaths.forEach((pathData, index) => {
                        if (!pathsByLedIndex[index]) {
                          pathsByLedIndex[index] = [];
                        }
                        pathsByLedIndex[index].push({
                          algorithm,
                          variant,
                          path: pathData.path,
                          length: pathData.length
                        });
                      });
                      
                      console.log(`🔹 ${algorithm} - ${variant}: Collision recalculated ${algorithmPaths.length} path(s)`);
                    }
                  }
                });

                // Select the shortest path for each LED position
                Object.keys(pathsByLedIndex).forEach(ledIndex => {
                  const pathsForThisLed = pathsByLedIndex[ledIndex];
                  
                  // Find the path with minimum length
                  const shortestPath = pathsForThisLed.reduce((shortest, current) => {
                    return current.length < shortest.length ? current : shortest;
                  });
                  
                  console.log(`🎯 Collision LED ${ledIndex}: Selected ${shortestPath.algorithm}-${shortestPath.variant} (length: ${shortestPath.length})`);
                  allPaths.push(shortestPath.path);
                });

                if (allPaths.length > 0) {
                  setPaths(allPaths);
                  
                  // Recalculate LED colors with new paths
                  try {
                    await controlLedColors(grid, allPaths, ledStartingPositions);
                    setLedColorUpdate(prev => prev + 1); // Trigger re-render
                    console.log('🔆 LED colors recalculated after collision');
                  } catch (error) {
                    console.warn('⚠️ Failed to recalculate LED colors:', error.message);
                  }
                  
                  showNotification(`Paths recalculated! Selected ${allPaths.length} shortest paths.`, 'success');
                } else {
                  console.log('⚠️ No alternative paths found during collision recalculation');
                  showNotification('No alternative paths found during recalculation', 'warning');
                }
                
              } catch (error) {
                console.error('❌ Error during collision-based path recalculation:', error);
                showNotification(`Recalculation error: ${error.message}`, 'error');
              }
              
              setFireCollisionNotification(false);
              
              // Resume the simulation after a short delay
              setTimeout(() => {
                if (isPaused) {
                  handleTogglePause(); // Resume the simulation
                  showNotification('Simulation resumed after collision handling', 'success');
                }
              }, 1000);
            } else {
              console.log('🚫 Only plain algorithms selected - collision detected but no recalculation needed');
              // For plain algorithms, just continue the simulation without showing notification
            }
            
            return;
          }
        }
      }
    };
    
    if (paths.length > 0 && grid.length > 0) {
      checkCollision();
    }
  }, [grid, paths, gasSpreadMap, selectedAlgorithms, algorithmRoutes, isPaused, ledStartingPositions]);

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
      setFireSpreadTimeout,
      paths,
      algorithmRoutes,
      selectedAlgorithms,
      setPaths,
      handleTogglePause, // Pass pause function
      handleTogglePause, // Pass resume function (same as toggle)
      setFireSpreadInterval, // Pass interval setter
      ledStartingPositions // Pass LED clusters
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
        timer,
        paths,
        algorithmRoutes,
        selectedAlgorithms,
        setPaths,
        () => setIsPaused(true), // Pass pause function
        () => setIsPaused(false), // Pass resume function
        setFireSpreadInterval, // Pass interval setter
        ledStartingPositions // Pass LED clusters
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
      showNotification,
      selectedAlgorithms,
      gasSpreadMap // Pass the current gas spread map
    );
  };

  // Add useEffect to update LED starting positions when grid changes
  useEffect(() => {
    const updateLedPositions = async () => {
      try {
        const { getLedStartingPositions } = await import('./SimulationUtils');
        const positions = await getLedStartingPositions(grid);
        setLedStartingPositions(positions);
        console.log('🎯 Updated LED starting positions:', positions);
      } catch (error) {
        console.warn('⚠️ Failed to update LED starting positions:', error.message);
        setLedStartingPositions([]);
      }
    };

    // Only update if grid has LEDs
    const hasLeds = grid.some(row => 
      row.some(cell => typeof cell === 'object' && cell.type === 3)
    );
    
    if (hasLeds) {
      updateLedPositions();
    } else {
      setLedStartingPositions([]);
    }
  }, [grid]);

  const recalculatePaths = async () => {
    console.log("Manual recalculation triggered...");

    // Get the updated gas spread map before recalculating
    const { spreadMap: newSpreadMap } = spreadFire(
      grid,
      gasSpreadMap,
      paths,
      algorithmRoutes,
      selectedAlgorithms,
      setPaths
    );

    // Use the same logic as the main runSimulation function
    await runSimulationUtil(
      grid,
      algorithmRoutes,
      selectedAlgorithm,
      selectedVariant,
      setPaths,
      handleStartFireSpread,
      showNotification,
      selectedAlgorithms,
      newSpreadMap // Pass the new spread map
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
    <>
    <div style={{display: 'flex'}}>
      <Header />
      <Navbar mode={mode} switchMode={switchMode} />
    </div>
    <div className="floor-plan-designer" style={{
      justifyContent: 'flex-start', 
      alignItems: 'flex-start', 
      backgroundColor:'white', 
      paddingTop: '2em',
      flexDirection: isWideGrid ? 'column' : 'row' // Change direction based on grid width
    }}>
      
      {/* Add the notification bar at the top of the container */}
      <NotificationBar 
        isVisible={notification.isVisible}
        message={notification.message}
        type={notification.type}
        onClose={closeNotification}
      >
        {fireCollisionNotification && (
          <button onClick={recalculatePaths} className="recalculate-button">
            Recalculate Paths
          </button>
        )}
      </NotificationBar>
      
      <div className="FloorPlanDesigner_GridSection" style={{ 
        minWidth: `${(gridWidth * CELL_SIZE) + 400}px`,
        width: isWideGrid ? '100%' : '55%' // Take full width in stacked layout
      }}>
          <div className="FloorPlanDesigner_GridCanvas">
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
              key={ledColorUpdate} // Force re-render when LED colors change
            />

            <AlgorithmPanel 
              algorithmRoutes={algorithmRoutes} 
              selectedAlgorithms={selectedAlgorithms} 
              setSelectedAlgorithms={setSelectedAlgorithms} 
            />
          </div>

          <ActionButtons 
          exportFloorPlan={exportFloorPlan}
          resetGrid={resetGrid}
          loadFloorPlan={loadFloorPlan}
          />
        </div>

        <div className="FloorPlanDesigner_OptionsPanel" style={{
          width: '40%', // Take full width in stacked layout
          margin: isWideGrid ? '1em auto' : '1em' // Center in stacked layout
        }}>
                <GridControls 
                  gridWidth={gridWidth}
                  gridHeight={gridHeight}
                  inputGridWidth={inputGridWidth}
                  inputGridHeight={inputGridHeight}
                  setInputGridWidth={setInputGridWidth}
                  setInputGridHeight={setInputGridHeight}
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
    </>
  );
};

export default FloorPlanDesigner;