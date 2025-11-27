import { useEffect, useRef } from 'react';
import MapComparisonSlider from './components/MapComparisonSlider';
import textMd from '../resources/geonim/text.md?raw';
import { parseMarkdown } from './utils/markdownParser';

const content = parseMarkdown(textMd);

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

  // Parse markdown bold syntax (**text**) and newlines into React elements
  const parseBoldText = (text) => {
    if (!text) return text;
    // First split by newlines to preserve them
    const lines = text.split('\n');
    return lines.flatMap((line, lineIdx) => {
      // Then handle bold text in each line
      const parts = line.split(/(\*\*[^*]+\*\*)/);
      const elements = parts.map((part, partIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={`${lineIdx}-${partIdx}`}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      // Add <br /> after each line except the last
      if (lineIdx < lines.length - 1) {
        elements.push(<br key={`${lineIdx}-br`} />);
      }
      return elements;
    });
  };

  // Render rich-text content with mixed text and images
  const renderRichTextContent = (content) => {
    const elements = [];
    let textBuffer = [];

    const flushTextBuffer = () => {
      if (textBuffer.length > 0) {
        elements.push(
          <div key={`text-${elements.length}`} className="rich-text-section">
            {textBuffer.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>
        );
        textBuffer = [];
      }
    };

    content.forEach((item, idx) => {
      if (item.type === 'paragraph') {
        // parseBoldText handles both bold syntax and newlines
        textBuffer.push(parseBoldText(item.text));
      } else if (item.type === 'image') {
        flushTextBuffer();
        const positionClass = `image-${item.position || 'full'}`;
        elements.push(
          <img
            key={`img-${idx}`}
            src={item.src}
            alt={item.alt}
            className={`rich-image ${positionClass}`}
            onLoad={handleImageLoad}
          />
        );
      } else if (item.type === 'image-group') {
        flushTextBuffer();
        elements.push(
          <MapComparisonSlider
            key={`slider-${idx}`}
            imageBefore={item.images[0].src}
            imageAfter={item.images[1].src}
            labelBefore={item.images[0].label}
            labelAfter={item.images[1].label}
            description={item.description}
          />
        );
      } else if (item.type === 'quote') {
        flushTextBuffer();
        elements.push(
          <p
            key={`quote-${idx}`}
            className="rich-quote"
            style={{
              fontStyle: 'italic',
              padding: '16px',
              background: 'rgba(212, 165, 116, 0.1)',
              borderRight: '3px solid var(--accent-gold)',
              margin: '16px 0'
            }}
          >
            {parseBoldText(item.text)}
          </p>
        );
      }
    });

    flushTextBuffer();
    return elements;
  };

  // Render section blocks - intelligently combines images with text
  const renderSectionBlocks = (blocks) => {
    return blocks.map((block, blockIndex) => {
      switch (block.type) {
        case 'rich-text':
          return (
            <div key={blockIndex} className="timeline-card rich-text-card">
              <div className="card-content">
                {renderRichTextContent(block.content)}
              </div>
            </div>
          );

        case 'text':
          return (
            <div key={blockIndex} className="timeline-card">
              <div className="card-content">
                <p>{parseBoldText(block.content)}</p>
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
    });
  };


  return (
    <div className="timeline-container">
      {/* Timeline vertical line */}
      <div className="timeline-line" />

      {/* Intro Section */}
      {content.intro && (
        <div className="timeline-card intro-card">
          <div className="card-content">
            <p style={{
              fontSize: '16px',
              fontStyle: 'italic',
              color: 'rgba(0, 0, 0, 0.7)',
              textAlign: 'center',
              margin: '0'
            }}>
              {content.intro.text}
            </p>
          </div>
        </div>
      )}

      {/* Title Section */}
      <div className="timeline-card">
        <div className="card-content">
          <h1 style={{
            fontSize: '28px',
            fontWeight: 700,
            margin: '0',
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
