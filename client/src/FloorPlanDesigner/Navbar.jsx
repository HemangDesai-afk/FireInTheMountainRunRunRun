import React from 'react';

const Navbar = ({ mode, switchMode }) => (
  <nav className="navbar" style={{ border: 'none', margin: '0', paddingTop: '1em', backgroundColor: 'black' }}>
    <div className="container" style={{ margin: '0', padding: '1em 0' }}>
      <div
        className="tabs-container"
        style={{
          position: 'relative',
          display: 'inline-block',
          background: '#0F123F',
          borderRadius: '1em',
          padding: '0.2em',
          overflow: 'hidden',
        }}
      >
        <div
          className="slider"
          style={{
            position: 'absolute',
            top: '0',
            left: mode === 'plan' ? '0' : '50%',
            width: mode=== 'plan' ? '40%' : '60%',
            height: '100%',
            backgroundColor: 'white',
            borderRadius: '1em',
            transition: 'left 0.3s ease',
          }}
        ></div>
        <button
          onClick={() => switchMode('plan')}
          className={`tab-button ${mode === 'plan' ? 'active' : ''}`}
          style={{
            position: 'relative',
            zIndex: '1',
            border: 'none',
            margin: '0',
            padding: '0.5em 1em',
            fontSize: '1.5em',
            backgroundColor: 'transparent',
            borderRadius: '1em',
            color: mode === 'plan' ? 'black' : 'white',
            transition: 'color 0.3s ease',
          }}
        >
          Plan
        </button>
        <button
          onClick={() => switchMode('simulate')}
          className={`tab-button ${mode === 'simulate' ? 'active' : ''}`}
          style={{
            position: 'relative',
            zIndex: '1',
            border: 'none',
            margin: '0',
            padding: '0.5em 1em',
            paddingLeft: '2.5em',
            fontSize: '1.5em',
            backgroundColor: 'transparent',
            borderRadius: '1em',
            color: mode === 'simulate' ? 'black' : 'white',
            transition: 'color 0.3s ease',
          }}
        >
          Simulate
        </button>
      </div>
    </div>
  </nav>
);

export default Navbar;