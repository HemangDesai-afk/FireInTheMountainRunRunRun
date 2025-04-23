/**
 * Utility functions for fire evacuation simulation
 */

/**
 * Calculates and updates the gas spread map around fire cells
 */
export const spreadFire = (grid, gasSpreadMap) => {
  const newSpreadMap = gasSpreadMap.map(row => [...row]);
  
  // Identify all fire cells
  const fireCells = [];
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid[i].length; j++) {
      if (grid[i][j] === 4) {
        fireCells.push([i, j]);
        newSpreadMap[i][j] = 4;
      }
    }
  }
  
  // Spread gas from fire cells (level 3 - closest to fire)
  const level3 = [];
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // Up, down, left, right
  
  for (const [i, j] of fireCells) {
    for (const [di, dj] of directions) {
      const ni = i + di;
      const nj = j + dj;
      
      // Check bounds and that it's not a wall or fire
      if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
          grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && newSpreadMap[ni][nj] < 3) {
        newSpreadMap[ni][nj] = 3; // Level 3 (closest to fire)
        level3.push([ni, nj]);
      }
    }
  }
  
  // Spread to level 2 (medium distance)
  const level2 = [];
  for (const [i, j] of level3) {
    for (const [di, dj] of directions) {
      const ni = i + di;
      const nj = j + dj;
      
      if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
          grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && newSpreadMap[ni][nj] < 2) {
        newSpreadMap[ni][nj] = 2; // Level 2
        level2.push([ni, nj]);
      }
    }
  }
  
  // Spread to level 1 (furthest from fire)
  for (const [i, j] of level2) {
    for (const [di, dj] of directions) {
      const ni = i + di;
      const nj = j + dj;
      
      if (ni >= 0 && ni < grid.length && nj >= 0 && nj < grid[0].length && 
          grid[ni][nj] !== 1 && grid[ni][nj] !== 4 && newSpreadMap[ni][nj] < 1) {
        newSpreadMap[ni][nj] = 1; // Level 1 (lightest)
      }
    }
  }
  
  return newSpreadMap;
};

/**
 * Starts the fire spread simulation
 */
export const startFireSpread = (
  grid, 
  setTimer, 
  setGasSpreadMap, 
  fireSpreadInterval, 
  intervalIdRef, 
  setFireSpreadTimeout
) => {
  if (intervalIdRef.current) {
    clearInterval(intervalIdRef.current);
  }
  
  // Reset timer and spread map
  setTimer(0);
  setGasSpreadMap(Array(grid.length).fill().map(() => Array(grid[0].length).fill(0)));
  
  // Start new interval
  const intervalId = setInterval(() => {
    setTimer(prevTimer => {
      const newTimer = prevTimer + 1;
      setGasSpreadMap(currentMap => spreadFire(grid, currentMap));
      return newTimer;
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
    case 3: return '#800000'; // Dark maroon (closest to fire)
    case 2: return '#A52A2A'; // Medium maroon
    case 1: return '#CD5C5C'; // Light maroon (furthest from fire)
    default: return null; // No spread
  }
};
