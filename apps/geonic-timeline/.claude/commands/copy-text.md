Copy all content from @source/text.md to @geonic-timeline/src/data/content.js following these rules:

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