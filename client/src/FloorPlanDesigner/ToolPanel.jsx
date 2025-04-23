import React from 'react';

const ToolPanel = ({ tool, handleToolChange, ledCount, nextLedLabel, resetLedPlacement }) => (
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
  </div>
);

export default ToolPanel;
