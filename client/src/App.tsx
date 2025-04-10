import React from 'react';
import logo from './logo.svg';
import './App.css';
import FloorPlanDesigner from './components/FloorPlanDesigner';
import FloorPlanSimulator from './components/FloorPlanSimulator';

function App() {
  return (
    <div>
      <FloorPlanDesigner />
      <FloorPlanSimulator />
    </div>
  );
}

export default App;
