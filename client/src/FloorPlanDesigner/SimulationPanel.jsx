import React from 'react';
import './styles/SimulationPanel.css';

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
    <div className="tool-buttons" style={{justifyContent: 'space-between', alignItems: 'center', marginTop: '10px'}}>
      <button 
        onClick={() => setTool('fire')} 
        className='SimulationPanel_Button'
        style={{ backgroundColor: '#ff9061', color: '#0F123F', padding: "1em 5em", fontWeight: '700', border: '1.5px solid #0F123F', borderRadius: '1em'}}
      >
        Fire
      </button>
      
      <button 
        onClick={runSimulation}
        className='SimulationPanel_Button'
        style={{ backgroundColor: '#f9f1c8', color: '#0F123F', padding: "1em 5em", fontWeight: '700', border: '1.5px solid #0F123F' ,borderRadius: '1em'}}
      >
        Simulate
      </button>

    </div>

    <div className='tool-buttons' style={{alignItems: 'center'}}>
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
    </div>

    <div className="simulation-controls" style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
        <button
          onClick={togglePause}
          className='SimulationPanel_Button'
          style={{ backgroundColor: '#cdffb8', color: '#0F123F', padding: "1em 0.75em", fontWeight: '700', border: '1.5px solid #0F123F' ,borderRadius: '1em', letterSpacing: '0em', fontSize: '0.9em'}}

        >
          {isPaused ? 'Resume' : 'Pause'}
        </button>
        
        <button
          onClick={resetSimulation}
          className='SimulationPanel_Button'
          style={{ backgroundColor: '#c8caf9', color: '#0F123F', padding: "1em 0.75em", fontWeight: '700', border: '1.5px solid #0F123F' ,borderRadius: '1em', letterSpacing: '0em', fontSize: '0.9em'}}

        >
          Reset
        </button>
        
        <button 
          onClick={stopFireSpread}
          className='SimulationPanel_Button'
          style={{ backgroundColor: '#f5566b', color: '#0F123F', padding: "1em 0.75em", fontWeight: '700', border: '1.5px solid #0F123F' ,borderRadius: '1em', letterSpacing: '0em', fontSize: '0.9em'}}

        >
          Stop
        </button>
      </div>

    <div className="simulation-timer" style={{padding: '0.75em', backgroundColor: '#ffb8c2', color: '#0F123F', border: '1.5px solid #0F123F', borderRadius: '1em'}}>
      <span >Simulation Timer: {timer}s</span>
    </div>
  </div>
);

export default SimulationPanel;
