from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import json
import uvicorn
import asyncio
from algorithms import run_astar, run_astar_safest, run_aco, run_aco_safest, compute_fire_heatmap, run_gbfs
from helper import find_led_clusters, clean_json_data, find_led_colours
from arduino import initialize_arduino, get_arduino_interface
import copy

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or restrict to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# # Store WebSocket connections
# active_connections = set()

# @app.on_event("startup")
# async def startup_event():
#     """Initialize Arduino connection on startup"""
#     arduino_port = '/dev/ttyUSB0'  # Default port, can be made configurable
#     connected = await initialize_arduino(arduino_port)
#     if not connected:
#         print(f"Warning: Failed to connect to Arduino on {arduino_port}")

# @app.on_event("shutdown")
# async def shutdown_event():
#     """Stop Arduino interface on shutdown"""
#     arduino = get_arduino_interface()
#     if arduino:
#         arduino.stop()

# @app.websocket("/ws")
# async def websocket_endpoint(websocket: WebSocket):
#     """WebSocket endpoint for Arduino communication"""
#     await websocket.accept()
#     active_connections.add(websocket)
    
#     try:
#         arduino = get_arduino_interface()
#         if not arduino or not arduino.connected:
#             await websocket.send_json({
#                 "type": "error",
#                 "message": "Arduino not connected"
#             })
        
#         # Send initial sensor data
#         await websocket.send_json({
#             "type": "sensor_data",
#             "data": arduino.sensor_data
#         })
        
#         # Start a background task to broadcast sensor updates
#         broadcast_task = asyncio.create_task(broadcast_sensor_data(websocket))
        
#         # Handle incoming messages
#         try:
#             while True:
#                 message = await websocket.receive_text()
#                 try:
#                     data = json.loads(message)
#                     response = arduino.process_command(data)
#                     await websocket.send_json(response)
#                 except json.JSONDecodeError:
#                     await websocket.send_json({"error": "Invalid JSON format"})
#         except WebSocketDisconnect:
#             pass
#         finally:
#             broadcast_task.cancel()
#     finally:
#         active_connections.remove(websocket)

# async def broadcast_sensor_data(websocket: WebSocket):
#     """Periodically send sensor data to client"""
#     arduino = get_arduino_interface()
#     while True:
#         if arduino and arduino.connected:
#             await websocket.send_json({
#                 "type": "sensor_update",
#                 "data": arduino.sensor_data
#             })
#         await asyncio.sleep(1)  # Update every second

@app.post('/astar/{subroute}')
async def astar_route(request: Request, subroute: str):
    """
    Route for A* algorithm pathfinding
    """
    if subroute not in ["plain", "safest", "modified"]:
        return JSONResponse(
            status_code=400,
            content={"message": "Invalid subroute. Use 'plain', 'safest', or 'modified'."}
        )
    if subroute == "plain":
        try:
            data = await request.json()
            copy_data = copy.deepcopy(data)
    
            start_positions = find_led_clusters(data)

            if not data:
                raise HTTPException(status_code=400, detail="No JSON data provided")
            data = clean_json_data(data)
            # Get starting positions from LED clusters
            #print("Starting positions:", start_positions)
            # Run A* algorithm with starting positions
            result = [run_astar(data, i[1]) for i in start_positions]
            #print("A* result:", result)
            
            green_leds = find_led_colours(copy_data, result[0]['path'])

            print("Checkpoint")
            # Get Arduino interface
            arduino = get_arduino_interface()

            # Initialize Arduino if not connected
            if not arduino or not arduino.connected:
                arduino_port = '/dev/ttyUSB0'  # Default port
                connected = await initialize_arduino(arduino_port)
                if connected:
                    arduino = get_arduino_interface()
                    print(f"Arduino connected on {arduino_port}")
                else:
                    print(f"Warning: Failed to connect to Arduino on {arduino_port}")

            # Send green LEDs to Arduino if connected
            if arduino and arduino.connected:
                arduino.control_leds_from_list(green_leds)
                print(f"Sent {len(green_leds)} LEDs to Arduino")

            return {"result": result, "green_leds": green_leds}
        except Exception as e:
            print("Error:", e)
            raise HTTPException(status_code=400, detail=e)
    elif subroute == "safest":
        print("Running safest A* route")
        try:
            data = await request.json()
            copy_data = copy.deepcopy(data)

            # Replace all 7, 8, 9 in data with 1
            for row in data:
                for i in range(len(row)):
                    if row[i] in [7, 8, 9]:
                        row[i] = 1

            print(data)
            start_positions = find_led_clusters(data)

            if not data:
                raise HTTPException(status_code=400, detail="No JSON data provided")
            data = clean_json_data(data)
            # Get starting positions from LED clusters
            #print("Starting positions:", start_positions)
            # Run A* algorithm with starting positions
            result = [run_astar(data, i[1]) for i in start_positions]
            #print("A* result:", result)
            
            green_leds = find_led_colours(copy_data, result[0]['path'])

            print("Checkpoint")
            # Get Arduino interface
            arduino = get_arduino_interface()

            # Initialize Arduino if not connected
            if not arduino or not arduino.connected:
                arduino_port = '/dev/ttyUSB0'  # Default port
                connected = await initialize_arduino(arduino_port)
                if connected:
                    arduino = get_arduino_interface()
                    print(f"Arduino connected on {arduino_port}")
                else:
                    print(f"Warning: Failed to connect to Arduino on {arduino_port}")

            # Send green LEDs to Arduino if connected
            if arduino and arduino.connected:
                arduino.control_leds_from_list(green_leds)
                print(f"Sent {len(green_leds)} LEDs to Arduino")

            return {"result": result, "green_leds": green_leds}
        except Exception as e:
            print("Error:", e)
            raise HTTPException(status_code=400, detail=e)
    else:
        pass
    

@app.post('/dijkstra/{subroute}')
async def astar_safest_route(request: Request, subroute: str):
    """
    Route for A* algorithm pathfinding
    """
    if subroute not in ["plain", "safest", "modified"]:
        return JSONResponse(
            status_code=400,
            content={"message": "Invalid subroute. Use 'plain', 'safest', or 'modified'."}
        )
        
    try:
        data = await request.json()
        start_positions = find_led_clusters(data)
        if not data:
            raise HTTPException(status_code=400, detail="No JSON data provided")
        data = clean_json_data(data)
        # Get starting positions from LED clusters
        print("Starting positions:", start_positions)
    except Exception as e:
        print("Error:", str(e))
        raise HTTPException(status_code=400, detail = str(e))
    
    if subroute == "plain":
        try:            
            # Run A* algorithm with starting positions
            result = [run_astar(data, i[1]) for i in start_positions]
            print("A* result:", result)
            return {"result": result}
        except Exception as e:
            print("Error:", str(e))
            raise HTTPException(status_code=400, detail=str(e))
    elif subroute == "safest":
        try:            
            # Run A* algorithm with starting positions
            result = [run_astar_safest(data, i[1]) for i in start_positions]
            print("A* result:", result)
            return {"result": result}
        except Exception as e:
            print("Error:", str(e))
            raise HTTPException(status_code=400, detail=str(e))
    else:
        pass

@app.post('/aco/{subroute}')
async def aco_route(request: Request, subroute: str):
    """
    Route for Ant Colony Optimization algorithm
    """
    if subroute not in ["plain", "safest", "modified"]:
        return JSONResponse(
            status_code=400,
            content={"message": "Invalid subroute. Use 'plain', 'safest', or 'modified'."}
        )
        
    try:
        data = await request.json()
        print()
        print(data)
        print()
        start_positions = find_led_clusters(data)
        if not data:
            raise HTTPException(status_code=400, detail="No JSON data provided")
        data = clean_json_data(data)
        # Get starting positions from LED clusters
        print("Starting positions:", start_positions)
    except Exception as e:
        print("Error:", str(e))
        raise HTTPException(status_code=400, detail = (e))
    
    if subroute == "plain":
        try:
            print("\n\n\nPlain: \n\n")
            # Run ACO algorithm with starting positions
            result = [run_aco(data, i[1]) for i in start_positions]
            print("ACO result:", result)
            return {"result": result}
        except Exception as e:
            raise HTTPException(status_code=400, detail=(e))
    
    elif subroute == "safest":
        try:
            # Run ACO algorithm with starting positions
            result = [run_aco_safest(data, i[1]) for i in start_positions]
            print("ACO result:", result)
            return {"result": result}
        except Exception as e:
            raise HTTPException(status_code=400, detail=(e))
    
    else:
        try:
            heatmap = compute_fire_heatmap(data)
            result = [run_aco(data, i[1], heatmap=heatmap) for i in start_positions]
        except Exception as e:
            raise HTTPException(status_code=400, detail=(e))

@app.post('/gbfs/{subroute}')
async def gbfs_route(request: Request, subroute: str):
    """
    Route for Greedy Best-First Search algorithm
    """
    if subroute not in ["plain"]:
        return JSONResponse(
            status_code=400,
            content={"message": "Invalid subroute. Use 'plain'."}
        )
        
    try:
        data = await request.json()
        data = clean_json_data(data)
        if not data:
            raise HTTPException(status_code=400, detail="No JSON data provided")
        
        # Get starting positions from LED clusters
        start_positions = find_led_clusters(data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=e)
    
    try:        
        # Run GBFS algorithm with starting positions
        result = [run_gbfs(data, i[1]) for i in start_positions]
        print("GBFS result:", result)
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=e)
    

if __name__ == '__main__':
    # Run with Uvicorn directly
    uvicorn.run(
        "app:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True
    )