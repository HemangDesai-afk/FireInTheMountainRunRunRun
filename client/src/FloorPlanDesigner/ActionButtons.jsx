import React from 'react';

const ActionButtons = ({ exportFloorPlan, resetGrid, loadFloorPlan }) => (
  <div className="flex space-x-3 p-4">
    <button
      onClick={exportFloorPlan}
      className="px-4 py-2 border border-transparent rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 text-white bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
    >
      Export Floor Plan
    </button>
    <button
      onClick={resetGrid}
      className="px-4 py-2 border border-transparent rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 text-white bg-red-600 hover:bg-red-700 focus:ring-red-500"
    >
      Reset Grid
    </button>
    <button
      onClick={loadFloorPlan}
      className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 text-gray-700 bg-gray-200 hover:bg-gray-300 focus:ring-gray-500"
    >
      Load Floor Plan
    </button>
  </div>
);

export default ActionButtons;
