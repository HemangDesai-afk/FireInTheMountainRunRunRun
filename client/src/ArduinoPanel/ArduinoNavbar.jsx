import React from 'react';

const ArduinoNavbar = ({ mode, switchMode }) => (
  <nav className="bg-black p-4 flex justify-between items-center">
    {/* Arduino Control Panel Title */}
    <span className="text-xl font-semibold text-white">Arduino Control Panel</span>

    {/* Tabs for Plan and Sensors */}
    <div className="relative inline-block bg-gray-800 rounded-lg p-1 overflow-hidden">
      <div
        className={`absolute top-0 h-full bg-white rounded-lg transition-all duration-300 ease-in-out ${
          mode === 'plan' ? 'left-0 w-1/2' : 'left-1/2 w-1/2' // Adjust width based on number of tabs
        }`}
      ></div>
      <button
        onClick={() => switchMode('plan')}
        className={`relative z-10 border-none m-0 py-2 px-6 text-lg bg-transparent rounded-lg transition-colors duration-300 ease-in-out ${
          mode === 'plan' ? 'text-black' : 'text-white'
        }`}
      >
        Plan
      </button>
      <button
        onClick={() => switchMode('sensors')}
        className={`relative z-10 border-none m-0 py-2 px-6 text-lg bg-transparent rounded-lg transition-colors duration-300 ease-in-out ${
          mode === 'sensors' ? 'text-black' : 'text-white'
        }`}
      >
        Sensors
      </button>
    </div>
  </nav>
);

export default ArduinoNavbar;
