import React from 'react';

const ArduinoNavbar = ({ mode, switchMode }) => (
  <nav className="navbar">
    <div className="container">
      <span className="navbar-title">Arduino Control Panel</span>
      <div className="tabs-container">
        <div className="tabs">
          <button 
            onClick={() => switchMode('plan')} 
            className={`tab-button ${mode === 'plan' ? 'active' : ''}`}
          >
            Plan
          </button>
          <button 
            onClick={() => switchMode('sensors')} 
            className={`tab-button ${mode === 'sensors' ? 'active' : ''}`}
          >
            Sensors
          </button>
        </div>
      </div>
    </div>
  </nav>
);

export default ArduinoNavbar;
