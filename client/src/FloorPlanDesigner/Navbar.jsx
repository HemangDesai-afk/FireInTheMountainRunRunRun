import React from 'react';

const Navbar = ({ mode, switchMode }) => (
  <nav className="bg-black p-4">
    <div className="mx-auto flex justify-center">
      <div className="relative inline-block bg-gray-800 rounded-lg p-1 overflow-hidden">
        <div
          className={`absolute top-0 h-full bg-white rounded-lg transition-all duration-300 ease-in-out ${
            mode === 'plan' ? 'left-0 w-2/5' : 'left-1/2 w-3/5'
          }`}
        ></div>
        <button
          onClick={() => switchMode('plan')}
          className={`relative z-10 border-none m-0 py-2 px-4 text-lg bg-transparent rounded-lg transition-colors duration-300 ease-in-out ${
            mode === 'plan' ? 'text-black' : 'text-white'
          }`}
        >
          Plan
        </button>
        <button
          onClick={() => switchMode('simulate')}
          className={`relative z-10 border-none m-0 py-2 px-6 text-lg bg-transparent rounded-lg transition-colors duration-300 ease-in-out ${
            mode === 'simulate' ? 'text-black' : 'text-white'
          }`}
        >
          Simulate
        </button>
      </div>
    </div>
  </nav>
);

export default Navbar;