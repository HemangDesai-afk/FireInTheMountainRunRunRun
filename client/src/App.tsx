import './App.css';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import FloorPlanDesigner from './FloorPlanDesigner/FloorPlanDesigner';
import ArduinoPanel from './ArduinoPanel/ArduinoPanel';

function App() {
  return (
    <Router>
        <Routes>
          <Route path="/" element={<FloorPlanDesigner />} />
          <Route path="/arduino" element={<ArduinoPanel />} />
        </Routes>
    </Router>
  );
}

export default App;
