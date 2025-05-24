import React from 'react';

const ArduinoToolPanel = ({ tool, handleToolChange, ledCount, nextLedLabel, resetLedPlacement, selectedSensorType, handleSensorTypeChange }) => (
  <div className="p-4 space-y-4 bg-white rounded-lg shadow">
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
      <button
        onClick={() => handleToolChange('sensor')}
        className={`px-4 py-2 border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${
          tool === 'sensor'
            ? 'bg-orange-500 text-white border-orange-600 focus:ring-orange-500'
            : 'bg-transparent text-gray-700 border-gray-300 hover:bg-gray-100 focus:ring-gray-500'
        }`}
      >
        Sensor
      </button>
    </div>

    {tool === 'led' && (
      <div className="p-4 bg-gray-50 rounded-md space-y-2 border border-gray-200">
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
    
    {tool === 'sensor' && (
      <div className="p-4 bg-gray-50 rounded-md space-y-3 border border-gray-200">
        <label htmlFor="sensor-type-select" className="text-sm font-medium text-gray-700 block mb-1">
          Select Sensor Type:
        </label>
        <select 
          id="sensor-type-select"
          value={selectedSensorType}
          onChange={handleSensorTypeChange}
          className="block w-full p-2 border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white"
        >
          <option value="temperature">Temperature Sensor</option>
          <option value="humidity">Humidity Sensor</option>
          <option value="smoke">Smoke Detector</option>
          <option value="motion">Motion Sensor</option>
        </select>
        <span className="text-xs text-gray-500 block mt-1">Place selected sensor on the floor plan.</span>
      </div>
    )}
  </div>
);

export default ArduinoToolPanel;
