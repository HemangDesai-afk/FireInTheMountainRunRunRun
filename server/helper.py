def find_led_clusters(grid):
    """
    Finds sets of 4 LEDs with consecutive IDs starting from 5000
    and calculates their average positions
    
    Args:
        data: Dictionary containing LED information
        
    Returns:
        Dictionary with LED cluster information
    """
    # Extract grid from data
    if not grid or len(grid) == 0:
        return {"error": "No grid data found"}
    
    # Find LEDs in the grid (assuming LEDs have IDs >= 5000)
    leds = []
    for i in range(len(grid)):
        for j in range(len(grid[i])):
            if isinstance(grid[i][j], dict):
                leds.append({
                    'id': grid[i][j]['label'],
                    'x': i,  # column index is x
                    'y': j   # row index is y
                })
    
    if not leds:
        return {"error": "No LED data found in grid"}
    
    # Group LEDs by sets of 4 (5000-5003, 5004-5007, etc.)
    led_groups = {}
    
    for led in leds:
        led_id = led.get('id')
        
        # Skip LEDs with IDs below 5000
        if led_id < 5000:
            continue
        
        # Determine which group this LED belongs to
        group_base_id = 5000 + ((led_id - 5000) // 4) * 4
        
        if group_base_id not in led_groups:
            led_groups[group_base_id] = []
        
        # Store the LED position in its group
        x = led.get('x', 0)
        y = led.get('y', 0)
        led_groups[group_base_id].append((x, y))
    
    # Calculate average position for each complete group (containing exactly 4 LEDs)
    clusters = []
    for group_base_id in sorted(led_groups.keys()):
        positions = led_groups[group_base_id]
        if len(positions) == 4:
            avg_x = int(sum([pos[0] for pos in positions]) / 4)
            avg_y = int(sum([pos[1] for pos in positions]) / 4)
            clusters.append([group_base_id, [avg_x, avg_y]])
    
    return clusters

def clean_json_data(data):
    """
    Cleans up a JSON object by replacing dictionaries with the pattern
    {'type':3, 'label':number} with 0
    
    Args:
        data: Dictionary/JSON to clean
        
    Returns:
        Cleaned dictionary/JSON
    """
    new_data = data.copy()
    for i in range(len(new_data)):
        for j in range(len(new_data[i])):
            if isinstance(new_data[i][j], dict):
                new_data[i][j] = 0
    return new_data

def find_led_colours(grid, result):
    """
    Finds the colours of LEDs in the grid
    
    Args:
        grid: 2D list representing the grid
        
    Returns:
        Dictionary with LED colour information
    """
    # print(grid)
    # print()
    # print()
    # print(result)
    led_locations = {}
    for i in range(len(grid)):
        for j in range(len(grid[i])):
            if isinstance(grid[i][j],dict) and grid[i][j]['label'] in [5000, 5001, 5002, 5003]:
                    led_locations[grid[i][j]['label']] = [i,j]

    distances = []
    # Calculate distances from result[0] to each LED location
    for led_id, location in led_locations.items():
        dist = ((result[0][0] - location[0]) ** 2 + (result[0][1] - location[1]) ** 2) ** 0.5
        distances.append((led_id, dist))
    
    # Take result[1] and calculate distances to each LED location
    next_distances = []
    for led_id, location in led_locations.items():
        dist = ((result[1][0] - location[0]) ** 2 + (result[1][1] - location[1]) ** 2) ** 0.5
        next_distances.append((led_id, dist))
    
    print(distances, next_distances)
    # Compare distances to find LEDs where the distance is decreasing
    closest_leds = []
    for i in range(len(distances)):
        if next_distances[i][1] < distances[i][1]:
            closest_leds.append(next_distances[i][0])

    print("Closest LEDs:", closest_leds)

    return closest_leds
