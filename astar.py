import heapq
import json

# Directions: up, down, left, right
DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]

def heuristic(a, b):
    # Manhattan distance
    return abs(a[0] - b[0]) + abs(a[1] - b[1])

def a_star(grid, start):
    rows, cols = len(grid), len(grid[0])
    
    # Find all fire exits (value 2)
    exits = [(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2]
    if not exits:
        print("No fire exits found.")
        return None

    def is_valid(r, c):
        return 0 <= r < rows and 0 <= c < cols and grid[r][c] != 1

    # Use priority queue for A*
    open_set = []
    heapq.heappush(open_set, (0 + heuristic(start, exits[0]), 0, start, [start]))  # (f, g, current, path)
    
    visited = set()

    while open_set:
        f, g, current, path = heapq.heappop(open_set)
        if current in visited:
            continue
        visited.add(current)

        # If we reach a fire exit
        if grid[current[0]][current[1]] == 2:
            return path

        for dr, dc in DIRS:
            nr, nc = current[0] + dr, current[1] + dc
            neighbor = (nr, nc)
            if is_valid(nr, nc) and neighbor not in visited:
                new_g = g + 1
                # Get closest exit for heuristic
                h = min(heuristic(neighbor, exit) for exit in exits)
                heapq.heappush(open_set, (new_g + h, new_g, neighbor, path + [neighbor]))
    
    print("No path to any fire exit.")
    return None

def main():
    # Load the floor plan from floorPlan.json
    try:
        with open('floorPlan.json', 'r') as file:
            data = json.load(file)
    except FileNotFoundError:
        print("Error: floorPlan.json not found.")
        return
    except json.JSONDecodeError:
        print("Error: Invalid JSON format in floorPlan.json.")
        return
    # Run the A* algorithm
    path = a_star(data, (6,2))
    if path:
        print("Path to the nearest fire exit:", path)

if __name__ == "__main__":
    main()