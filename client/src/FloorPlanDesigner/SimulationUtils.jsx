/**
 * Utility functions for fire evacuation simulation
 */

// Store original grid for reset functionality
let originalGrid = null;

/**
 * Calculates and updates the gas spread map around fire cells
 */
export const spreadFire = (grid, gasSpreadMap) => {
  const newSpreadMap = gasSpreadMap.map(row => [...row]);
  const newGrid = grid.map(row => [...row]); // Create a copy of the grid to track new fire cells
  let hasSpread = false; // Flag to track if fire has spread to new cells
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // Up, down, left, right
  
  // Step 1: Identify all fire cells
  const fireCells = [];
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid[i].length; j++) {
      if (grid[i][j] === 4) {
        fireCells.push([i, j]);
        newSpreadMap[i][j] = 4; // Mark fire in spread map
      }
    }
  }
  
  // Step 2: Process level 7 gas first (directly touching fire)
  // Check cells that are directly adjacent to fire
  const level7Cells = new Set(); // Use Set to avoid duplicates
  
  for (const [i, j] of fireCells) {
    for (const [di, dj] of directions) {
      const ni = i + di;
      const nj = j + dj;
      
      if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
          grid[ni][nj] !== 1 && grid[ni][nj] !== 4) { // Check it's not a wall or fire
        newSpreadMap[ni][nj] = 7;
        level7Cells.add(`${ni},${nj}`);
        
        // Convert level 7 gas to fire with 40% probability
        if (gasSpreadMap[ni][nj] === 7 && Math.random() < 0.4) {
          newGrid[ni][nj] = 4;
          newSpreadMap[ni][nj] = 4;
          fireCells.push([ni, nj]);
          hasSpread = true;
        }
      }
    }
  }
  
  // Step 3: Level 8 gas (one cell away from level 7)
  const level8Cells = new Set();
  
  // For each level 7 cell
  for (const cellKey of level7Cells) {
    const [i, j] = cellKey.split(',').map(Number);
    
    for (const [di, dj] of directions) {
      const ni = i + di;
      const nj = j + dj;
      
      // Check it's not already processed, not a wall, and not already level 7 or fire
      if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
          grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && 
          newSpreadMap[ni][nj] !== 7 && !level7Cells.has(`${ni},${nj}`)) {
        newSpreadMap[ni][nj] = 8;
        level8Cells.add(`${ni},${nj}`);
      }
    }
  }
  
  // Step 4: Level 9 gas (one cell away from level 8)
  const level9Cells = new Set();
  
  for (const cellKey of level8Cells) {
    const [i, j] = cellKey.split(',').map(Number);
    
    for (const [di, dj] of directions) {
      const ni = i + di;
      const nj = j + dj;
      
      if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
          grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && 
          newSpreadMap[ni][nj] !== 7 && newSpreadMap[ni][nj] !== 8 &&
          !level7Cells.has(`${ni},${nj}`) && !level8Cells.has(`${ni},${nj}`)) {
        newSpreadMap[ni][nj] = 9;
        level9Cells.add(`${ni},${nj}`);
      }
    }
  }
  
  return { spreadMap: newSpreadMap, updatedGrid: newGrid, hasSpread };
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
  setFireSpreadTimeout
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
      // Get spread calculation based on current state
      const { spreadMap, updatedGrid, hasSpread } = spreadFire(currentGrid, currentMap);
      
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
  currentTimer
) => {
  if (!intervalIdRef.current) {
    // Create a grid reference that will be updated as fire spreads
    let currentGrid = grid.map(row => [...row]);
    
    // Start new interval with current state
    const intervalId = setInterval(() => {
      // Update timer
      setTimer(prevTimer => prevTimer + 1);
      
      // Update gas spread map and grid
      setGasSpreadMap(currentMap => {
        const { spreadMap, updatedGrid, hasSpread } = spreadFire(currentGrid, currentMap);
        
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
  }
  return null;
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
  selectedAlgorithm,
  selectedVariant,
  setPaths,
  startFireSpreadFn
) => {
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
        startFireSpreadFn(); // Start fire spread after finding paths
      }
    } else {
      alert('Unexpected response format from simulation.');
    }
  } catch (error) {
    console.error('Error running simulation:', error);
    alert(`Error: ${error.message}`);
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
