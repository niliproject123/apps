Copy all content from @source/text.md to @geonic-timeline/src/data/content.js following these rules:

## rules
1. STRUCTURE: Each ## heading in text.md = one section in content.js
   - Section badge text must match the ## heading exactly
   - Preserve the exact order of sections

2. IMAGES:
   - Image position in text.md = exact same position in content.js blocks
   - ![path](images/imageX.png) in text.md → {type: 'image', src: '/images/imageX.png'} in blocks array
   - Keep image alt text from markdown
   - **CRITICAL IMAGE PATH RULES**:
     * ALL image paths must start with `/images/` (leading slash required)
     * Map images: `map-600.png` → `/images/map-600.png`
     * Regular images: `image1.png` → `/images/image1.png`
     * Special images like `image-sidur.png` and `image-byzantinne-ruin.png` also need `/images/` prefix
     * Do NOT use relative paths like `images/imageX.png`
     * Do NOT omit the `/images/` directory for any image type

3. TEXT:
   - Copy text character-by-character, preserving all punctuation, spaces, line breaks
   - Each paragraph between blank lines = separate \n\n in the variable
   - DO NOT change, add, or remove any words
   - DO NOT fix typos or grammar
   - Split long sections into multiple variables ONLY where there are natural paragraph breaks in source
   - BOLD TEXT: Text marked with `**text**` in text.md is preserved as-is in content.js
     * The `**` markers remain in the string
     * At render time, a parser converts `**text**` to `<strong>` HTML elements
     * This allows bold formatting without modifying the source text

4. TITLES & INTRO:
   - Main title (# heading) → mainTitle variable
   - Intro text (optional preamble before sections) → introText variable
   - Section badges → badge property (exact match to ## heading text)
   - **BADGE RULES**:
     * Badge text MUST match the ## heading exactly (character-for-character)
     * Do NOT escape or modify badge text (no \' or other escaping)
     * If heading contains special characters, copy them exactly as-is
     * Example: If source says `חלק ו': ...` then badge should be exactly `'חלק ו': ...'` (no escaping)

5. DESIGN NOTES:
   - Timeline vertical line: Removed from display
   - All bold text is automatically rendered at display time

6. VERIFICATION:
   - Every image in text.md appears in content.js in same order
   - Every paragraph in text.md appears in content.js in same order
   - No text is missing, added, or modified

## output structure

   The exported content.js file follows a two-part architecture:

   a) PART 1: Text Content Variables (top section)
      - Stores all content as JavaScript string constants
      - Keeps text separate from structure/layout logic
      - Allows easy editing of content without touching the export structure
      - Variables grouped by section using comments for organization
      - Quote variables use "Quote" suffix convention (e.g., authorQuote)
      - **VARIABLE NAMING STANDARD**:
        * Group by large content blocks (entire paragraph groups from source), NOT individual paragraphs
        * Example: One section may have `introBackgroundText1`, `introBackgroundText2` etc. for multiple logical blocks
        * Do NOT create separate variables for every single paragraph
        * Template: `[sectionName]Text[n]` where n = logical block number (1, 2, 3, etc.)
        * This keeps the variable list clean and the structure understandable

   b) PART 2: Content Structure Export (bottom section)
      - Exports a single `content` object containing:
        * title: The main title (references mainTitle variable)
        * sections: Array of section objects
      - **IMPORTANT**: Must use default export: `export default content;`
        * This allows importing as: `import content from './data/content'`
        * Do NOT use named export: `export { content }`
        * Do NOT use named import in App.jsx: `import { content } from ...`
      
      - Each section object has:
        * badge: Section heading (exact match to source markdown ## heading)
        * year: Historical/temporal metadata (or any section identifier)
        * blocks: Array of content containers
      
      - Each block object has:
        * type: 'rich-text' (allows mixed content types)
        * content: Array of content elements (paragraphs, images, quotes, etc.)

   c) Content Element Types (within blocks[].content array):
      - paragraph: {type: 'paragraph', text: variableName}
      - image: {type: 'image', position: 'start|middle|end', src: '/images/...', alt: '...'}
      - image-group: {type: 'image-group', images: [{src, label}], description: variableName}
      - quote: {type: 'quote', text: variableQuote, attribution: 'Author name'}
      
