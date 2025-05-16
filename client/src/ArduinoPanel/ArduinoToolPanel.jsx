import React from 'react';

const ArduinoToolPanel = ({ tool, handleToolChange, ledCount, nextLedLabel, resetLedPlacement }) => (
  <div className="tools-container">
    <div className="tool-buttons">
      <button 
        onClick={() => handleToolChange('wall')} 
        className={`button rounded ${tool === 'wall' ? 'button-gray' : 'button-outline-gray'}`}
      >
        Wall
      </button>
      <button 
        onClick={() => handleToolChange('exit')} 
        className={`button rounded ${tool === 'exit' ? 'button-green' : 'button-outline-green'}`}
      >
        Exit
      </button>
      <button 
        onClick={() => handleToolChange('led')} 
        className={`button rounded ${tool === 'led' ? 'button-blue' : 'button-outline-blue'}`}
      >
        LED
      </button>
      <button 
        onClick={() => handleToolChange('sensor')} 
        className={`button rounded ${tool === 'sensor' ? 'button-orange' : 'button-outline-orange'}`}
      >
        Sensor
      </button>
    </div>

    {tool === 'led' && (
      <div className="led-info">
        <span className="led-count">LEDs placed: {ledCount}/4</span>
        {ledCount === 4 && (
          <button onClick={resetLedPlacement} className="button small button-outline-blue">
            Place Next Set
          </button>
        )}
        <div className="led-label">
          Current LED Label: {nextLedLabel}
        </div>
      </div>
    )}
    
    {tool === 'sensor' && (
      <div className="sensor-info">
        <span className="sensor-label">Place sensors on the floor plan</span>
        <div className="sensor-types">
          <select className="form-input">
            <option value="temperature">Temperature Sensor</option>
            <option value="humidity">Humidity Sensor</option>
            <option value="smoke">Smoke Detector</option>
            <option value="motion">Motion Sensor</option>
          </select>
        </div>
      </div>
    )}
  </div>
);

export default ArduinoToolPanel;
