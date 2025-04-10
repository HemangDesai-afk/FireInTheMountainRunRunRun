import numpy as np
from collections import deque
import math
import json

# Grid cell types
WALKABLE = 0
WALL = 1
EXIT = 2
FIRE = 3

def process_floorplan(grid):
    """
    Process a floorplan to identify hallways and determine LED placement
    
    Args:
        grid (list of lists): 2D array representing the floorplan
        
    Returns:
        dict: Result containing hallways and LED positions
    """
    # Validate input
    if not grid or not grid[0]:
        raise ValueError("Invalid grid input")
    
    # Convert to numpy array for easier processing
    grid = np.array(grid)
    
    # Step 1: Extract walkable areas (0s, 2s)
    walkable_grid = extract_walkable_areas(grid)
    
    # Step 2: Identify hallways using connected component analysis
    hallways = identify_hallways(walkable_grid, grid)
    
    # Step 3: Determine LED placement at hallway endpoints
    led_positions = determine_led_positions(hallways)
    
    # Step 4: Convert hallways to polygons
    hallway_polygons = convert_to_polygons(hallways)
    
    return {
        "hallways": hallway_polygons,
        "led_positions": led_positions
    }

def extract_walkable_areas(grid):
    """
    Extract walkable areas from the grid
    
    Args:
        grid (numpy.ndarray): Original grid
        
    Returns:
        numpy.ndarray: Boolean grid indicating walkable cells
    """
    rows, cols = grid.shape
    walkable_grid = np.zeros((rows, cols), dtype=bool)
    
    # Mark as walkable if cell is WALKABLE or EXIT
    walkable_grid[(grid == WALKABLE) | (grid == EXIT)] = True
    
    return walkable_grid

def identify_hallways(walkable_grid, original_grid):
    """
    Identify hallways using connected component analysis and corridor detection
    
    Args:
        walkable_grid (numpy.ndarray): Grid indicating walkable areas
        original_grid (numpy.ndarray): Original grid with cell types
        
    Returns:
        list: Array of hallway objects
    """
    rows, cols = walkable_grid.shape
    visited = np.zeros((rows, cols), dtype=bool)
    hallways = []
    
    # Define directions for BFS (Up, Down, Left, Right)
    directions = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    
    def bfs(start_row, start_col):
        """BFS to find connected walkable cells"""
        queue = deque([(start_row, start_col)])
        hallway_cells = []
        
        visited[start_row, start_col] = True
        
        while queue:
            r, c = queue.popleft()
            hallway_cells.append((r, c))
            
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                
                if (0 <= nr < rows and 0 <= nc < cols and 
                    walkable_grid[nr, nc] and not visited[nr, nc]):
                    queue.append((nr, nc))
                    visited[nr, nc] = True
        
        return hallway_cells
    
    # Find all hallways using connected components
    for r in range(rows):
        for c in range(cols):
            if walkable_grid[r, c] and not visited[r, c]:
                hallway_cells = bfs(r, c)
                
                # Further segment the connected component into hallways
                segmented_hallways = segment_into_hallways(hallway_cells, original_grid)
                hallways.extend(segmented_hallways)
    
    return hallways

def segment_into_hallways(cells, original_grid):
    """
    Segment a connected component into hallways based on corridor detection
    
    Args:
        cells (list): Connected cells as (row, col) tuples
        original_grid (numpy.ndarray): Original grid with cell types
        
    Returns:
        list: Array of hallway objects
    """
    # If there are fewer than 3 cells, consider it as a single hallway
    if len(cells) < 3:
        return [{
            "cells": cells,
            "type": "hallway",
            "exits": [cell for cell in cells if original_grid[cell] == EXIT]
        }]
    
    # Identify junction points (cells with more than 2 neighbors)
    cell_set = set(cells)
    junctions = []
    directions = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    
    for r, c in cells:
        neighbor_count = 0
        
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            
            if (nr, nc) in cell_set:
                neighbor_count += 1
        
        if neighbor_count > 2:
            junctions.append((r, c))
    
    # If no junctions found, treat as a single hallway
    if not junctions:
        return [{
            "cells": cells,
            "type": "hallway",
            "exits": [cell for cell in cells if original_grid[cell] == EXIT]
        }]
    
    # Add junctions to a set for quick lookup
    junction_set = set(junctions)
    
    # Find endpoints (cells with only 1 neighbor)
    endpoints = []
    
    for r, c in cells:
        neighbor_count = 0
        
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            
            if (nr, nc) in cell_set:
                neighbor_count += 1
        
        if neighbor_count == 1:
            endpoints.append((r, c))
    
    # Create a graph representation
    graph = {}
    for r, c in cells:
        key = (r, c)
        graph[key] = []
        
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            neighbor_key = (nr, nc)
            
            if neighbor_key in cell_set:
                graph[key].append(neighbor_key)
    
    # Extract hallways by finding paths between junctions and endpoints
    hallways = []
    visited_for_hallway = set()
    
    # Add endpoints to junctions for path finding
    path_endpoints = junctions + endpoints
    
    for i in range(len(path_endpoints)):
        for j in range(i + 1, len(path_endpoints)):
            start = path_endpoints[i]
            end = path_endpoints[j]
            
            # Find path between endpoints
            path = find_path(graph, start, end, junction_set)
            
            if path and path:
                # Check if this hallway contains any cells that haven't been assigned yet
                new_cells = [cell for cell in path if cell not in visited_for_hallway]
                
                if new_cells:
                    # Mark cells as visited
                    visited_for_hallway.update(new_cells)
                    
                    # Create a new hallway
                    hallways.append({
                        "cells": new_cells,
                        "type": "hallway",
                        "exits": [cell for cell in new_cells if original_grid[cell] == EXIT]
                    })
    
    # Handle any unassigned cells
    unassigned_cells = [cell for cell in cells if cell not in visited_for_hallway]
    
    if unassigned_cells:
        hallways.append({
            "cells": unassigned_cells,
            "type": "room",
            "exits": [cell for cell in unassigned_cells if original_grid[cell] == EXIT]
        })
    
    return hallways

def find_path(graph, start, end, junction_set):
    """
    Find a path between two points in a graph
    
    Args:
        graph (dict): Graph representation
        start (tuple): Start coordinate (row, col)
        end (tuple): End coordinate (row, col)
        junction_set (set): Set of junction coordinates
        
    Returns:
        list: Path or None if no path exists
    """
    queue = deque([[start]])
    visited = {start}
    
    while queue:
        path = queue.popleft()
        current = path[-1]
        
        if current == end:
            return path
        
        for neighbor in graph[current]:
            if (neighbor not in visited and 
                (neighbor == end or neighbor not in junction_set or len(path) == 1)):
                visited.add(neighbor)
                queue.append(path + [neighbor])
    
    return None

def determine_led_positions(hallways):
    """
    Determine optimal LED placement locations
    
    Args:
        hallways (list): Array of hallway objects
        
    Returns:
        list: LED positions as (row, col) tuples
    """
    led_positions = []
    
    for hallway in hallways:
        cells = hallway["cells"]
        
        # Skip small hallways or rooms
        if len(cells) < 3:
            continue
        
        # For each hallway, find the endpoints
        endpoints = find_hallway_endpoints(hallway)
        
        # Add endpoints to LED positions
        led_positions.extend(endpoints)
        
        # If there are exits in this hallway, place LEDs at exits
        if hallway["exits"]:
            led_positions.extend(hallway["exits"])
    
    # Remove duplicates by converting to frozenset and back
    unique_leds = list({tuple(pos) for pos in led_positions})
    
    return unique_leds

def find_hallway_endpoints(hallway):
    """
    Find endpoints of a hallway
    
    Args:
        hallway (dict): Hallway object
        
    Returns:
        list: Endpoint positions as (row, col) tuples
    """
    cells = hallway["cells"]
    directions = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    cell_set = set(cells)
    endpoints = []
    
    for r, c in cells:
        neighbor_count = 0
        
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            
            if (nr, nc) in cell_set:
                neighbor_count += 1
        
        # Cells with only one neighbor are endpoints
        if neighbor_count == 1:
            endpoints.append((r, c))
    
    return endpoints

def convert_to_polygons(hallways):
    """
    Convert hallways to polygon representations
    
    Args:
        hallways (list): Array of hallway objects
        
    Returns:
        list: Array of polygons (each polygon is an array of vertices)
    """
    polygons = []
    
    for hallway in hallways:
        cells = hallway["cells"]
        
        # Skip very small hallways
        if len(cells) < 2:
            continue
        
        # Convert grid cells to polygon outline
        polygon = extract_polygon_from_cells(cells)
        
        if len(polygon) >= 3:
            polygons.append(polygon)
    
    return polygons

def extract_polygon_from_cells(cells):
    """
    Extract polygon vertices from grid cells
    
    Args:
        cells (list): Array of (row, col) cells
        
    Returns:
        list: Array of [x, y] polygon vertices
    """
    # Convert to a set for quick lookup
    cell_set = set(cells)
    
    # Generate cell corners (each cell has 4 corners)
    corners = {}
    
    for r, c in cells:
        # Check neighbors to determine which corners to keep
        has_top = (r-1, c) in cell_set
        has_right = (r, c+1) in cell_set
        has_bottom = (r+1, c) in cell_set
        has_left = (r, c-1) in cell_set
        
        # Top-left corner
        if not has_top or not has_left:
            key = (r, c)
            corners[key] = [c, r]
        
        # Top-right corner
        if not has_top or not has_right:
            key = (r, c+1)
            corners[key] = [c+1, r]
        
        # Bottom-right corner
        if not has_bottom or not has_right:
            key = (r+1, c+1)
            corners[key] = [c+1, r+1]
        
        # Bottom-left corner
        if not has_bottom or not has_left:
            key = (r+1, c)
            corners[key] = [c, r+1]
    
    # Convert corners map to array
    vertices_array = list(corners.values())
    
    # If we have fewer than 3 vertices, we can't form a polygon
    if len(vertices_array) < 3:
        return []
    
    # Order vertices to form a proper polygon (convex hull)
    # Using a simpler approach (ordering around centroid)
    return order_vertices(vertices_array)

def order_vertices(vertices):
    """
    Order vertices to form a proper polygon
    
    Args:
        vertices (list): Array of [x, y] vertices
        
    Returns:
        list: Ordered vertices forming a polygon
    """
    # Find centroid
    centroid_x = sum(x for x, y in vertices) / len(vertices)
    centroid_y = sum(y for x, y in vertices) / len(vertices)
    
    # Sort vertices based on angle from centroid
    def get_angle(vertex):
        return math.atan2(vertex[1] - centroid_y, vertex[0] - centroid_x)
    
    sorted_vertices = sorted(vertices, key=get_angle)
    
    return sorted_vertices

def example():
    """Example usage with a sample grid"""
    # Sample grid
    # 0: Walkable, 1: Wall, 2: Exit, 3: Fire
    grid = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
        [1, 0, 1, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 0, 1, 1, 0, 1],
        [1, 0, 0, 0, 1, 0, 1, 2, 0, 1],
        [1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ]
    
    result = process_floorplan(grid)
    print("Hallways as polygons:")
    for i, polygon in enumerate(result["hallways"]):
        print(f"Polygon {i+1}: {polygon}")
    
    print("\nLED Positions:")
    for i, position in enumerate(result["led_positions"]):
        print(f"LED {i+1}: {position}")
    
    return result

def load_json_floorplan(json_file):
    """
    Load a floorplan from a JSON file
    
    Args:
        json_file (str): Path to JSON file
        
    Returns:
        dict: Result of processing the floorplan
    """
    with open(json_file, 'r') as f:
        data = json.load(f)
    
    if isinstance(data, list) and isinstance(data[0], list):
        # If the JSON is directly a 2D grid
        grid = data
    else:
        # If the JSON has a specific structure, adjust accordingly
        # This is a placeholder - modify based on your actual JSON structure
        grid = data.get('grid', [])
    print(grid)
    return process_floorplan(grid)

def save_results_to_json(result, output_file):
    """
    Save processing results to a JSON file
    
    Args:
        result (dict): Processing results
        output_file (str): Path to output JSON file
    """
    with open(output_file, 'w') as f:
        json.dump(result, f, indent=2)
    
    print(f"Results saved to {output_file}")

if __name__ == "__main__":
    # Load floorplan data from JSON file
    result = load_json_floorplan("floorPlan.json")

    # Print hallways as polygons
    print(  "Hallways as polygons:")
    for i, polygon in enumerate(result["hallways"]):
        print(f"Polygon {i+1}: {polygon}")
    
    print("\nLED Positions:")
    for i, position in enumerate(result["led_positions"]):
        print(f"LED {i+1}: {position}")
    # The example function is kept for reference
    # example()
    
    # Uncomment to save results to a JSON file
    # save_results_to_json(result, "output.json")