import React, { useState } from 'react'; // Removed useEffect
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

const ItemType = {
  ALGORITHM: 'algorithm',
};

const DraggableAlgorithm = ({ item, index, moveAlgorithm, handleRemove, setIsDragging }) => {
  const [{ isDragging: isCurrentlyDragging }, ref] = useDrag({ // Renamed isDragging to avoid conflict
    type: ItemType.ALGORITHM,
    item: () => {
      setIsDragging(true);
      return { index };
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    end: () => setIsDragging(false),
  });

  const [, drop] = useDrop({
    accept: ItemType.ALGORITHM,
    hover: (draggedItem) => {
      if (draggedItem.index !== index) {
        moveAlgorithm(draggedItem.index, index);
        draggedItem.index = index;
      }
    },
  });

  return (
    <div
      ref={(node) => ref(drop(node))}
      className={`flex items-center justify-between p-3 mb-2 bg-gray-700 rounded-md shadow cursor-move ${
        isCurrentlyDragging ? 'opacity-50' : ''
      }`}
    >
      <span>{item.algorithm} - {item.variant}</span>
      <div
        className="ml-2 text-red-400 hover:text-red-300 cursor-pointer text-lg"
        onClick={() => handleRemove(index)}
      >
        ✕
      </div>
    </div>
  );
};

const AlgorithmPanel = ({ algorithmRoutes, selectedAlgorithms, setSelectedAlgorithms }) => {
  const [availableAlgorithms, setAvailableAlgorithms] = useState(Object.keys(algorithmRoutes));
  const [isAdding, setIsAdding] = useState(false);
  const [newAlgorithm, setNewAlgorithm] = useState('');
  const [newVariant, setNewVariant] = useState('');
  const [isDragging, setIsDragging] = useState(false); // This state is for the panel, not individual items

  // Removed useEffect for jiggle animation

  const handleAddAlgorithm = () => {
    if (newAlgorithm && newVariant) {
      const updatedAlgorithms = [...selectedAlgorithms, { algorithm: newAlgorithm, variant: newVariant }];
      setSelectedAlgorithms(updatedAlgorithms);

      const selectedVariants = updatedAlgorithms
        .filter(item => item.algorithm === newAlgorithm)
        .map(item => item.variant);

      if (selectedVariants.length === Object.keys(algorithmRoutes[newAlgorithm]).length) {
        setAvailableAlgorithms(availableAlgorithms.filter(algo => algo !== newAlgorithm));
      }

      setNewAlgorithm('');
      setNewVariant('');
      setIsAdding(false);
    }
  };

  const handleRemoveAlgorithm = (index) => {
    const removed = selectedAlgorithms[index];
    const updatedAlgorithms = selectedAlgorithms.filter((_, i) => i !== index);
    setSelectedAlgorithms(updatedAlgorithms);

    const remainingVariants = updatedAlgorithms
      .filter(item => item.algorithm === removed.algorithm)
      .map(item => item.variant);

    if (remainingVariants.length < Object.keys(algorithmRoutes[removed.algorithm]).length) {
      if (!availableAlgorithms.includes(removed.algorithm)) { // Ensure not to add duplicates
        setAvailableAlgorithms([...availableAlgorithms, removed.algorithm]);
      }
    }
  };

  const moveAlgorithm = (fromIndex, toIndex) => {
    const updatedAlgorithms = [...selectedAlgorithms];
    const [movedItem] = updatedAlgorithms.splice(fromIndex, 1);
    updatedAlgorithms.splice(toIndex, 0, movedItem);
    setSelectedAlgorithms(updatedAlgorithms);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className={`p-4 bg-gray-800 text-gray-100 rounded-lg shadow-lg ${isDragging ? 'border-2 border-blue-500' : ''}`}>
        {selectedAlgorithms.map((item, index) => (
          <DraggableAlgorithm
            key={`${item.algorithm}-${item.variant}-${index}`} // Added index to key for potential duplicates if allowed
            item={item}
            index={index}
            moveAlgorithm={moveAlgorithm}
            handleRemove={handleRemoveAlgorithm}
            setIsDragging={setIsDragging}
          />
        ))}
        {isAdding ? (
          <div className="p-3 space-y-3 bg-gray-700 rounded-md shadow">
            <select
              value={newAlgorithm}
              onChange={(e) => {
                setNewAlgorithm(e.target.value);
                setNewVariant(''); // Reset variant when algorithm changes
              }}
              className="block w-full p-2 bg-gray-600 border border-gray-500 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-100"
            >
              <option value="" disabled>Select Algorithm</option>
              {availableAlgorithms.sort().map(algo => ( // Sort for consistent order
                <option key={algo} value={algo}>{algo}</option>
              ))}
            </select>
            <select
              value={newVariant}
              onChange={(e) => setNewVariant(e.target.value)}
              className="block w-full p-2 bg-gray-600 border border-gray-500 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-100"
              disabled={!newAlgorithm} // Disable if no algorithm is selected
            >
              <option value="" disabled>Select Variant</option>
              {newAlgorithm &&
                Object.keys(algorithmRoutes[newAlgorithm])
                  .filter(
                    (variant) =>
                      !selectedAlgorithms.some(
                        (item) => item.algorithm === newAlgorithm && item.variant === variant
                      )
                  )
                  .sort() // Sort for consistent order
                  .map((variant) => (
                    <option key={variant} value={variant}>{variant}</option>
                  ))}
            </select>
            <button
              onClick={handleAddAlgorithm}
              className="w-full px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-green-500"
              disabled={!newAlgorithm || !newVariant} // Disable if no algorithm or variant selected
            >
              Add
            </button>
            <button
              onClick={() => setIsAdding(false)}
              className="w-full mt-2 px-4 py-2 border border-gray-500 rounded-md shadow-sm text-sm font-medium text-gray-300 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-gray-500"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div
            className="p-3 text-center bg-gray-700 rounded-md shadow cursor-pointer hover:bg-gray-600"
            onClick={() => setIsAdding(true)}
          >
            <span>+ Add Algorithm</span>
          </div>
        )}
      </div>
    </DndProvider>
  );
};

export default AlgorithmPanel;
