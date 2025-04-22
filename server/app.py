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
        pass
    elif subroute == "safest":
        pass
    else:
        pass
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

@app.post('/dijkstra/{subroute}')
async def astar_safest_route(request: Request, subroute: str):
    """
    Route for safest path using A* algorithm
    """
    if subroute not in ["plain", "safest", "modified"]:
        return JSONResponse(
            status_code=400,
            content={"message": "Invalid subroute. Use 'plain', 'safest', or 'modified'."}
        )
    if subroute == "plain":
        pass
    elif subroute == "safest":
        pass
    else:
        pass
    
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
    
    if subroute == "plain":
        pass
    elif subroute == "safest":
        pass
    else:
        pass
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