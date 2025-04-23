import React from 'react';

const GridControls = ({ gridWidth, gridHeight, setGridWidth, setGridHeight, resizeGrid }) => (
  <div className="form-row">
    <label className="form-group">
      <span className="form-label">Width:</span>
      <input
        type="number"
        min="1"
        value={gridWidth}
        onChange={(e) => setGridWidth(Math.max(1, parseInt(e.target.value) || 1))}
        className="form-input"
      />
    </label>
    <label className="form-group">
      <span className="form-label">Height:</span>
      <input
        type="number"
        min="1"
        value={gridHeight}
        onChange={(e) => setGridHeight(Math.max(1, parseInt(e.target.value) || 1))}
        className="form-input"
      />
    </label>
    <button 
      onClick={() => resizeGrid(gridWidth, gridHeight)}
      className="button button-outline-blue rounded"
    >
      Apply Size
    </button>
  </div>
);

export default GridControls;
