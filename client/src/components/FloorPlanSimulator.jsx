import React, { useState } from 'react';
import { Stage, Layer, Rect } from 'react-konva';

const FloorPlanSimulator = () => {
  const [floorPlan, setFloorPlan] = useState(null);
  const [hallways, setHallways] = useState([]);
  
  const CELL_SIZE = 30;

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const parsedPlan = JSON.parse(e.target.result);
        setFloorPlan(parsedPlan);
        
        const formData = new FormData();
        formData.append('file', file);
        
        fetch('http://localhost:5000/upload-floor-plan', {
          method: 'POST',
          body: formData,
        })
          .then((response) => response.json())
          .then((data) => {
            setHallways(data.hallways);
          })
          .catch(err => {
            console.error('Error processing floor plan:', err);
          });
      } catch (err) {
        console.error('Error parsing floor plan:', err);
      }
    };
    
    reader.readAsText(file);
  };

  const getCellColor = (value) => {
    switch (value) {
      case 1: return 'black'; // wall
      case 2: return 'green'; // exit
      default: return 'white'; // empty
    }
  };

  return (
    <div>
      <h1>Floor Plan Simulator</h1>
      <input type="file" onChange={handleFileUpload} />
      <div>
        {floorPlan && (
          <Stage 
            width={floorPlan[0].length * CELL_SIZE} 
            height={floorPlan.length * CELL_SIZE}
          >
            <Layer>
              {floorPlan.map((row, y) =>
                row.map((cell, x) => (
                  <Rect
                    key={`${y}-${x}`}
                    x={x * CELL_SIZE}
                    y={y * CELL_SIZE}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    fill={getCellColor(cell)}
                    stroke="gray"
                  />
                ))
              )}
            </Layer>
          </Stage>
        )}
      </div>
      <div>
        <h2>Detected Hallways</h2>
        <ul>
          {hallways.map((hallway, index) => (
            <li key={index}>
              x: {hallway.x}, y: {hallway.y}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default FloorPlanSimulator;