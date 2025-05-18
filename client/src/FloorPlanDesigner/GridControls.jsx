import React from 'react';

const GridControls = ({ gridWidth, gridHeight, setGridWidth, setGridHeight, resizeGrid }) => (
  <div className="form-row" style={{display: 'flex', flexWrap: 'nowrap'}}>
    <label className="form-group">
      <span className="form-label" style={{color:"black"}}>Width:</span>
      <input
        type="number"
        min="1"
        value={gridWidth}
        onChange={(e) => setGridWidth(Math.max(1, parseInt(e.target.value) || 1))}
        className="form-input"
      />
    </label>
    <label className="form-group">
      <span className="form-label" style={{color:"black"}}>Height:</span>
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
      style={{backgroundColor:'#bdf4ff', color:'#0F123F', border: '2px solid #0F123F', fontWeight: '600'}}
    >
      Apply
    </button>
  </div>
);

export default GridControls;
