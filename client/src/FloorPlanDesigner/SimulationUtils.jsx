/**
 * Utility functions for fire evacuation simulation
 */

// Store original grid for reset functionality
let originalGrid = null;

/**
 * Detects if gas spread overlaps with evacuation paths
 */
const detectGasPathOverlap = (gasSpreadMap, paths) => {
  if (!paths || paths.length === 0) return false;
  
  for (const path of paths) {
    for (const [row, col] of path) {
      if (gasSpreadMap[row] && gasSpreadMap[row][col] && 
          (gasSpreadMap[row][col] === 7 || gasSpreadMap[row][col] === 8 || gasSpreadMap[row][col] === 9)) {
        return true;
      }
    }
  }
  return false;
};

/**
 * Sends grid to backend for path recalculation
 */
const requestPathRecalculation = async (grid, gasSpreadMap, algorithmRoutes, selectedAlgorithms = []) => {
  try {
    console.log('🔄 Requesting path recalculation due to gas-path overlap');
    console.log('📊 Current gas spread map:', gasSpreadMap);
    
    // Create combined grid with gas spread information while preserving LEDs
    const combinedGrid = grid.map((row, i) =>
      row.map((cell, j) => {
        // First, check if this is an LED from the original canvas grid
        if (typeof cell === 'object' && cell.type === 3) {
          return { type: cell.type, label: cell.label }; // Preserve LED
        }
        
        // Then check if there's gas spread at this position
        if (gasSpreadMap[i] && gasSpreadMap[i][j] && gasSpreadMap[i][j] > 0 && gasSpreadMap[i][j] !== 4) {
          return gasSpreadMap[i][j]; // Use gas spread level
        }
        
        // Otherwise, use the original cell value
        return cell;
      })
    );

    console.log('🔧 Combined grid with preserved LEDs and gas spread:', combinedGrid);

    // Use default algorithms if none specified
    const algorithmsToRun = selectedAlgorithms.length > 0 
      ? selectedAlgorithms 
      : [{ algorithm: 'dijkstra', variant: 'standard' }];

    console.log('🚀 Recalculating paths for algorithms:', algorithmsToRun.map(a => `${a.algorithm} - ${a.variant}`).join(', '));
    
    // Make parallel requests for all algorithms
    const requestPromises = algorithmsToRun.map(async ({ algorithm, variant }) => {
      const routeUrl = algorithmRoutes[algorithm][variant];
      console.log(`📍 RECALCULATION REQUEST: ${algorithm} - ${variant} => ${routeUrl}`);
      
      const response = await fetch(routeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(combinedGrid),
      });

      if (!response.ok) {
        throw new Error(`Failed to recalculate ${algorithm} - ${variant} paths`);
      }

      const result = await response.json();
      console.log(`✅ Recalculation response received from: ${routeUrl}`);
      return {
        algorithm,
        variant,
        result
      };
    });

    const results = await Promise.all(requestPromises);
    
    // Process and combine all paths
    let allPaths = [];
    results.forEach(({ algorithm, variant, result }) => {
      if (result.result && Array.isArray(result.result)) {
        const algorithmPaths = result.result
          .filter(item => item && Array.isArray(item.path))
          .map(item => item.path);
        
        if (algorithmPaths.length > 0) {
          allPaths = [...allPaths, ...algorithmPaths];
          console.log(`🔹 ${algorithm} - ${variant}: Recalculated ${algorithmPaths.length} path(s)`);
        }
      }
    });

    return allPaths;
  } catch (error) {
    console.error('❌ Error during path recalculation:', error);
    return null;
  }
};

/**
 * Detects if smoke has hit a smoke sensor
 */
const detectSmokeHitsSensor = (grid, gasSpreadMap) => {
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid[i].length; j++) {
      // Check if there's a smoke sensor (15) and gas spread at the same position
      if (grid[i][j] === 15 && gasSpreadMap[i] && gasSpreadMap[i][j] && 
          [7, 8, 9].includes(gasSpreadMap[i][j])) {
        return { row: i, col: j, gasLevel: gasSpreadMap[i][j] };
      }
    }
  }
  return null;
};

/**
 * Calculates and updates the gas spread map around fire cells
 */
export const spreadFire = (
  grid, 
  gasSpreadMap, 
  paths = [], 
  algorithmRoutes = {}, 
  selectedAlgorithms = [], 
  setPaths = null,
  pauseSimulation = null,
  resumeSimulation = null,
  setFireSpreadInterval = null
) => {
  const newSpreadMap = gasSpreadMap.map(row => [...row]);
  const newGrid = grid.map(row => [...row]);
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // Up, down, left, right
  
  // Check if smoke hits a smoke sensor before processing spread
  const sensorHit = detectSmokeHitsSensor(grid, gasSpreadMap);
  if (sensorHit) {
    console.log(`🚨 Smoke detected by sensor at position (${sensorHit.row}, ${sensorHit.col})!`);
    console.log('⏸️ Pausing simulation for 5 seconds...');
    
    // Pause the simulation
    if (pauseSimulation) {
      pauseSimulation();
      
      // Resume after 5 seconds with slower spread
      setTimeout(() => {
        console.log('▶️ Resuming simulation with slower smoke spread...');
        
        // Slow down the fire spread interval (make it 2x slower)
        if (setFireSpreadInterval) {
          setFireSpreadInterval(prevInterval => prevInterval * 2);
        }
        
        resumeSimulation();
        
      }, 5000);
    }
  }
  
  // Step 1: Identify all fire cells (these stay constant)
  const fireCells = [];
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid[i].length; j++) {
      if (grid[i][j] === 4) {
        fireCells.push([i, j]);
        newSpreadMap[i][j] = 4; // Mark fire in spread map
      }
    }
  }
  
  // Check if this is the initial spread (no gas cells yet)
  const isInitialSpread = !gasSpreadMap.some(row => row.some(cell => cell === 7 || cell === 8 || cell === 9));
  
  if (isInitialSpread) {
    // Initial gas spread - create the first wave of gas cells
    
    // Level 7 - directly adjacent to fire
    const level7Cells = new Set();
    for (const [i, j] of fireCells) {
      for (const [di, dj] of directions) {
        const ni = i + di;
        const nj = j + dj;
        
        if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
            grid[ni][nj] !== 1 && grid[ni][nj] !== 4) { // Not a wall or fire
          newSpreadMap[ni][nj] = 7;
          level7Cells.add(`${ni},${nj}`);
        }
      }
    }
    
    // Level 8 - one cell away from level 7
    for (const cellKey of level7Cells) {
      const [i, j] = cellKey.split(',').map(Number);
      
      for (const [di, dj] of directions) {
        const ni = i + di;
        const nj = j + dj;
        
        if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
            grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && 
            newSpreadMap[ni][nj] !== 7) { // Not already level 7
          newSpreadMap[ni][nj] = 8;
        }
      }
    }
    
    // Level 9 - one cell away from level 8
    for (let i = 0; i < grid.length; i++) {
      for (let j = 0; j < grid[0].length; j++) {
        if (newSpreadMap[i][j] === 8) {
          for (const [di, dj] of directions) {
            const ni = i + di;
            const nj = j + dj;
            
            if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
                grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && 
                newSpreadMap[ni][nj] !== 7 && newSpreadMap[ni][nj] !== 8) {
              newSpreadMap[ni][nj] = 9;
            }
          }
        }
      }
    }
  } else {
    // Continuing gas spread - propagate the wave outward
    
    // Always ensure cells adjacent to fire are level 7
    for (const [i, j] of fireCells) {
      for (const [di, dj] of directions) {
        const ni = i + di;
        const nj = j + dj;
        
        if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
            grid[ni][nj] !== 1 && grid[ni][nj] !== 4) {
          newSpreadMap[ni][nj] = 7;
        }
      }
    }
    
    // Find cells that should be new level 9 (adjacent to current level 9 cells)
    const nextLevelCells = new Set();
    
    // First collect all current level 9 cells
    for (let i = 0; i < gasSpreadMap.length; i++) {
      for (let j = 0; j < gasSpreadMap[i].length; j++) {
        if (gasSpreadMap[i][j] === 9) {
          for (const [di, dj] of directions) {
            const ni = i + di;
            const nj = j + dj;
            
            if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
                grid[ni][nj] !== 1 && grid[ni][nj] !== 4 &&
                gasSpreadMap[ni][nj] === 0) { // Only spread to empty cells
              nextLevelCells.add(`${ni},${nj}`);
            }
          }
        }
      }
    }
    
    // Shift gas levels: 8 becomes 7, 9 becomes 8
    for (let i = 0; i < gasSpreadMap.length; i++) {
      for (let j = 0; j < gasSpreadMap[i].length; j++) {
        if (gasSpreadMap[i][j] === 8 && newSpreadMap[i][j] !== 7) { // Skip if already marked as 7 by fire adjacency
          newSpreadMap[i][j] = 7;
        } else if (gasSpreadMap[i][j] === 9) {
          newSpreadMap[i][j] = 8;
        }
      }
    }
    
    // Apply new level 9 cells
    for (const cellKey of nextLevelCells) {
      const [i, j] = cellKey.split(',').map(Number);
      newSpreadMap[i][j] = 9;
    }
  }
  
  // After calculating the new spread map, check for overlap
  const hasOverlap = detectGasPathOverlap(newSpreadMap, paths);
  
  if (hasOverlap) {
    console.log('🚨 Gas spread detected overlapping with evacuation paths!');
    console.log('📊 New spread map requiring recalculation:', newSpreadMap);
    
    // Check if any selected algorithms are NOT 'Plain' before recalculating
    const hasNonPlainAlgorithms = selectedAlgorithms.some(algo => 
      algo.variant && algo.variant.toLowerCase() !== 'plain'
    );
    
    if (hasNonPlainAlgorithms) {
      console.log('🔄 Non-plain algorithms detected - proceeding with path recalculation');
      
      // Trigger path recalculation asynchronously
      if (setPaths && algorithmRoutes && Object.keys(algorithmRoutes).length > 0) {
        requestPathRecalculation(grid, newSpreadMap, algorithmRoutes, selectedAlgorithms)
          .then(newPaths => {
            if (newPaths && newPaths.length > 0) {
              console.log('✅ Paths successfully recalculated:', newPaths.length, 'new paths found');
              setPaths(newPaths);
            } else {
              console.log('⚠️ No alternative paths found during recalculation');
            }
          })
          .catch(error => {
            console.error('❌ Failed to recalculate paths:', error);
          });
      }
    } else {
      console.log('🚫 Only plain algorithms selected - skipping path recalculation');
    }
  }
  
  return { spreadMap: newSpreadMap, updatedGrid: newGrid, hasSpread: false };
};

/**
 * Starts the fire spread simulation
 */
export const startFireSpread = (
  grid, 
  setGrid,
  setTimer, 
  setGasSpreadMap, 
  fireSpreadInterval, 
  intervalIdRef, 
  setFireSpreadTimeout,
  paths = [],
  algorithmRoutes = {},
  selectedAlgorithms = [],
  setPaths = null,
  pauseSimulation = null,
  resumeSimulation = null,
  setFireSpreadInterval = null
) => {
  // Store the original grid for reset functionality
  if (!originalGrid) {
    originalGrid = grid.map(row => [...row]);
  }

  if (intervalIdRef.current) {
    clearInterval(intervalIdRef.current);
  }
  
  // Reset timer and spread map
  setTimer(0);
  setGasSpreadMap(Array(grid.length).fill().map(() => Array(grid[0].length).fill(0)));
  
  // Keep a reference to the current grid that gets updated with each iteration
  let currentGrid = grid.map(row => [...row]);
  
  // Start new interval
  const intervalId = setInterval(() => {
    // Update timer
    setTimer(prevTimer => prevTimer + 1);
    
    // Get latest gas spread
    setGasSpreadMap(currentMap => {
      // Get spread calculation based on current state with overlap detection
      const { spreadMap, updatedGrid, hasSpread } = spreadFire(
        currentGrid, 
        currentMap, 
        paths, 
        algorithmRoutes, 
        selectedAlgorithms, 
        setPaths,
        pauseSimulation,
        resumeSimulation,
        setFireSpreadInterval
      );
      
      // Update the working grid reference if fire has spread
      if (hasSpread) {
        currentGrid = updatedGrid;
        setGrid(updatedGrid); // Update React state for grid
      }
      
      return spreadMap;
    });
  }, fireSpreadInterval * 1000);
  
  intervalIdRef.current = intervalId;
  setFireSpreadTimeout(intervalId);
  return intervalId;
};

/**
 * Pauses the fire spread simulation
 */
export const pauseFireSpread = (intervalIdRef) => {
  if (intervalIdRef.current) {
    clearInterval(intervalIdRef.current);
    intervalIdRef.current = null; // Clear the reference
    return true;
  }
  return false;
};

/**
 * Resumes the paused fire spread simulation
 */
export const resumeFireSpread = (
  grid,
  setGrid,
  setTimer,
  setGasSpreadMap,
  fireSpreadInterval,
  intervalIdRef,
  setFireSpreadTimeout,
  currentTimer,
  paths = [],
  algorithmRoutes = {},
  selectedAlgorithms = [],
  setPaths = null,
  pauseSimulation = null,
  resumeSimulation = null,
  setFireSpreadInterval = null
) => {
  // Clear any existing interval first
  if (intervalIdRef.current) {
    clearInterval(intervalIdRef.current);
    intervalIdRef.current = null;
  }

  // Create a grid reference that will be updated as fire spreads
  let currentGrid = grid.map(row => [...row]);
  
  // Start new interval with current state
  const intervalId = setInterval(() => {
    // Update timer
    setTimer(prevTimer => prevTimer + 1);
    
    // Update gas spread map and grid with overlap detection
    setGasSpreadMap(currentMap => {
      const { spreadMap, updatedGrid, hasSpread } = spreadFire(
        currentGrid, 
        currentMap, 
        paths, 
        algorithmRoutes, 
        selectedAlgorithms, 
        setPaths,
        pauseSimulation,
        resumeSimulation,
        setFireSpreadInterval
      );
      
      // Update our working copy if fire spread
      if (hasSpread) {
        currentGrid = updatedGrid;
        setGrid(updatedGrid); // Update React state for grid
      }
      
      return spreadMap;
    });
  }, fireSpreadInterval * 1000);
  
  intervalIdRef.current = intervalId;
  setFireSpreadTimeout(intervalId);
  return intervalId;
};

/**
 * Stops the fire spread simulation
 */
export const stopFireSpread = (
  grid,
  setGrid,
  intervalIdRef, 
  setFireSpreadTimeout, 
  setTimer, 
  setGasSpreadMap
) => {
  if (intervalIdRef.current) {
    clearInterval(intervalIdRef.current);
    intervalIdRef.current = null;
  }
  setFireSpreadTimeout(null);
  setTimer(0);
  setGasSpreadMap(Array(grid.length).fill().map(() => Array(grid[0].length).fill(0)));
};

/**
 * Resets the simulation to initial state
 */
export const resetSimulation = (
  setGrid,
  intervalIdRef,
  setFireSpreadTimeout,
  setTimer,
  setGasSpreadMap
) => {
  if (intervalIdRef.current) {
    clearInterval(intervalIdRef.current);
    intervalIdRef.current = null;
  }
  
  setFireSpreadTimeout(null);
  setTimer(0);
  
  if (originalGrid) {
    setGrid(originalGrid.map(row => [...row]));
    setGasSpreadMap(Array(originalGrid.length).fill().map(() => Array(originalGrid[0].length).fill(0)));
  }
  
  // Clear the stored original grid
  originalGrid = null;
};

/**
 * Runs the evacuation path simulation
 */
export const runSimulation = async (
  grid,
  algorithmRoutes,
  selectedAlgorithm, // Keep for backward compatibility
  selectedVariant, // Keep for backward compatibility
  setPaths,
  startFireSpreadFn,
  showNotification, // Renamed from showDialog
  selectedAlgorithms = [], // New parameter for multiple algorithms
  gasSpreadMap = null // Add gas spread map parameter
) => {
  const hasFireCells = grid.some(row => row.some(cell => cell === 4));

  if (!hasFireCells) {
    showNotification('Please place at least one fire cell before running the simulation.', 'error');
    return;
  }

  try {
    // Create combined grid with gas spread information while preserving LEDs
    const exportGrid = gasSpreadMap 
      ? grid.map((row, i) =>
          row.map((cell, j) => {
            // First, check if this is an LED from the original canvas grid
            if (typeof cell === 'object' && cell.type === 3) {
              return { type: cell.type, label: cell.label }; // Preserve LED
            }
            
            // Then check if there's gas spread at this position
            if (gasSpreadMap[i] && gasSpreadMap[i][j] && gasSpreadMap[i][j] > 0 && gasSpreadMap[i][j] !== 4) {
              return gasSpreadMap[i][j]; // Use gas spread level
            }
            
            // Otherwise, use the original cell value
            return cell;
          })
        )
      : grid.map(row =>
          row.map(cell => {
            if (typeof cell === 'object' && cell.type === 3) {
              return { type: cell.type, label: cell.label };
            }
            return cell;
          })
        );

    // Use the selectedAlgorithms array if provided and not empty, otherwise fall back to single algorithm
    const algorithmsToRun = selectedAlgorithms.length > 0 
      ? selectedAlgorithms 
      : [{ algorithm: selectedAlgorithm, variant: selectedVariant }];

    console.log(`Running ${algorithmsToRun.length} algorithm(s)...`);
    console.log('🚀 Selected algorithms:', algorithmsToRun.map(a => `${a.algorithm} - ${a.variant}`).join(', '));
    
    if (gasSpreadMap) {
      console.log('🌫️ Using gas spread map for path calculation');
      console.log('🔧 Export grid with preserved LEDs and gas spread:', exportGrid);
    }
    
    // Make parallel requests for all algorithms
    const requestPromises = algorithmsToRun.map(async ({ algorithm, variant }) => {
      const routeUrl = algorithmRoutes[algorithm][variant];
      console.log(`📍 API REQUEST: ${algorithm} - ${variant} => ${routeUrl}`);
      
      const response = await fetch(routeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(exportGrid),
      });

      if (!response.ok) {
        throw new Error(`Failed to run ${algorithm} - ${variant} simulation`);
      }

      const result = await response.json();
      console.log(`✅ Response received from: ${routeUrl}`);
      return {
        algorithm,
        variant,
        result
      };
    });

    // Wait for all requests to complete
    const results = await Promise.all(requestPromises);
    console.log('All simulation results:', results);

    // Process and select the shortest path for each LED position
    let allPaths = [];
    let successCount = 0;

    // Group paths by LED index (assuming each LED gets paths from different algorithms)
    const pathsByLedIndex = {};
    let currentLedIndex = 0;

    results.forEach(({ algorithm, variant, result }) => {
      if (result.result && Array.isArray(result.result)) {
        const algorithmPaths = result.result
          .filter(item => item && Array.isArray(item.path) && typeof item.length === 'number');
        
        if (algorithmPaths.length > 0) {
          successCount++;
          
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
          
          console.log(`🔹 ${algorithm} - ${variant}: Found ${algorithmPaths.length} path(s)`);
        } else {
          console.log(`❌ ${algorithm} - ${variant}: No valid paths found`);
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
      
      console.log(`🎯 LED ${ledIndex}: Selected ${shortestPath.algorithm}-${shortestPath.variant} (length: ${shortestPath.length})`);
      allPaths.push(shortestPath.path);
    });

    const totalPaths = allPaths.length;

    setPaths(allPaths);

    if (allPaths.length === 0) {
      showNotification('No valid paths found in any of the simulations.', 'error');
    } else {
      showNotification(
        `Simulation completed! ${successCount}/${algorithmsToRun.length} algorithms found paths. Selected ${totalPaths} shortest paths.`, 
        'success'
      );
      startFireSpreadFn(); // Start fire spread after finding paths
    }
  } catch (error) {
    console.error('Error running simulation:', error);
    showNotification(`Error: ${error.message}`, 'error');
  }
};

/**
 * Returns a color based on the fire gas spread level
 */
export const getGasSpreadColor = (spreadLevel) => {
  switch (spreadLevel) {
    case 7: return '#800000'; // Dark maroon (closest to fire)
    case 8: return '#A52A2A'; // Medium maroon
    case 9: return '#CD5C5C'; // Light maroon (furthest from fire)
    default: return null; // No spread
  }
};
