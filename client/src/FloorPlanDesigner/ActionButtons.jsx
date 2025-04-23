import React from 'react';

const ActionButtons = ({ exportFloorPlan, resetGrid, loadFloorPlan }) => (
  <div className="export-container">
    <button 
      onClick={exportFloorPlan} 
      className="export-button rounded"
    >
      Export Floor Plan
    </button>
    <button 
      onClick={resetGrid} 
      className="reset-button rounded"
    >
      Reset Grid
    </button>
    <button 
      onClick={loadFloorPlan} 
      className="load-button rounded"
    > 
      Load Floor Plan 
    </button>
  </div>
);

export default ActionButtons;
