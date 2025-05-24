import React from 'react';

const ToolPanel = ({ tool, handleToolChange, ledCount, nextLedLabel, resetLedPlacement }) => (
  <div className="p-4 space-y-4">
    <div className="flex space-x-2">
      <button
        onClick={() => handleToolChange('wall')}
        className={`px-4 py-2 border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${
          tool === 'wall'
            ? 'bg-yellow-500 text-black border-yellow-600 focus:ring-yellow-500'
            : 'bg-transparent text-gray-700 border-gray-300 hover:bg-gray-100 focus:ring-gray-500'
        }`}
      >
        Wall
      </button>
      <button
        onClick={() => handleToolChange('exit')}
        className={`px-4 py-2 border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${
          tool === 'exit'
            ? 'bg-red-500 text-white border-red-600 focus:ring-red-500'
            : 'bg-transparent text-gray-700 border-gray-300 hover:bg-gray-100 focus:ring-gray-500'
        }`}
      >
        Exit
      </button>
      <button
        onClick={() => handleToolChange('led')}
        className={`px-4 py-2 border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${
          tool === 'led'
            ? 'bg-green-500 text-white border-green-600 focus:ring-green-500'
            : 'bg-transparent text-gray-700 border-gray-300 hover:bg-gray-100 focus:ring-gray-500'
        }`}
      >
        LED
      </button>
    </div>

    {tool === 'led' && (
      <div className="p-4 bg-gray-100 rounded-md space-y-2">
        <span className="text-sm font-medium text-gray-700">LEDs placed: {ledCount}/4</span>
        {ledCount === 4 && (
          <button
            onClick={resetLedPlacement}
            className="px-3 py-1.5 border rounded-md text-xs font-medium bg-blue-500 text-white border-blue-600 hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Place Next Set
          </button>
        )}
        <div className="text-sm text-gray-600">
          Current LED Label: {nextLedLabel}
        </div>
      </div>
    )}
  </div>
);

export default ToolPanel;
