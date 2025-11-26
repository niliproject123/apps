Copy all content from @source/text.md to @geonic-timeline/src/data/content.js following these rules:

## rules
1. STRUCTURE: Each ## heading in text.md = one section in content.js
   - Section badge text must match the ## heading exactly
   - Preserve the exact order of sections

2. IMAGES: 
   - Image position in text.md = exact same position in content.js blocks
   - ![path](images/imageX.png) in text.md → {type: 'image', src: '/images/imageX.png'} in blocks array
   - Keep image alt text from markdown

3. TEXT:
   - Copy text character-by-character, preserving all punctuation, spaces, line breaks
   - Each paragraph between blank lines = separate \n\n in the variable
   - DO NOT change, add, or remove any words
   - DO NOT fix typos or grammar
   - Split long sections into multiple variables ONLY where there are natural paragraph breaks in source

4. TITLES:
   - Main title (# heading) → mainTitle variable
   - Section badges → badge property (exact match to ## heading text)

5. VERIFICATION:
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

   b) PART 2: Content Structure Export (bottom section)
      - Exports a single `content` object containing:
        * title: The main title (references mainTitle variable)
        * sections: Array of section objects
      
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
      
      Can be extended with additional types as needed.