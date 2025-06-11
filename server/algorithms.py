import heapq
import numpy as np
import random

def run_astar(grid, start=[0, 0]):
    """
    Implementation of A* algorithm pathfinding
    
    Args:
        grid: The grid representing the map
        start: The starting position as either a tuple or a list, default is [0, 0]
    """
    # Ensure start is a tuple
    start = tuple(start) if not isinstance(start, tuple) else start
    if not grid:
        return {"error": "Grid data is required"}
    
    # A* algorithm implementation
    # Directions: up, down, left, right
    DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]

    def heuristic(a, b):
        # Manhattan distance
        return abs(a[0] - b[0]) + abs(a[1] - b[1])
        
    rows, cols = len(grid), len(grid[0])
    
    # Find all fire exits (value 2)
    exits = [(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2]
    if not exits:
        return {"error": "No fire exits found in the grid"}

    def is_valid(r, c):
        # Check if position is within grid bounds and not a wall (1) or fire block (3)
        return 0 <= r < rows and 0 <= c < cols and grid[r][c] != 1 and grid[r][c] != 4

    # Use priority queue for A*
    open_set = []
    heapq.heappush(open_set, (0 + heuristic(start, exits[0]), 0, start, [start]))  # (f, g, current, path)
    
    visited = set()
    path = None

    while open_set:
        f, g, current, current_path = heapq.heappop(open_set)
        if current in visited:
            continue
        visited.add(current)

        # If we reach a fire exit
        if grid[current[0]][current[1]] == 2:
            path = current_path
            break

        for dr, dc in DIRS:
            nr, nc = current[0] + dr, current[1] + dc
            neighbor = (nr, nc)
            if is_valid(nr, nc) and neighbor not in visited:
                new_g = g + 1
                # Get closest exit for heuristic
                h = min(heuristic(neighbor, exit) for exit in exits)
                heapq.heappush(open_set, (new_g + h, new_g, neighbor, current_path + [neighbor]))
    
    if path is None:
        return {"error": "No path found to any fire exit"}
    
    # Convert the path to a list of lists for JSON serialization
    formatted_path = [list(point) for point in path]
    
    return {
        "path": formatted_path,
        "length": len(path) - 1
    }

def run_astar_safest(grid, start=[0, 0]):
    """
    Implementation of safest path A* algorithm
    """
    # Ensure start is a tuple
    start = tuple(start) if not isinstance(start, tuple) else start
    
    if not grid:
        return {"error": "Grid data is required"}
    
    # Create a danger heatmap based on fire and gas spread
    rows, cols = len(grid), len(grid[0])
    heatmap = [[0.1 for _ in range(cols)] for _ in range(rows)]
    
    # Assign danger levels based on cell types
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 4:  # Fire
                heatmap[r][c] = 1.0
            elif grid[r][c] == 7:  # High gas concentration
                heatmap[r][c] = 0.8
            elif grid[r][c] == 8:  # Medium gas concentration
                heatmap[r][c] = 0.6
            elif grid[r][c] == 9:  # Low gas concentration
                heatmap[r][c] = 0.4
            elif grid[r][c] == 1:  # Wall
                heatmap[r][c] = float('inf')

    # A* algorithm implementation with danger consideration
    # Directions: up, down, left, right
    DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]

    def heuristic(a, b):
        # Manhattan distance
        return abs(a[0] - b[0]) + abs(a[1] - b[1])
        
    rows, cols = len(grid), len(grid[0])
    
    # Find all fire exits (value 2)
    exits = [(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2]
    if not exits:
        return {"error": "No fire exits found in the grid"}

    def is_valid(r, c):
        return 0 <= r < rows and 0 <= c < cols and grid[r][c] not in (1, 3, 4, 7, 8, 9)

    # Use priority queue for A*
    open_set = []
    heapq.heappush(open_set, (0, 0, 0, start, [start]))  # (f, g, danger, current, path)
    
    visited = {}  # Store position -> danger level
    path = None

    while open_set:
        f, g, current_danger, current, current_path = heapq.heappop(open_set)
        
        # Skip if we've found a safer path to this position already
        if current in visited and visited[current] <= current_danger:
            continue
        visited[current] = current_danger

        # If we reach a fire exit
        if grid[current[0]][current[1]] == 2:
            path = current_path
            break

        for dr, dc in DIRS:
            nr, nc = current[0] + dr, current[1] + dc
            neighbor = (nr, nc)
            
            if is_valid(nr, nc):
                # Consider both distance and danger for the path cost
                step_danger = heatmap[nr][nc]
                new_danger = current_danger + step_danger
                
                # Only consider this path if it's safer or we haven't visited this position
                if neighbor not in visited or new_danger < visited[neighbor]:
                    new_g = g + 1
                    # Get closest exit for heuristic
                    h = min(heuristic(neighbor, exit) for exit in exits)
                    # Prioritize safety over distance
                    f_val = new_g + h + (new_danger * 10)  # Weight safety more heavily
                    heapq.heappush(open_set, (f_val, new_g, new_danger, neighbor, current_path + [neighbor]))
    
    if path is None:
        return {"error": "No safe path found to any fire exit"}
    
    # Convert the path to a list of lists for JSON serialization
    formatted_path = [list(point) for point in path]
    
    return {
        "path": formatted_path,
        "length": len(path) - 1,
        # "safety_score": 1.0 - visited[path[-1]]  # Normalized safety score
    }

def run_aco(grid, start=[0, 0], heatmap=None, n_ants=20, n_iterations=50, alpha=1, beta=3, evaporation=0.5, Q=100):
    """
    Implementation of Ant Colony Optimization algorithm pathfinding
    
    Args:
        grid: The grid representing the map
        start: The starting position as either a tuple or a list, default is [0, 0]
        heatmap: Heat/danger map for the grid
        n_ants: Number of ants in the simulation
        n_iterations: Number of iterations to run
        alpha: Pheromone importance factor
        beta: Heuristic importance factor
        evaporation: Pheromone evaporation rate
        Q: Pheromone deposit factor
    """
    # Ensure start is a tuple
    start = tuple(start) if not isinstance(start, tuple) else start
    
    if not grid:
        return {"error": "Grid data is required"}
    
    # If no heatmap is provided, create a simple one
    if heatmap is None:
        heatmap = [[0.1 for _ in range(len(grid[0]))] for _ in range(len(grid))]
    
    rows, cols = len(grid), len(grid[0])
    pheromone = np.ones((rows, cols))  # Initialize pheromone levels
    best_path = None
    best_path_cost = float('inf')

    # Helper function to get valid neighbors
    def get_neighbors(pos):
        r, c = pos
        directions = [(0, 1), (1, 0), (0, -1), (-1, 0)]  # Right, Down, Left, Up
        neighbors = []
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] != 1 and grid[nr][nc] != 3:
                neighbors.append((nr, nc))
        return neighbors

    # Helper function to calculate heuristic (1 / danger level)
    def heuristic(pos):
        r, c = pos
        danger = min(heatmap[r][c], 0.9)  # Cap danger to avoid division by very small values
        return 1 / (danger + 0.1)  # Add a small constant to avoid division by zero

    # Simulate ants
    for iteration in range(n_iterations):
        all_paths = []
        all_costs = []
        path_convergence = {}

        for _ in range(n_ants):
            path = [start]
            visited = set([start])
            current_pos = start
            path_cost = 0

            while grid[current_pos[0]][current_pos[1]] != 2:  # Stop if an exit is reached
                neighbors = [n for n in get_neighbors(current_pos) if n not in visited]
                if not neighbors:
                    break  # No valid moves, terminate this ant's path

                # Calculate probabilities for each neighbor
                probabilities = []
                for neighbor in neighbors:
                    r, c = neighbor
                    tau = pheromone[r][c] ** alpha
                    eta = heuristic(neighbor) ** beta
                    probabilities.append(tau * eta)

                # Normalize probabilities
                total = sum(probabilities)
                if total == 0:
                    break
                probabilities = [p / total for p in probabilities]

                # Choose the next position based on probabilities
                next_pos = random.choices(neighbors, weights=probabilities, k=1)[0]
                path.append(next_pos)
                visited.add(next_pos)
                path_cost += 1 + heatmap[next_pos[0]][next_pos[1]]
                current_pos = next_pos

                if grid[current_pos[0]][current_pos[1]] == 2:  # Exit reached
                    break

            # Store the path and its cost
            all_paths.append(path)
            all_costs.append(path_cost)

            # Update the best path if this one is better
            if grid[path[-1][0]][path[-1][1]] == 2 and path_cost < best_path_cost:
                best_path = path
                best_path_cost = path_cost

            # Track path convergence
            path_tuple = tuple(map(tuple, path))
            path_convergence[path_tuple] = path_convergence.get(path_tuple, 0) + 1
        
        # Early exit if many ants converge on the same path
        if path_convergence and max(path_convergence.values()) > n_ants * 0.8:
            break

        # Update pheromone levels
        pheromone *= (1 - evaporation)  # Evaporation
        for path, cost in zip(all_paths, all_costs):
            if grid[path[-1][0]][path[-1][1]] == 2:  # Only consider complete paths
                pheromone_deposit = Q / cost
                for r, c in path:
                    pheromone[r][c] += pheromone_deposit
    
    if best_path is None:
        return {"error": "No path found to any fire exit"}
    
    # Convert the path to a list of lists for JSON serialization
    formatted_path = [list(point) for point in best_path]
    
    return {
        "path": formatted_path,
        "length": len(best_path) - 1
    }
    
def run_aco_safest(grid, start=[0, 0], heatmap=None, n_ants=20, n_iterations=50, alpha=1, beta=3, evaporation=0.5, Q=100):
    """
    Implementation of Ant Colony Optimization algorithm pathfinding
    
    Args:
        grid: The grid representing the map
        start: The starting position as either a tuple or a list, default is [0, 0]
        heatmap: Heat/danger map for the grid
        n_ants: Number of ants in the simulation
        n_iterations: Number of iterations to run
        alpha: Pheromone importance factor
        beta: Heuristic importance factor
        evaporation: Pheromone evaporation rate
        Q: Pheromone deposit factor
    """
    # Ensure start is a tuple
    start = tuple(start) if not isinstance(start, tuple) else start
    
    if not grid:
        return {"error": "Grid data is required"}
    
    # If no heatmap is provided, create a simple one
    if heatmap is None:
        heatmap = [[0.1 for _ in range(len(grid[0]))] for _ in range(len(grid))]
    
    rows, cols = len(grid), len(grid[0])
    pheromone = np.ones((rows, cols))  # Initialize pheromone levels
    best_path = None
    best_path_cost = float('inf')

    # Helper function to get valid neighbors
    def get_neighbors(pos):
        r, c = pos
        directions = [(0, 1), (1, 0), (0, -1), (-1, 0)]  # Right, Down, Left, Up
        neighbors = []
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] not in (1, 3, 4, 7, 8, 9):
                neighbors.append((nr, nc))
        return neighbors

    # Helper function to calculate heuristic (1 / danger level)
    def heuristic(pos):
        r, c = pos
        danger = min(heatmap[r][c], 0.9)  # Cap danger to avoid division by very small values
        return 1 / (danger + 0.1)  # Add a small constant to avoid division by zero

    # Simulate ants
    for iteration in range(n_iterations):
        all_paths = []
        all_costs = []
        path_convergence = {}

        for _ in range(n_ants):
            path = [start]
            visited = set([start])
            current_pos = start
            path_cost = 0

            while grid[current_pos[0]][current_pos[1]] != 2:  # Stop if an exit is reached
                neighbors = [n for n in get_neighbors(current_pos) if n not in visited]
                if not neighbors:
                    break  # No valid moves, terminate this ant's path

                # Calculate probabilities for each neighbor
                probabilities = []
                for neighbor in neighbors:
                    r, c = neighbor
                    tau = pheromone[r][c] ** alpha
                    eta = heuristic(neighbor) ** beta
                    probabilities.append(tau * eta)

                # Normalize probabilities
                total = sum(probabilities)
                if total == 0:
                    break
                probabilities = [p / total for p in probabilities]

                # Choose the next position based on probabilities
                next_pos = random.choices(neighbors, weights=probabilities, k=1)[0]
                path.append(next_pos)
                visited.add(next_pos)
                path_cost += 1 + heatmap[next_pos[0]][next_pos[1]]
                current_pos = next_pos

                if grid[current_pos[0]][current_pos[1]] == 2:  # Exit reached
                    break

            # Store the path and its cost
            all_paths.append(path)
            all_costs.append(path_cost)

            # Update the best path if this one is better
            if grid[path[-1][0]][path[-1][1]] == 2 and path_cost < best_path_cost:
                best_path = path
                best_path_cost = path_cost

            # Track path convergence
            path_tuple = tuple(map(tuple, path))
            path_convergence[path_tuple] = path_convergence.get(path_tuple, 0) + 1
        
        # Early exit if many ants converge on the same path
        if path_convergence and max(path_convergence.values()) > n_ants * 0.8:
            break

        # Update pheromone levels
        pheromone *= (1 - evaporation)  # Evaporation
        for path, cost in zip(all_paths, all_costs):
            if grid[path[-1][0]][path[-1][1]] == 2:  # Only consider complete paths
                pheromone_deposit = Q / cost
                for r, c in path:
                    pheromone[r][c] += pheromone_deposit
    
    if best_path is None:
        return {"error": "No path found to any fire exit"}
    
    # Convert the path to a list of lists for JSON serialization
    formatted_path = [list(point) for point in best_path]
    
    return {
        "path": formatted_path,
        "length": len(best_path) - 1
    }

def compute_fire_heatmap(grid):
    from collections import deque
    rows, cols = len(grid), len(grid[0])
    heatmap = [[1.0 for _ in range(cols)] for _ in range(rows)]  # Default: max danger
    queue = deque()

    # Initialize fire cells with danger 1.0, others as inf
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 4:  # Fire cell
                heatmap[r][c] = 1.0
                queue.append((r, c, 0))
            elif grid[r][c] in (1, 3):  # Wall or fire block
                heatmap[r][c] = float('inf')

    # BFS to assign danger based on distance from fire
    while queue:
        r, c, dist = queue.popleft()
        for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols:
                if heatmap[nr][nc] > 1.0 / (dist + 2) and grid[nr][nc] not in (1, 3, 4):
                    heatmap[nr][nc] = 1.0 / (dist + 2)  # Danger decreases with distance
                    queue.append((nr, nc, dist + 1))
    # Normalize to [0,1]
    max_val = max(max(row) for row in heatmap if row)
    for r in range(rows):
        for c in range(cols):
            if heatmap[r][c] != float('inf'):
                heatmap[r][c] = min(heatmap[r][c] / max_val, 1.0)
            else:
                heatmap[r][c] = 1.0  # Treat walls as max danger
    return heatmap

def run_gbfs(grid, start=[0, 0]):
    """
    Implementation of Greedy Best-First Search algorithm pathfinding
    
    Args:
        grid: The grid representing the map
        start: The starting position as either a tuple or a list, default is [0, 0]
    """
    # Ensure start is a tuple
    start = tuple(start) if not isinstance(start, tuple) else start
    if not grid:
        return {"error": "Grid data is required"}
    
    # Directions: up, down, left, right
    DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]

    def heuristic(a, b):
        # Manhattan distance
        return abs(a[0] - b[0]) + abs(a[1] - b[1])
        
    rows, cols = len(grid), len(grid[0])
    
    # Find all fire exits (value 2)
    exits = [(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2]
    if not exits:
        return {"error": "No fire exits found in the grid"}

    def is_valid(r, c):
        # Check if position is within grid bounds and not a wall (1) or fire block (3)
        return 0 <= r < rows and 0 <= c < cols and grid[r][c] != 1 and grid[r][c] != 3

    # Use priority queue for GBFS
    open_set = []
    heapq.heappush(open_set, (heuristic(start, exits[0]), start, [start]))  # (h, current, path)
    
    visited = set()
    path = None

    while open_set:
        h, current, current_path = heapq.heappop(open_set)
        if current in visited:
            continue
        visited.add(current)

        # If we reach a fire exit
        if grid[current[0]][current[1]] == 2:
            path = current_path
            break

        for dr, dc in DIRS:
            nr, nc = current[0] + dr, current[1] + dc
            neighbor = (nr, nc)
            if is_valid(nr, nc) and neighbor not in visited:
                heapq.heappush(open_set, (heuristic(neighbor, exits[0]), neighbor, current_path + [neighbor]))
    
    if path is None:
        return {"error": "No path found to any fire exit"}
    
    # Convert the path to a list of lists for JSON serialization
    formatted_path = [list(point) for point in path]
    
    return {
        "path": formatted_path,
        "length": len(path) - 1
    }
    

def run_gbfs_safest(grid, start=[0, 0]):
    """
    Implementation of safest path Greedy Best-First Search algorithm
    """
    # Ensure start is a tuple
    start = tuple(start) if not isinstance(start, tuple) else start
    
    if not grid:
        return {"error": "Grid data is required"}
    
    # Create a simple heatmap
    heatmap = [[0.1 for _ in range(len(grid[0]))] for _ in range(len(grid))]
    
    DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    
    def heuristic(a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])
    
    rows, cols = len(grid), len(grid[0])
    exits = [(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2]
    
    if not exits:
        return {"error": "No fire exits found in the grid"}
    
    def is_valid(r, c):
        # Treat 1, 3, 4, 7, 8, 9 as obstacles
        return 0 <= r < rows and 0 <= c < cols and grid[r][c] not in (1, 3, 4, 7, 8, 9)
    
    open_set = []
    heapq.heappush(open_set, (heuristic(start, exits[0]), start, [start]))
    visited = set()
    path = None
    
    while open_set:
        h, current, current_path = heapq.heappop(open_set)
        if current in visited:
            continue
        visited.add(current)
        if grid[current[0]][current[1]] == 2:
            path = current_path
            break
        for dr, dc in DIRS:
            nr, nc = current[0] + dr, current[1] + dc
            neighbor = (nr, nc)
            if is_valid(nr, nc) and neighbor not in visited:
                heapq.heappush(open_set, (heuristic(neighbor, exits[0]), neighbor, current_path + [neighbor]))
    
    if path is None:
        return {"error": "No path found to any fire exit"}
    
    formatted_path = [list(point) for point in path]
    return {
        "path": formatted_path,
        "length": len(path) - 1
    }