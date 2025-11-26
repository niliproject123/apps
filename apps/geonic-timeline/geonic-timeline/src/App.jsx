import { useEffect, useRef } from 'react';
import MapComparisonSlider from './components/MapComparisonSlider';
import { content } from './data/content';

function App() {
  const observerRef = useRef(null);

  useEffect(() => {
    // Intersection Observer for scroll animations
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate');
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    // Observe all cards and badges
    const elements = document.querySelectorAll('.timeline-card, .timeline-badge');
    elements.forEach((el) => observerRef.current.observe(el));

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  // Handle image load
  const handleImageLoad = (e) => {
    e.target.classList.add('loaded');
  };

  // Render section blocks - intelligently combines images with text
  const renderSectionBlocks = (blocks) => {
    const renderedBlocks = [];
    let i = 0;

    while (i < blocks.length) {
      const block = blocks[i];
      const nextBlock = blocks[i + 1];
      const prevBlock = i > 0 ? blocks[i - 1] : null;

      // Case 1: Image at start + text after it
      if (i === 0 && block.type === 'image' && nextBlock?.type === 'text') {
        renderedBlocks.push(
          <div key={`combined-${i}`} className="timeline-card">
            <div className="card-image-container">
              <img
                src={block.src}
                alt={block.alt}
                className="card-image"
                onLoad={handleImageLoad}
              />
            </div>
            <div className="card-content">
              {nextBlock.content.split('\n\n').map((paragraph, pIndex) => (
                <p key={pIndex}>{paragraph}</p>
              ))}
            </div>
          </div>
        );
        i += 2; // Skip next block as it's already rendered
      }
      // Case 2: Text + image in middle (image not at start, not at end)
      else if (block.type === 'text' && nextBlock?.type === 'image' && i + 2 < blocks.length) {
        renderedBlocks.push(
          <div key={`combined-${i}`} className="timeline-card">
            <div className="card-content">
              {block.content.split('\n\n').map((paragraph, pIndex) => (
                <p key={pIndex}>{paragraph}</p>
              ))}
            </div>
            <div className="card-image-container">
              <img
                src={nextBlock.src}
                alt={nextBlock.alt}
                className="card-image"
                onLoad={handleImageLoad}
              />
            </div>
          </div>
        );
        i += 2; // Skip next block as it's already rendered
      }
      // Case 3: Text + image at end of section
      else if (block.type === 'text' && nextBlock?.type === 'image' && i + 2 >= blocks.length) {
        renderedBlocks.push(
          <div key={`combined-${i}`} className="timeline-card">
            <div className="card-content">
              {block.content.split('\n\n').map((paragraph, pIndex) => (
                <p key={pIndex}>{paragraph}</p>
              ))}
            </div>
            <div className="card-image-container">
              <img
                src={nextBlock.src}
                alt={nextBlock.alt}
                className="card-image"
                onLoad={handleImageLoad}
              />
            </div>
          </div>
        );
        i += 2; // Skip next block as it's already rendered
      }
      // Default: Render block normally
      else {
        renderedBlocks.push(renderBlock(block, i));
        i++;
      }
    }

    return renderedBlocks;
  };

  // Render different block types
  const renderBlock = (block, blockIndex) => {
    switch (block.type) {
      case 'text':
        return (
          <div key={blockIndex} className="timeline-card">
            <div className="card-content">
              {block.content.split('\n\n').map((paragraph, pIndex) => (
                <p key={pIndex}>{paragraph}</p>
              ))}
            </div>
          </div>
        );

      case 'image':
        return (
          <div key={blockIndex} className="timeline-card">
            <div className="card-image-container">
              <img
                src={block.src}
                alt={block.alt}
                className="card-image"
                onLoad={handleImageLoad}
              />
            </div>
          </div>
        );

      case 'slider':
        return (
          <MapComparisonSlider
            key={blockIndex}
            imageBefore={block.before.src}
            imageAfter={block.after.src}
            labelBefore={block.titleBefore}
            labelAfter={block.titleAfter}
          />
        );

      case 'quote':
        return (
          <div key={blockIndex} className="timeline-card">
            <div className="card-content">
              <p style={{
                fontStyle: 'italic',
                padding: '16px',
                background: 'rgba(212, 165, 116, 0.1)',
                borderRight: '3px solid var(--accent-gold)',
                margin: '16px 0'
              }}>
                {block.content}
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="timeline-container">
      {/* Timeline vertical line */}
      <div className="timeline-line" />

      {/* Title Section */}
      <div className="timeline-card">
        <div className="card-content">
          <h1 style={{
            fontSize: '28px',
            fontWeight: 700,
            marginBottom: '16px',
            textAlign: 'center'
          }}>
            {content.title}
          </h1>
        </div>
      </div>

      {/* Render all sections */}
      {content.sections.map((section, sectionIndex) => (
        <div key={sectionIndex}>
          {/* Section Badge */}
          <div className="timeline-badge">
            {section.year && <div className="timeline-year">{section.year}</div>}
            <div className="timeline-badge-pill">{section.badge}</div>
          </div>

          {/* Section Blocks */}
          {renderSectionBlocks(section.blocks)}
        </div>
      ))}
    </div>
  );
}

export default App;
