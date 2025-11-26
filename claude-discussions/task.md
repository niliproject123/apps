Convert this Google Docs HTML export to a mobile-first Hebrew website.

## Source
- File: index.html (with images/ folder)
- Content: Hebrew educational article about תקופת הגאונים (Geonic Period)
- Direction: RTL throughout

## Design Style
- Clean, modern, feed-style layout (like Facebook/TikTok scrolling)
- Warm scholarly palette: cream/off-white background, soft gold accents, dark gray text
- Rounded corners on cards (16px)
- Soft shadows
- Generous whitespace between sections
- No headers/navigation bar - just content

## Timeline Structure
- Thin vertical line running down the center/right connecting all sections
- Year/title badges breaking the flow between sections (e.g., "620", "690", "יסודות הישיבות")
- Badges should be pill-shaped, gold/amber background, centered on the timeline line
- Clear visual separation between sections with whitespace

## Cards
- Each section = one card
- Images: full-width, rounded top corners
- Text: padding inside card below image
- Background: white
- Subtle shadow

## Typography
- Hebrew font: Heebo or Assistant from Google Fonts
- Large readable body text (18px)
- Bold for headers/names
- Line-height generous (1.7)

## Scrolling
- Smooth natural scroll (no snap)
- No sticky headers
- Just endless feed with timeline markers

## Technical
- Single HTML file with embedded CSS (or React if easier)
- Mobile-first, max-width 600px centered on desktop
- Images maintain order from original HTML
- Extract images from the images/ folder

## Preserve
- Exact content order
- All images in original positions
- Bold text stays bold
- Section breaks where they exist in original