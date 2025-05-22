import json
from helper import find_led_colours

# Load floorPlan.json from the Downloads folder
file_path = '/home/shogun/Downloads/floorPlan.json'
with open(file_path, 'r') as file:
    floor_plan_data = json.load(file)

print(floor_plan_data)
print()
print()
# Pass the loaded data to find_led_colours for debugging
result = find_led_colours(floor_plan_data, [[1, 5], [1, 6], [1, 7], [1, 8], [1, 9], [0, 9]])

# Print the result for debugging
print(result)