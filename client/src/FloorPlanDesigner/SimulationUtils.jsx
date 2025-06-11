/**
 * Utility functions for fire evacuation simulation
 */

// Store original grid for reset functionality
let originalGrid = null;

// Store LED colors globally
let currentLedColors = {};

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
const requestPathRecalculation = async (grid, gasSpreadMap, algorithmRoutes, selectedAlgorithms = [], ledClusters = []) => {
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
    
    // Process and select the shortest path for each LED cluster (same logic as main simulation)
    const pathsByClusterIndex = {};
    let allPaths = [];

    results.forEach(({ algorithm, variant, result }) => {
      if (result.result && Array.isArray(result.result)) {
        const algorithmPaths = result.result
          .filter(item => item && Array.isArray(item.path) && typeof item.length === 'number');
        
        if (algorithmPaths.length > 0) {
          // Group paths by their index (corresponding to LED cluster positions)
          algorithmPaths.forEach((pathData, index) => {
            if (index < ledClusters.length) { // Only consider paths that have corresponding LED clusters
              if (!pathsByClusterIndex[index]) {
                pathsByClusterIndex[index] = [];
              }
              pathsByClusterIndex[index].push({
                algorithm,
                variant,
                path: pathData.path,
                length: pathData.length
              });
            }
          });
          
          console.log(`🔹 ${algorithm} - ${variant}: Recalculated ${algorithmPaths.length} path(s)`);
        }
      }
    });

    // Select the shortest path for each LED cluster
    Object.keys(pathsByClusterIndex).forEach(clusterIndex => {
      const pathsForThisCluster = pathsByClusterIndex[clusterIndex];
      
      // Find the path with minimum length
      const shortestPath = pathsForThisCluster.reduce((shortest, current) => {
        return current.length < shortest.length ? current : shortest;
      });
      
      console.log(`🎯 Recalc Cluster ${clusterIndex}: Selected ${shortestPath.algorithm}-${shortestPath.variant} (length: ${shortestPath.length})`);
      allPaths.push(shortestPath.path);
    });

    // Recalculate LED colors with new paths
    if (allPaths.length > 0 && ledClusters.length > 0) {
      try {
        await controlLedColors(grid, allPaths, ledClusters);
        console.log('🔆 LED colors recalculated during path recalculation');
      } catch (error) {
        console.warn('⚠️ Failed to recalculate LED colors:', error.message);
      }
    }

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
  setFireSpreadInterval = null,
  ledClusters = [] // Add LED clusters parameter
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
      
      // Trigger path recalculation asynchronously with LED clusters
      if (setPaths && algorithmRoutes && Object.keys(algorithmRoutes).length > 0) {
        requestPathRecalculation(grid, newSpreadMap, algorithmRoutes, selectedAlgorithms, ledClusters)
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
  setFireSpreadInterval = null,
  ledClusters = [] // Add LED clusters parameter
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
        setFireSpreadInterval,
        ledClusters // Pass LED clusters to spreadFire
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
  setFireSpreadInterval = null,
  ledClusters = [] // Add LED clusters parameter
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
        setFireSpreadInterval,
        ledClusters // Pass LED clusters to spreadFire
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
  
  // Clear LED colors when resetting
  clearLedColors();
  
  // Clear the stored original grid
  originalGrid = null;
};

/**
 * Finds LED colors based on movement direction for LED clusters
 */
const findLedColors = (grid, selectedPaths, ledClusters) => {
  if (!selectedPaths || selectedPaths.length === 0 || !ledClusters || ledClusters.length === 0) {
    return [];
  }

  console.log('🔍 Finding LED colors for clusters:', ledClusters);
  console.log('🛤️ Using paths:', selectedPaths.length);

  // Find all LEDs in the grid
  const allLeds = {};
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < grid[i].length; j++) {
      if (typeof grid[i][j] === 'object' && grid[i][j].type === 3) {
        const ledLabel = grid[i][j].label;
        allLeds[ledLabel] = [i, j];
      }
    }
  }

  if (Object.keys(allLeds).length === 0) {
    return [];
  }

  const greenLeds = [];

  // Process each LED cluster and its corresponding path
  ledClusters.forEach((cluster, clusterIndex) => {
    const [baseId, startPosition] = cluster;
    const correspondingPath = selectedPaths[clusterIndex];
    
    if (!correspondingPath || correspondingPath.length < 2) {
      console.warn(`⚠️ No valid path for cluster ${baseId} at index ${clusterIndex}`);
      return;
    }

    console.log(`🔍 Processing cluster ${baseId} with path:`, correspondingPath.slice(0, 3));

    // Get the 4 LEDs for this cluster (baseId, baseId+1, baseId+2, baseId+3)
    const clusterLeds = {};
    for (let i = 0; i < 4; i++) {
      const ledId = baseId + i;
      if (allLeds[ledId]) {
        clusterLeds[ledId] = allLeds[ledId];
      }
    }

    // Only process if we have all 4 LEDs for this cluster
    if (Object.keys(clusterLeds).length === 4) {
      // Calculate distances from path[0] to each LED in this cluster
      const distances = [];
      for (const [ledId, location] of Object.entries(clusterLeds)) {
        const dist = Math.sqrt(
          Math.pow(correspondingPath[0][0] - location[0], 2) + 
          Math.pow(correspondingPath[0][1] - location[1], 2)
        );
        distances.push([parseInt(ledId), dist]);
      }

      // Calculate distances from path[1] to each LED in this cluster
      const nextDistances = [];
      for (const [ledId, location] of Object.entries(clusterLeds)) {
        const dist = Math.sqrt(
          Math.pow(correspondingPath[1][0] - location[0], 2) + 
          Math.pow(correspondingPath[1][1] - location[1], 2)
        );
        nextDistances.push([parseInt(ledId), dist]);
      }

      console.log(`Cluster ${baseId} distances:`, { distances, nextDistances });

      // Find LEDs where the distance is decreasing (moving towards the LED)
      for (let i = 0; i < distances.length; i++) {
        const [ledId] = distances[i];
        const currentDist = distances[i][1];
        const nextDist = nextDistances.find(([id]) => id === ledId)[1];
        
        if (nextDist < currentDist) {
          greenLeds.push(ledId);
        }
      }

      console.log(`Cluster ${baseId} green LEDs:`, 
        greenLeds.filter(led => baseId <= led && led < baseId + 4)
      );
    } else {
      console.warn(`⚠️ Incomplete LED cluster ${baseId} - found ${Object.keys(clusterLeds).length}/4 LEDs`);
    }
  });

  console.log('🟢 All green LEDs:', greenLeds);
  return greenLeds;
};

/**
 * Controls LED colors based on current grid state, selected paths, and LED clusters
 */
export const controlLedColors = async (grid, selectedPaths, ledClusters) => {
  try {
    if (!selectedPaths || selectedPaths.length === 0) {
      console.warn('No paths available for LED control');
      return;
    }

    if (!ledClusters || ledClusters.length === 0) {
      console.warn('No LED clusters available for LED control');
      return;
    }

    console.log('🔆 Controlling LED colors for', selectedPaths.length, 'paths and', ledClusters.length, 'clusters');

    // Find which LEDs should be green based on movement direction
    const greenLeds = findLedColors(grid, selectedPaths, ledClusters);

    // Find all LEDs in the grid to determine which should be red
    const allLeds = [];
    for (let i = 0; i < grid.length; i++) {
      for (let j = 0; j < grid[i].length; j++) {
        if (typeof grid[i][j] === 'object' && grid[i][j].type === 3) {
          const ledLabel = grid[i][j].label;
          if (ledLabel >= 5000) {
            allLeds.push(ledLabel);
          }
        }
      }
    }

    // Create LED color mapping
    const ledColors = {};
    allLeds.forEach(ledLabel => {
      ledColors[ledLabel] = greenLeds.includes(ledLabel) ? 'green' : 'red';
    });

    // Store LED colors globally for grid display
    currentLedColors = { ...ledColors };

    console.log('🔆 LED color mapping:', ledColors);

    // Send LED control command to backend
    const response = await fetch('http://localhost:8000/led-control', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        led_colors: ledColors
      }),
    });

    if (!response.ok) {
      throw new Error(`LED control request failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('✅ LED control response:', result);
    return result;
    
  } catch (error) {
    console.error('❌ Error controlling LED colors:', error);
    throw error;
  }
};

/**
 * Gets the current LED color for a specific LED label
 */
export const getLedColor = (ledLabel) => {
  return currentLedColors[ledLabel] || 'blue'; // Default to blue if no color set
};

/**
 * Clears all LED colors (resets to default)
 */
export const clearLedColors = () => {
  currentLedColors = {};
};

/**
 * Fetches LED cluster starting positions from the backend
 */
export const getLedStartingPositions = async (grid) => {
  try {
    console.log('🔍 Fetching LED starting positions from backend');
    
    const response = await fetch('http://localhost:8000/led-clusters', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(grid),
    });

    if (!response.ok) {
      throw new Error(`LED clusters request failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('✅ LED clusters response:', result);
    
    if (result.error) {
      console.warn('⚠️ LED clusters warning:', result.error);
      return [];
    }
    
    return result.clusters || [];
    
  } catch (error) {
    console.error('❌ Error fetching LED starting positions:', error);
    throw error;
  }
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
  startFireSpreadFn,
  showNotification,
  selectedAlgorithms = [],
  gasSpreadMap = null
) => {
  const hasFireCells = grid.some(row => row.some(cell => cell === 4));

  if (!hasFireCells) {
    showNotification('Please place at least one fire cell before running the simulation.', 'error');
    return;
  }

  try {
    // Step 1: Get LED starting positions from backend
    let ledClusters = [];
    try {
      ledClusters = await getLedStartingPositions(grid);
      console.log('🎯 Step 1 - LED clusters fetched:', ledClusters);
      
      if (ledClusters.length === 0) {
        showNotification('Warning: No LED clusters found. Please place LEDs in groups of 4.', 'warning');
        return;
      }
    } catch (error) {
      console.warn('⚠️ Failed to get LED clusters:', error.message);
      showNotification('Error: Could not determine LED positions', 'error');
      return;
    }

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

    console.log(`🚀 Step 2 - Running ${algorithmsToRun.length} algorithm(s)...`);
    console.log('Selected algorithms:', algorithmsToRun.map(a => `${a.algorithm} - ${a.variant}`).join(', '));
    
    // Step 2: Make parallel requests for all algorithms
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
    console.log('Step 2 complete - All simulation results received');

    // Step 3: Pick the best path among all algorithms for each LED cluster
    let allPaths = [];
    let successCount = 0;

    // Group paths by LED cluster index (each cluster gets paths from different algorithms)
    const pathsByClusterIndex = {};

    results.forEach(({ algorithm, variant, result }) => {
      if (result.result && Array.isArray(result.result)) {
        const algorithmPaths = result.result
          .filter(item => item && Array.isArray(item.path) && typeof item.length === 'number');
        
        if (algorithmPaths.length > 0) {
          successCount++;
          
          // Group paths by their index (corresponding to LED cluster positions)
          algorithmPaths.forEach((pathData, index) => {
            if (index < ledClusters.length) { // Only consider paths that have corresponding LED clusters
              if (!pathsByClusterIndex[index]) {
                pathsByClusterIndex[index] = [];
              }
              pathsByClusterIndex[index].push({
                algorithm,
                variant,
                path: pathData.path,
                length: pathData.length,
                clusterInfo: ledClusters[index]
              });
            }
          });
          
          console.log(`🔹 ${algorithm} - ${variant}: Found ${algorithmPaths.length} path(s)`);
        } else {
          console.log(`❌ ${algorithm} - ${variant}: No valid paths found`);
        }
      }
    });

    // Step 3: Select the shortest path for each LED cluster
    console.log('🎯 Step 3 - Selecting best paths for each LED cluster...');
    Object.keys(pathsByClusterIndex).forEach(clusterIndex => {
      const pathsForThisCluster = pathsByClusterIndex[clusterIndex];
      
      // Find the path with minimum length
      const shortestPath = pathsForThisCluster.reduce((shortest, current) => {
        return current.length < shortest.length ? current : shortest;
      });
      
      const clusterInfo = ledClusters[clusterIndex];
      console.log(`🎯 Cluster ${clusterIndex} (${clusterInfo[0]}): Selected ${shortestPath.algorithm}-${shortestPath.variant} (length: ${shortestPath.length})`);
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
      
      // Step 4: Calculate LED lighting for each corresponding cluster and display colors
      console.log('🔆 Step 4 - Calculating LED colors for each cluster...');
      if (allPaths.length > 0) {
        try {
          await controlLedColors(grid, allPaths, ledClusters);
          console.log('🔆 LED colors set based on optimal paths and clusters');
        } catch (error) {
          console.warn('⚠️ Failed to set LED colors:', error.message);
        }
      }
      
      startFireSpreadFn(); // Start fire spread after finding paths and setting LEDs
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
