import React from 'react';

const GridControls = ({ gridWidth, gridHeight, inputGridWidth, inputGridHeight, setInputGridWidth, setInputGridHeight, resizeGrid }) => (
  <div className="form-row" style={{display: 'flex', flexWrap: 'nowrap'}}>
    <label className="form-group">
      <span className="form-label" style={{color:"black"}}>Width:</span>
      <input
        type="number"
        min="1"
        value={inputGridWidth}
        onChange={(e) => setInputGridWidth(Math.max(1, parseInt(e.target.value) || 1))}
        className="form-input"
      />
    </label>
    <label className="form-group">
      <span className="form-label" style={{color:"black"}}>Height:</span>
      <input
        type="number"
        min="1"
        value={inputGridHeight}
        onChange={(e) => setInputGridHeight(Math.max(1, parseInt(e.target.value) || 1))}
        className="form-input"
      />
    </label>
    <button 
      onClick={resizeGrid}
      className="button button-outline-blue rounded"
      style={{backgroundColor:'#bdf4ff', color:'#0F123F', border: '2px solid #0F123F', fontWeight: '600'}}
    >
      Apply
    </button>
  </div>
);

export default GridControls;
