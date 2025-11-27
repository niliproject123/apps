/**
 * Runtime Markdown Parser
 * Converts text.md into the same structure as content.js
 * Validates images and logs missing ones to console
 */

/**
 * Extract year range from heading like "## Title (600-900)" or "## Title (680–752)"
 * @param {string} heading - The markdown heading
 * @returns {string} - Year range like "600-900" or empty string
 */
function extractYearFromHeading(heading) {
  // Try matching: (600-900) or (680–752) with en-dash
  const match = heading.match(/\((\d+)[–-](\d+)\)\s*$/);
  if (match) {
    return `${match[1]}-${match[2]}`;
  }
  return '';
}

/**
 * Extract badge (title without year) from heading
 * @param {string} heading - The markdown heading
 * @returns {string} - Title without year range
 */
function extractBadgeFromHeading(heading) {
  return heading.replace(/\s*\(\d+-\d+\)\s*$/, '').trim();
}

/**
 * Parse image markdown syntax
 * @param {string} line - Line containing image syntax
 * @returns {object|null} - { src, alt } or null if not an image
 */
function processImageLine(line) {
  const match = line.match(/!\[([^\]]*)\]\(([^)]+)\)/);
  if (match) {
    let src = match[2];
    const alt = match[1] || '';

    // Normalize path to /images/ format
    if (!src.startsWith('/images/')) {
      const filename = src.split('/').pop();
      src = `../resources/geonim/images/${filename}`;
    }

    return { src, alt };
  }
  return null;
}

/**
 * Check if a line is an image
 * @param {string} line - Line to check
 * @returns {boolean}
 */
function isImageLine(line) {
  return line.trim().startsWith('![');
}

/**
 * Check if a line is a heading of specific level
 * @param {string} line - Line to check
 * @param {number} level - Heading level (1, 2, etc.)
 * @returns {boolean}
 */
function isHeading(line, level) {
  const prefix = '#'.repeat(level) + ' ';
  return line.startsWith(prefix);
}

/**
 * Validate that an image exists and log if missing
 * @param {string} src - Image source path
 */
function validateImage(src) {
  // Try to fetch the image to check if it exists
  // This runs client-side, so we can use fetch
  fetch(src, { method: 'HEAD' })
    .catch(() => {
      console.warn(`⚠️ Missing image: ${src}`);
    });
}

/**
 * Parse the entire markdown file
 * @param {string} markdown - Raw markdown content
 * @returns {object} - Content object matching content.js structure
 */
export function parseMarkdown(markdown) {
  const lines = markdown.split('\n');

  let mainTitle = '';
  let introText = '';
  const sections = [];
  let currentSection = null;
  let inIntro = true;

  // First pass: extract title and sections
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Main title (# heading)
    if (isHeading(line, 1)) {
      mainTitle = line.substring(2).trim();
      i++;
      continue;
    }

    // Section heading (## heading)
    if (isHeading(line, 2)) {
      if (currentSection) {
        sections.push(currentSection);
      }

      inIntro = false;
      const fullHeading = line.substring(3).trim();
      const badge = extractBadgeFromHeading(fullHeading);
      const year = extractYearFromHeading(fullHeading);

      currentSection = {
        badge,
        year,
        content: []
      };
      i++;
      continue;
    }

    // Skip horizontal rules and empty lines at boundaries
    if (line.trim() === '---' || line.trim() === '') {
      i++;
      continue;
    }

    // Collect intro text (before first section)
    if (inIntro && line.trim() !== '') {
      if (!isImageLine(line)) {
        introText += (introText ? ' ' : '') + line.trim();
      }
      i++;
      continue;
    }

    // Collect section content
    if (currentSection) {
      currentSection.content.push(line);
    }

    i++;
  }

  // Don't forget the last section
  if (currentSection) {
    sections.push(currentSection);
  }

  // Second pass: process section content into structured blocks
  const processedSections = sections.map((section, sectionIndex) => {
    const richTextContent = [];
    let textBuffer = [];
    let consecutiveImages = [];
    let imageLabels = []; // Store labels for each image

    for (let j = 0; j < section.content.length; j++) {
      const line = section.content[j].trim();

      if (line === '') {
        // Flush text buffer on empty line
        if (textBuffer.length > 0) {
          const text = textBuffer.join('\n').trim();
          if (text) {
            richTextContent.push({ type: 'paragraph', text });
          }
          textBuffer = [];
        }
        continue;
      }

      // Check for image
      if (isImageLine(line)) {
        const img = processImageLine(line);
        if (img) {
          validateImage(img.src); // Validate and log if missing
          consecutiveImages.push(img);
        }
        continue;
      }

      // Check for quote (author: quote text)
      if (line.includes(':') && (line.includes('גאון') || line.includes('אחאי'))) {
        const parts = line.split(':');
        if (parts.length >= 2) {
          const attribution = parts[0].trim();
          const quoteText = parts.slice(1).join(':').trim();
          richTextContent.push({
            type: 'quote',
            text: quoteText,
            attribution
          });
          continue;
        }
      }

      // Check for explicit [LABEL] marker
      const labelMatch = line.match(/^\[LABEL\]\s*(.+)$/);
      if (labelMatch) {
        if (consecutiveImages.length > 0) {
          imageLabels.push(labelMatch[1]);
        }
        continue;
      }

      // Check for explicit [DESC] marker
      const descMatch = line.match(/^\[DESC\]\s*(.+)$/);
      let descriptionText = '';
      let isExplicitDescription = false;
      if (descMatch) {
        descriptionText = descMatch[1];
        isExplicitDescription = true;
      }

      // Process accumulated consecutive images with their labels
      if (consecutiveImages.length > 0 && !isImageLine(line) && !isExplicitDescription) {
        // Only here if we have accumulated images and this is NOT a [DESC] line
        // Non-label text - flush any accumulated images (even without all labels)
        if (consecutiveImages.length > 1) {
          // Multiple images = image group
          const images = consecutiveImages.map((img, idx) => ({
            src: img.src,
            label: imageLabels[idx] || img.alt || 'תמונה'
          }));

          richTextContent.push({
            type: 'image-group',
            images,
            description: line // Next non-image line is description
          });

          consecutiveImages = [];
          imageLabels = [];
          // Don't continue - process this line as paragraph text
        } else if (consecutiveImages.length === 1) {
          // Single image - determine position
          const img = consecutiveImages[0];
          const position = richTextContent.length === 0 ? 'start' : 'middle';

          richTextContent.push({
            type: 'image',
            position,
            src: img.src,
            alt: imageLabels[0] || img.alt || 'תמונה'
          });

          consecutiveImages = [];
          imageLabels = [];
          // Don't continue - process this line as paragraph text
        }
      }

      // Handle explicit [DESC] marker
      if (isExplicitDescription) {
        if (consecutiveImages.length > 1) {
          // Multiple images = image group
          const images = consecutiveImages.map((img, idx) => ({
            src: img.src,
            label: imageLabels[idx] || img.alt || 'תמונה'
          }));

          richTextContent.push({
            type: 'image-group',
            images,
            description: descriptionText
          });

          consecutiveImages = [];
          imageLabels = [];
        } else if (consecutiveImages.length === 1) {
          // Single image with description - treat as image group for consistency
          const img = consecutiveImages[0];
          richTextContent.push({
            type: 'image-group',
            images: [{ src: img.src, label: imageLabels[0] || img.alt || 'תמונה' }],
            description: descriptionText
          });

          consecutiveImages = [];
          imageLabels = [];
        } else {
          // No images, just description text - treat as paragraph
          textBuffer.push(descriptionText);
        }
        continue;
      }

      // Regular text line
      textBuffer.push(line);
    }

    // Flush remaining text
    if (textBuffer.length > 0) {
      const text = textBuffer.join('\n').trim();
      if (text) {
        richTextContent.push({ type: 'paragraph', text });
      }
    }

    // Flush remaining images
    if (consecutiveImages.length > 0) {
      if (consecutiveImages.length > 1) {
        const images = consecutiveImages.map((img, idx) => ({
          src: img.src,
          label: imageLabels[idx] || img.alt || 'תמונה'
        }));

        richTextContent.push({
          type: 'image-group',
          images,
          description: ''
        });
      } else {
        consecutiveImages.forEach((img, idx) => {
          richTextContent.push({
            type: 'image',
            position: 'end',
            src: img.src,
            alt: imageLabels[idx] || img.alt || 'תמונה'
          });
        });
      }
    }

    return {
      badge: section.badge,
      year: section.year,
      blocks: [
        {
          type: 'rich-text',
          content: richTextContent
        }
      ]
    };
  });

  const result = {
    title: mainTitle,
    intro: {
      type: 'intro',
      text: introText
    },
    sections: processedSections
  };

  // Debug logging for image-groups
  console.log('[Parser] Content structure created:');
  result.sections.forEach((section, idx) => {
    const imageGroups = section.blocks[0]?.content?.filter(item => item.type === 'image-group') || [];
    const images = section.blocks[0]?.content?.filter(item => item.type === 'image') || [];
    const paragraphs = section.blocks[0]?.content?.filter(item => item.type === 'paragraph') || [];
    if (imageGroups.length > 0 || images.length > 0) {
      console.log(`  Section ${idx} (${section.badge}): ${images.length} images, ${imageGroups.length} image-groups, ${paragraphs.length} paragraphs`);
      imageGroups.forEach((group, gIdx) => {
        console.log(`    Image-group ${gIdx}: ${group.images.length} images`);
        group.images.forEach((img, iIdx) => {
          console.log(`      [${iIdx}] ${img.src} - label: "${img.label}"`);
        });
      });
    }
  });

  return result;
}
