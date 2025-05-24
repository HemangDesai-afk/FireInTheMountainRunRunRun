import React from 'react';

const GridControls = ({ gridWidth, gridHeight, inputGridWidth, inputGridHeight, setInputGridWidth, setInputGridHeight, resizeGrid }) => (
  <div className="flex flex-nowrap items-center space-x-4">
    <label className="flex items-center space-x-2">
      <span className="text-sm font-medium text-gray-700">Width:</span>
      <input
        type="number"
        min="1"
        value={inputGridWidth}
        onChange={(e) => setInputGridWidth(Math.max(1, parseInt(e.target.value) || 1))}
        className="block w-20 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
      />
    </label>
    <label className="flex items-center space-x-2">
      <span className="text-sm font-medium text-gray-700">Height:</span>
      <input
        type="number"
        min="1"
        value={inputGridHeight}
        onChange={(e) => setInputGridHeight(Math.max(1, parseInt(e.target.value) || 1))}
        className="block w-20 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
      />
    </label>
    <button
      onClick={resizeGrid}
      className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
    >
      Apply
    </button>
  </div>
);

export default GridControls;
