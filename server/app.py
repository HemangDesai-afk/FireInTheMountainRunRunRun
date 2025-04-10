from flask import Flask, request, jsonify
import json
import uvicorn
from asgiref.wsgi import WsgiToAsgi

app = Flask(__name__)
asgi_app = WsgiToAsgi(app)

@app.route('/upload-floor-plan', methods=['POST'])
def upload_floor_plan():
    file = request.files['file']
    floor_plan = json.load(file)
    hallways = detect_hallways(floor_plan)
    return jsonify({"hallways": hallways})

def detect_hallways(floor_plan):
    # Placeholder logic for detecting hallways
    hallways = []
    for i, row in enumerate(floor_plan):
        for j, cell in enumerate(row):
            if cell == 1:  # Assuming 1 represents a hallway
                hallways.append({"x": j, "y": i})
    return hallways

if __name__ == '__main__':
    # Run with Flask's development server
    # app.run(debug=True)
    
    # Run with Uvicorn
    uvicorn.run(
        "app:asgi_app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True
    )