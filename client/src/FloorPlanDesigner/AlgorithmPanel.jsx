import React, { useState, useEffect } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

const ItemType = {
  ALGORITHM: 'algorithm',
};

const DraggableAlgorithm = ({ item, index, moveAlgorithm, handleRemove, setIsDragging }) => {
  const [{ isDragging }, ref] = useDrag({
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
      className={`algorithm-box ${isDragging ? 'dragging' : ''}`}
      style={isDragging ? { opacity: 0.25 } : {}}
    >
      <span>{item.algorithm} - {item.variant}</span>
      <div
        className="remove-button"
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
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.innerHTML = `
      @keyframes jiggle {
        0% {
          transform: translateX(-0.7px);
        }
        100% {
          transform: translateX(0.7px);
        }
      }
      .algorithm-panel.dragging .algorithm-box:not(.dragging) {
        animation: jiggle 0.2s infinite;
      }
    `;
    document.head.appendChild(styleElement);
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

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
      setAvailableAlgorithms([...availableAlgorithms, removed.algorithm]);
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
        <div className={`algorithm-panel ${isDragging ? 'dragging' : ''}`}  style={{backgroundColor: '#0F123F', color:'#E6EDFF'}} >
            {selectedAlgorithms.map((item, index) => (
                <DraggableAlgorithm
                    key={`${item.algorithm}-${item.variant}`}
                    item={item}
                    index={index}
                    moveAlgorithm={moveAlgorithm}
                    handleRemove={handleRemoveAlgorithm}
                    setIsDragging={setIsDragging}
                />
            ))}
            {isAdding ? (
                <div className={`add-algorithm-box ${isDragging ? 'jiggle-me' : ''}`} style={{display: 'flex', flexDirection: 'column', gap: '1em'}}>
                    <select 
                        value={newAlgorithm} 
                        onChange={(e) => setNewAlgorithm(e.target.value)} 
                        className="dropdown"
                    >
                        <option value="" disabled>Select Algorithm</option>
                        {availableAlgorithms.map(algo => (
                            <option key={algo} value={algo}>{algo}</option>
                        ))}
                    </select>
                    <select 
                        value={newVariant} 
                        onChange={(e) => setNewVariant(e.target.value)} 
                        className="dropdown"
                    >
                        <option value="" disabled>Select Variant</option>
                        {newAlgorithm && Object.keys(algorithmRoutes[newAlgorithm])
                            .filter(variant => !selectedAlgorithms.some(item => item.algorithm === newAlgorithm && item.variant === variant))
                            .map(variant => (
                                <option key={variant} value={variant}>{variant}</option>
                            ))}
                    </select>
                    <button onClick={handleAddAlgorithm} className="button button-green" style={{backgroundColor: '#59f7e5', border: '2px solid #0F123F', borderRadius: '1em', fontWeight: '600'}}>Add</button>
                </div>
            ) : (
                <div className={`add-algorithm-placeholder ${isDragging ? 'jiggle-me' : ''}`} onClick={() => setIsAdding(true)} style={{backgroundColor: '#0F123F', color:'#E6EDFF'}}>
                    <span>Add Algorithm</span>
                </div>
            )}
        </div>
    </DndProvider>
);
};

export default AlgorithmPanel;
