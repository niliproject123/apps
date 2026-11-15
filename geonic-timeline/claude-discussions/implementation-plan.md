# תקופת הגאונים - Implementation Plan

## Project Overview
Convert Google Docs HTML export about the Geonic Period (תקופת הגאונים) into a modern, mobile-first Hebrew website with smooth animations.

## Source Files
- **Location**: `source/הגאונים/`
- **HTML**: `index.html` (Hebrew educational content)
- **Images**: 7 images (image1.png through image7.png)

## Tech Stack
- **Framework**: React + Vite
- **Deployment**: Vercel
- **Fonts**: Google Fonts (Heebo or Assistant)
- **Styling**: CSS-in-JS / inline styles
- **Animations**: CSS transitions & keyframes

## Design Specifications

### Layout
- Mobile-first, max-width 600px centered on desktop
- RTL (right-to-left) throughout
- Feed-style scrolling (like Facebook/TikTok)
- No headers/navigation - pure content flow

### Color Palette
- Background: Cream/off-white (#FAF7F2)
- Accents: Soft gold/amber (#D4A574)
- Text: Dark gray (#2D2D2D)
- Cards: White (#FFFFFF)

### Timeline
- Thin vertical line running down the RIGHT side (RTL)
- Connects all sections visually
- Year/title badges (decorative, static):
  - Pill-shaped
  - Gold/amber background
  - Centered on timeline line
  - Examples: "620", "690", "יסודות הישיבות"

### Card Design
- White background with rounded corners (16px)
- Images: full-width, rounded top corners
- Subtle shadows: `0 2px 8px rgba(0,0,0,0.08)`
- Generous padding (24px)
- Generous whitespace between cards (32px)

### Typography
- Font: Heebo (Hebrew)
- Body text: 18px
- Line-height: 1.7
- Bold for headers/names
- Responsive scaling

### Animations ✨
- **Card entrance**: Fade-in + slide-up on scroll
- **Image loading**: Fade-in effect
- **Timeline badges**: Scale-in animation when visible
- **Text reveal**: Staggered fade-in for paragraphs
- **Smooth scroll**: Natural, no snap points
- **Hover effects**: Subtle card lift on desktop

### Interactive Features
- **Map Comparison Slider**: Before/After slider for historical maps
  - 620 CE map (image7.png) vs 690 CE map (image2.png)
  - Swipe/drag left-right to compare
  - Touch-friendly for mobile
  - Visual divider line with draggable handle
  - Smooth transition animation

## Implementation Steps

### Phase 1: Project Setup
1. ✅ Explore directory structure
2. ⏳ Initialize Vite + React project
3. Install dependencies (no external animation libs needed)
4. Create folder structure

### Phase 2: Content Parsing
1. Parse HTML content from source
2. Extract text sections with proper structure
3. Map images to corresponding sections
4. Identify timeline markers (years/titles)

### Phase 3: Component Development
1. **App.jsx**: Main container with scroll observer
2. **TimelineSection.jsx**: Individual content cards
3. **TimelineBadge.jsx**: Year/title markers
4. **TimelineLine.jsx**: Vertical connecting line
5. **AnimatedCard.jsx**: Wrapper with scroll animations

### Phase 4: Styling & Animations
1. RTL base styles
2. Hebrew font integration (Google Fonts)
3. Color palette implementation
4. Card styling with shadows
5. CSS animations:
   - `@keyframes fadeInUp` for cards
   - `@keyframes fadeIn` for images
   - `@keyframes scaleIn` for badges
   - `@keyframes textReveal` for paragraphs
6. Intersection Observer for scroll-triggered animations

### Phase 5: Content Integration
1. Copy 7 images to `public/images/`
2. Map Hebrew content to components
3. Apply bold text where specified
4. Insert timeline badges at correct positions

### Phase 6: Testing & Preview
1. Build production bundle (`npm run build`)
2. Preview locally (`npm run preview`)
3. **Playwright MCP verification**:
   - Open preview in browser
   - Screenshot homepage (full page)
   - Screenshot individual cards
   - Test map comparison slider interaction
   - Verify RTL layout
   - Check mobile viewport (375px width)
   - Check tablet viewport (768px width)
   - Verify animations trigger correctly
4. Review screenshots and fix issues if needed

### Phase 7: Final Preparation
1. Configure `vite.config.js` for Vercel
2. Create `vercel.json`
3. Final responsive design check
4. Ready for deployment (user will deploy to Vercel)

## Key Files to Create

```
project/
├── package.json
├── vite.config.js
├── vercel.json
├── index.html (Vite template)
├── public/
│   └── images/
│       ├── image1.png
│       ├── image2.png
│       └── ... (7 total)
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css (global styles + animations)
│   └── components/
│       ├── TimelineSection.jsx
│       ├── TimelineBadge.jsx
│       ├── TimelineLine.jsx
│       ├── AnimatedCard.jsx
│       └── MapComparisonSlider.jsx (NEW)
```

## Animation Details

### Scroll-Triggered Animations
- Use Intersection Observer API
- Trigger when element enters viewport
- One-time animation (no repeat)

### Card Animation
```css
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

### Badge Animation
```css
@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```

### Text Reveal (Staggered)
- Apply delay incrementally: 0ms, 100ms, 200ms...
- Fade in paragraphs sequentially within card

### Map Comparison Slider (Interactive)
```jsx
// Touch & mouse drag support
// Visual divider with handle
// Clip-path or width-based reveal
// Smooth transition on drag
```

**Implementation**:
- Use `useState` for slider position (0-100%)
- Mouse: `onMouseDown`, `onMouseMove`, `onMouseUp`
- Touch: `onTouchStart`, `onTouchMove`, `onTouchEnd`
- Position overlay image with `clip-path` or dynamic width
- Center handle with draggable affordance

## Estimated Line Counts
- `App.jsx`: ~150 lines
- `index.css`: ~250 lines (includes animations + slider)
- `TimelineSection.jsx`: ~80 lines
- `TimelineBadge.jsx`: ~40 lines
- `MapComparisonSlider.jsx`: ~120 lines
- Total: ~750-850 lines (excluding content data)

## Success Criteria
- ✅ Smooth 60fps animations
- ✅ Mobile-first responsive design
- ✅ RTL layout properly implemented
- ✅ All 7 images display correctly
- ✅ Hebrew fonts load properly
- ✅ Content matches original order
- ✅ Timeline visually connects sections
- ✅ Map comparison slider works smoothly on touch & mouse
- ✅ **Playwright verification screenshots confirm design**
- ✅ Production build completes successfully
- ✅ Ready for Vercel deployment (user will deploy)

## Playwright Testing Checklist
Before deployment, verify with Playwright MCP:
1. ✅ Full page screenshot (mobile view)
2. ✅ Full page screenshot (desktop view)
3. ✅ Map slider at 0% position
4. ✅ Map slider at 50% position
5. ✅ Map slider at 100% position
6. ✅ Timeline badges visible and styled correctly
7. ✅ Hebrew text renders properly (RTL)
8. ✅ Card shadows and spacing look good
9. ✅ Scroll to bottom to trigger all animations
10. ✅ Console has no errors
