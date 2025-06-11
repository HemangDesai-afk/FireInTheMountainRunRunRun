import React, { useState } from 'react';

const ToolPanel = ({ tool, handleToolChange, ledCount, nextLedLabel, resetLedPlacement }) => {
  const [showSensorOptions, setShowSensorOptions] = useState(false);

  const handleSensorToggle = () => {
    setShowSensorOptions(!showSensorOptions);
  };

  const handleSensorSelect = (sensorType) => {
    handleToolChange(sensorType);
    setShowSensorOptions(false);
  };

  return (
    <div className="tools-container">
      <div className="tool-buttons">
        <button 
          onClick={() => handleToolChange('wall')} 
          className={`button rounded ${tool === 'wall' ? 'button-gray' : 'button-outline-gray'}`}
          style={{backgroundColor: '#f4b46c', color: '#0F123F', border: '2px solid #0F123F'}}
        >
          Wall
        </button>
        <button 
          onClick={() => handleToolChange('exit')} 
          className={`button rounded ${tool === 'exit' ? 'button-green' : 'button-outline-green'}`}
          style={{backgroundColor: '#fd4e4e', color: 'black', border: '2px solid #0F123F'}}
        >
          Exit
        </button>
        <button 
          onClick={() => handleToolChange('led')} 
          className={`button rounded ${tool === 'led' ? 'button-blue' : 'button-outline-blue'}`}
          style={{backgroundColor: '#b4f9cb', color: '#0F123F', border: '2px solid #0F123F'}}
        >
          LED
        </button>
        
        {/* Combined Sensors Button */}
        <div className="sensor-dropdown" style={{ position: 'relative', display: 'inline-block' }}>
          <button 
            onClick={handleSensorToggle}
            className={`button rounded ${(tool === 'flame' || tool === 'smoke') ? 'button-sensor-active' : 'button-outline-sensor'}`}
            style={{
              backgroundColor: (tool === 'flame' || tool === 'smoke') ? '#a855f7' : 'white',
              color: (tool === 'flame' || tool === 'smoke') ? 'white' : '#0F123F',
              border: '2px solid #0F123F',
              position: 'relative'
            }}
          >
            Sensors {showSensorOptions ? '▲' : '▼'}
          </button>
          
          {showSensorOptions && (
            <div 
              className="sensor-options"
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                backgroundColor: 'white',
                border: '2px solid #0F123F',
                borderTop: 'none',
                zIndex: 1000,
                minWidth: '140px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}
            >
              <button
                onClick={() => handleSensorSelect('flame')}
                className={`sensor-option ${tool === 'flame' ? 'active' : ''}`}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: 'none',
                  backgroundColor: tool === 'flame' ? '#ff6b35' : 'white',
                  color: tool === 'flame' ? 'white' : '#0F123F',
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderBottom: '1px solid #eee'
                }}
              >
                🔥 Flame Sensor
              </button>
              <button
                onClick={() => handleSensorSelect('smoke')}
                className={`sensor-option ${tool === 'smoke' ? 'active' : ''}`}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: 'none',
                  backgroundColor: tool === 'smoke' ? '#6c5ce7' : 'white',
                  color: tool === 'smoke' ? 'white' : '#0F123F',
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                💨 Smoke Sensor
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Display current sensor type if selected */}
      {(tool === 'flame' || tool === 'smoke') && (
        <div className="sensor-info" style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
          Selected: {tool === 'flame' ? '🔥 Flame Sensor' : '💨 Smoke Sensor'}
        </div>
      )}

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
    </div>
  );
};

export default ToolPanel;
