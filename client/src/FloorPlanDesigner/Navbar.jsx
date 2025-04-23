import React from 'react';

const Navbar = ({ mode, switchMode }) => (
  <nav className="navbar">
    <div className="container">
      <span className="navbar-title">Design Control Panel</span>
      <div className="tabs-container">
        <div className="tabs">
          <button 
            onClick={() => switchMode('plan')} 
            className={`tab-button ${mode === 'plan' ? 'active' : ''}`}
          >
            Plan
          </button>
          <button 
            onClick={() => switchMode('simulate')} 
            className={`tab-button ${mode === 'simulate' ? 'active' : ''}`}
          >
            Simulate
          </button>
        </div>
      </div>
    </div>
  </nav>
);

export default Navbar;
