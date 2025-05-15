import React from 'react';

const SimulationPanel = ({
  tool,
  setTool,
  animationSpeed,
  setAnimationSpeed,
  fireSpreadInterval,
  setFireSpreadInterval,
  timer,
  runSimulation,
  stopFireSpread,
  isPaused,
  togglePause,
  resetSimulation
}) => (
  <div className="tools-container">
    <div className="tool-buttons">
      <button 
        onClick={() => setTool('fire')} 
        className={`button rounded ${tool === 'fire' ? 'button-red' : 'button-outline-red'}`}
      >
        Fire
      </button>
      
      <button 
        onClick={runSimulation}
        className="button button-blue rounded"
        style={{ marginTop: '10px' }}
      >
        Simulate
      </button>

      <div className="simulation-controls" style={{ marginTop: '10px', display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <button
          onClick={togglePause}
          className="button button-yellow rounded"
        >
          {isPaused ? 'Resume' : 'Pause'}
        </button>
        
        <button
          onClick={resetSimulation}
          className="button button-orange rounded"
        >
          Reset
        </button>
        
        <button 
          onClick={stopFireSpread}
          className="button button-red rounded"
        >
          Stop
        </button>
      </div>

      <div className="simulation-speed">
        <label htmlFor="speed-slider" className="speed-label">
          Simulation Speed:
        </label>
        <div className="slider-container">
          <span>Slow</span>
          <input
            id="speed-slider"
            type="range"
            min="100"
            max="1000"
            step="100"
            value={1100 - animationSpeed}
            onChange={(e) => setAnimationSpeed(1100 - parseInt(e.target.value))}
            className="speed-slider"
          />
          <span>Fast</span>
        </div>
      </div>

      <div className="simulation-speed">
        <label htmlFor="fire-interval" className="speed-label">
          Fire Spread Interval (s):
        </label>
        <input
          id="fire-interval"
          type="number"
          min="1"
          value={fireSpreadInterval}
          onChange={(e) => setFireSpreadInterval(Math.max(1, parseInt(e.target.value) || 1))}
          className="form-input"
          style={{ width: '60px', marginLeft: '10px' }}
        />
      </div>

      <div className="simulation-timer">
        <span>Simulation Timer: {timer}s</span>
      </div>
    </div>
  </div>
);

export default SimulationPanel;
