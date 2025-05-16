import React, { useState, useEffect, useRef } from 'react';
import '../FloorPlanDesigner/FloorPlanDesigner.css';
import Header from '../FloorPlanDesigner/Header';
import Navbar from '../FloorPlanDesigner/Navbar';
import GridControls from '../FloorPlanDesigner/GridControls';
import ArduinoToolPanel from './ArduinoToolPanel';
import GridCanvas from '../FloorPlanDesigner/GridCanvas';
import ActionButtons from '../FloorPlanDesigner/ActionButtons';
import NotificationBar from '../FloorPlanDesigner/NotificationBar';
import webSocketService from './WebSocketService';

const ArduinoPanel = () => {
  const [gridWidth, setGridWidth] = useState(10);
  const [gridHeight, setGridHeight] = useState(10);
  const [grid, setGrid] = useState(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0)));
  const [tool, setTool] = useState('wall');
  const [isDrawing, setIsDrawing] = useState(false);
  const [nextLedLabel, setNextLedLabel] = useState(5000);
  const [ledCount, setLedCount] = useState(0);
  const [mode, setMode] = useState('plan');
  const [paths, setPaths] = useState([]);
  const [blinkIndices, setBlinkIndices] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(500);
  const [gasSpreadMap, setGasSpreadMap] = useState([]);
  const [webSocketConnected, setWebSocketConnected] = useState(false);
  const [sensorData, setSensorData] = useState([]);

  // Notification state
  const [notification, setNotification] = useState({
    isVisible: false,
    message: '',
    type: 'success'
  });

  // Show notification helper function
  const showNotification = (message, type = 'success') => {
    setNotification({
      isVisible: true,
      message,
      type
    });
  };

  // Close notification helper function
  const closeNotification = () => {
    setNotification(prev => ({ ...prev, isVisible: false }));
  };

  const CELL_SIZE = 30;

  // WebSocket setup
  useEffect(() => {
    // Connect to WebSocket when component mounts
    webSocketService.connect();

    // Set up connection status handler
    const unsubscribeConnection = webSocketService.onConnectionChange((connected) => {
      setWebSocketConnected(connected);
      if (connected) {
        showNotification('Connected to Arduino server', 'success');
      } else {
        showNotification('Disconnected from Arduino server. Reconnecting...', 'error');
      }
    });

    // Set up message handler
    const unsubscribeMessage = webSocketService.onMessage((data) => {
      if (data.type === 'sensor_data') {
        setSensorData(data.sensors);
        // Update grid with sensor readings if needed
      }
    });

    // Cleanup on unmount
    return () => {
      unsubscribeConnection();
      unsubscribeMessage();
      webSocketService.disconnect();
    };
  }, []);

  const resizeGrid = (newWidth, newHeight) => {
    const newGrid = Array(newHeight).fill().map((_, rowIndex) => {
      return Array(newWidth).fill().map((_, colIndex) => {
        if (rowIndex < grid.length && colIndex < grid[0].length) {
          return grid[rowIndex][colIndex];
        }
        return 0;
      });
    });
    setGrid(newGrid);
  };

  const handleCellChange = (row, col) => {
    const newGrid = grid.map((r) => [...r]);

    if (tool === 'wall') {
      newGrid[row][col] = newGrid[row][col] === 1 ? 0 : 1;
    } else if (tool === 'exit') {
      newGrid[row][col] = newGrid[row][col] === 2 ? 0 : 2;
    } else if (tool === 'led') {
      if (ledCount < 4) {
        if (typeof newGrid[row][col] === 'object' && newGrid[row][col].type === 3) {
          newGrid[row][col] = 0;
          setNextLedLabel(nextLedLabel - 1);
          setLedCount(prevCount => prevCount - 1);
        } else {
          newGrid[row][col] = { type: 3, label: nextLedLabel };
          setNextLedLabel(nextLedLabel + 1);
          setLedCount(prevCount => prevCount + 1);
        }
      }
    } else if (tool === 'sensor') {
      // Handle sensor placement - use 5 as the sensor code
      newGrid[row][col] = newGrid[row][col] === 5 ? 0 : 5;

      // Notify the server about the placed sensor
      if (webSocketConnected && newGrid[row][col] === 5) {
        webSocketService.send({
          type: 'place_sensor',
          position: { row, col }
        });
      }
    }

    setGrid(newGrid);
  };

  const handleMouseDown = (e, stage) => {
    const pointerPos = stage.getPointerPosition();
    const x = Math.floor(pointerPos.x / CELL_SIZE);
    const y = Math.floor(pointerPos.y / CELL_SIZE);

    if (x >= 0 && x < grid[0].length && y >= 0 && y < grid.length) {
      handleCellChange(y, x);
      setIsDrawing(true);
    }
  };

  const handleMouseMove = (e, stage) => {
    if (!isDrawing) return;

    const pointerPos = stage.getPointerPosition();
    const x = Math.floor(pointerPos.x / CELL_SIZE);
    const y = Math.floor(pointerPos.y / CELL_SIZE);

    if (x >= 0 && x < grid[0].length && y >= 0 && y < grid.length) {
      if (tool === 'led' || tool === 'sensor') return;

      if ((tool === 'wall' && grid[y][x] !== 1) || (tool === 'exit' && grid[y][x] !== 2)) {
        const newGrid = grid.map((r) => [...r]);
        newGrid[y][x] = tool === 'wall' ? 1 : 2;
        setGrid(newGrid);
      }
    }
  };

  const handleMouseUp = () => setIsDrawing(false);

  const exportFloorPlan = () => {
    const exportGrid = grid.map(row =>
      row.map(cell => {
        if (typeof cell === 'object' && cell.type === 3) {
          return { type: cell.type, label: cell.label };
        }
        return cell;
      })
    );

    const floorPlan = JSON.stringify(exportGrid);
    const blob = new Blob([floorPlan], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'floorPlan.json';
    link.click();
  };

  const loadFloorPlan = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const loadedGrid = JSON.parse(e.target.result);
          if (Array.isArray(loadedGrid) && loadedGrid.every(row => Array.isArray(row))) {
            setGrid(loadedGrid);
            setGridHeight(loadedGrid.length);
            setGridWidth(loadedGrid[0].length);
            setPaths([]);
            setBlinkIndices([]);
            setIsAnimating(false);
            setNextLedLabel(5000);
            setLedCount(0);
            showNotification('Floor plan loaded successfully!', 'success');
          } else {
            throw new Error('Invalid floor plan format');
          }
        } catch (error) {
          console.error('Error loading floor plan:', error);
          showNotification('Failed to load floor plan. Please ensure the file is a valid JSON.', 'error');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleToolChange = (newTool) => {
    if (tool === 'led' && newTool !== 'led') {
      if (ledCount === 0 || ledCount === 4) {
        setTool(newTool);
      } else {
        showNotification('Please place all 4 LEDs or remove them all before switching tools', 'error');
      }
    } else if (newTool === 'led') {
      setTool('led');
      setLedCount(0);
    } else {
      setTool(newTool);
    }
  };

  const resetLedPlacement = () => {
    if (ledCount === 4) {
      setLedCount(0);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    if (newMode === 'plan') {
      setTool('wall');
    } else if (newMode === 'sensors') {
      setTool('sensor');
    }
  };

  const resetGrid = () => {
    setGrid(Array(gridHeight).fill().map(() => Array(gridWidth).fill(0)));
    setPaths([]);
    setBlinkIndices([]);
    setIsAnimating(false);
    setNextLedLabel(5000);
    setLedCount(0);
  };

  return (
    <div className="floor-plan-designer">
      <Header />
      <Navbar mode={mode} switchMode={switchMode} />
      
      {/* Add the notification bar at the top of the container */}
      <NotificationBar 
        isVisible={notification.isVisible}
        message={notification.message}
        type={notification.type}
        onClose={closeNotification}
      />
      
      <div className="container centered">
        <div className="section">
          <div className="panel">
            <div className="card">
              <div className="card-content">
                <GridControls 
                  gridWidth={gridWidth}
                  gridHeight={gridHeight}
                  setGridWidth={setGridWidth}
                  setGridHeight={setGridHeight}
                  resizeGrid={resizeGrid}
                />
                
                <ArduinoToolPanel 
                  tool={tool}
                  handleToolChange={handleToolChange}
                  ledCount={ledCount}
                  nextLedLabel={nextLedLabel}
                  resetLedPlacement={resetLedPlacement}
                />
                
                <div className="connection-status">
                  <div className={`status-indicator ${webSocketConnected ? 'connected' : 'disconnected'}`}></div>
                  <span>Arduino Server: {webSocketConnected ? 'Connected' : 'Disconnected'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="canvas-container">
            <GridCanvas 
              grid={grid}
              cellSize={CELL_SIZE}
              paths={paths}
              blinkIndices={blinkIndices}
              setBlinkIndices={setBlinkIndices}
              isAnimating={isAnimating}
              setIsAnimating={setIsAnimating}
              animationSpeed={animationSpeed}
              handleMouseDown={handleMouseDown}
              handleMouseMove={handleMouseMove}
              handleMouseUp={handleMouseUp}
              gasSpreadMap={gasSpreadMap}
            />
          </div>
          
          {sensorData.length > 0 && (
            <div className="sensor-readings-panel">
              <h3>Sensor Readings</h3>
              <div className="sensor-list">
                {sensorData.map((sensor, index) => (
                  <div key={index} className="sensor-reading">
                    <strong>Sensor {sensor.id}:</strong> {sensor.value} {sensor.unit}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <ActionButtons 
          exportFloorPlan={exportFloorPlan}
          resetGrid={resetGrid}
          loadFloorPlan={loadFloorPlan}
        />
      </div>
    </div>
  );
};

export default ArduinoPanel;
