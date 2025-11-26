import { useState, useRef, useEffect, useCallback } from 'react';

const MapComparisonSlider = ({ imageBefore, imageAfter, labelBefore, labelAfter }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

  const handleMove = useCallback((clientX) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    // For RTL: calculate from the right edge
    const x = rect.right - clientX;
    const position = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(position);
  }, []);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      e.preventDefault();
      handleMove(e.clientX);
    }
  }, [isDragging, handleMove]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleTouchMove = useCallback((e) => {
    e.preventDefault();
    if (e.touches.length > 0) {
      setIsDragging(true);
      handleMove(e.touches[0].clientX);
    }
  }, [handleMove]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      const moveHandler = (e) => handleMouseMove(e);
      const upHandler = () => handleMouseUp();

      document.addEventListener('mousemove', moveHandler);
      document.addEventListener('mouseup', upHandler);

      return () => {
        document.removeEventListener('mousemove', moveHandler);
        document.removeEventListener('mouseup', upHandler);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleContainerClick = useCallback((e) => {
    if (e.target.closest('.slider-handle')) return;
    handleMove(e.clientX);
  }, [handleMove]);

  return (
    <div className="map-comparison-wrapper">
      <div className="map-comparison-title">
        השוואת מפות: {labelBefore} ← {labelAfter}
      </div>

      <div
        ref={containerRef}
        className="map-comparison-container"
        onClick={handleContainerClick}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          '--slider-position': `${sliderPosition}%`,
          position: 'relative',
          height: '400px'
        }}
      >
        {/* Before image (background) */}
        <img
          src={imageBefore}
          alt={labelBefore}
          className="map-comparison-image map-before"
          draggable="false"
        />

        {/* After image (clipped overlay) */}
        <img
          src={imageAfter}
          alt={labelAfter}
          className="map-comparison-image map-after"
          draggable="false"
        />

        {/* Slider handle */}
        <div
          className="slider-handle"
          onMouseDown={handleMouseDown}
          onTouchStart={handleMouseDown}
        />
      </div>

      <div className="map-labels">
        <span>{labelAfter}</span>
        <span>{labelBefore}</span>
      </div>
    </div>
  );
};

export default MapComparisonSlider;
