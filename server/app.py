from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import json
import uvicorn
from algorithms import run_astar, run_astar_safest, run_aco
from helper import find_led_clusters, clean_json_data

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or restrict to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post('/astar')
async def astar_route(request: Request):
    """
    Route for A* algorithm pathfinding
    """
    try:
        data = await request.json()
        start_positions = find_led_clusters(data)
        if not data:
            raise HTTPException(status_code=400, detail="No JSON data provided")
        data = clean_json_data(data)
        # Get starting positions from LED clusters
        print("Starting positions:", start_positions)
        # Run A* algorithm with starting positions
        result = [run_astar(data, i[1]) for i in start_positions]
        print("A* result:", result)
        return {"result": result}
    except Exception as e:
        print("Error:", str(e))
        raise HTTPException(status_code=400, detail=str(e))

@app.post('/astarsafest')
async def astar_safest_route(request: Request):
    """
    Route for safest path using A* algorithm
    """
    try:
        data = await request.json()
        data = clean_json_data(data)
        if not data:
            raise HTTPException(status_code=400, detail="No JSON data provided")
        
        # Get starting positions from LED clusters
        start_positions = find_led_clusters(data)
        
        # Run safest A* algorithm with starting positions
        result = [run_astar_safest(data, i) for i in start_positions]
        print("A* safest result:", result)
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post('/aco')
async def aco_route(request: Request):
    """
    Route for Ant Colony Optimization algorithm
    """
    try:
        data = await request.json()
        data = clean_json_data(data)
        if not data:
            raise HTTPException(status_code=400, detail="No JSON data provided")
        
        # Get starting positions from LED clusters
        start_positions = find_led_clusters(data)
        
        # Run ACO algorithm with starting positions
        result = [run_aco(data, i) for i in start_positions]
        print("ACO result:", result)
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == '__main__':
    # Run with Uvicorn directly
    uvicorn.run(
        "app:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True
    )