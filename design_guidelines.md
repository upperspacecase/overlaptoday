# Design Guidelines: overlap.today

## Design Approach
**Dark Theme with City Background** inspired by Linear's minimalist dark interface, emphasizing generous spacing and clear visual hierarchy on a sophisticated dark background. The aesthetic balances travel engagement with modern, clean design principles.

## Color System
- **Primary**: Sunflower yellow (#FFD700 / HSL 48 100% 55%) - Primary actions, active states, map markers, CTAs, accents
- **Secondary**: Bright blue (#2563EB / HSL 217 91% 65%) - Secondary actions, links, status indicators
- **Background**: Dark navy (#1A1F2E / HSL 222 47% 11%) with city aerial photograph overlay
- **Surface**: Semi-transparent cards (white/5 on dark background) with subtle borders (white/10)
- **Text**: White (#FAFAFA) for primary text, gray-400 for secondary text, gray-500 for tertiary

## Layout System

### Spacing Primitives
Tailwind units: **4, 6, 8, 12, 16, 24, 32** for generous breathing room
- Component padding: 6, 8, 12
- Card spacing: 16, 24
- Section margins: 32

### Primary Layout Structure
```
[Fixed Background Image with Dark Gradient Overlay]
[Header Bar - p-6, backdrop-blur, border-b border-white/10]
  ├─ Title & subtitle
  ├─ Action buttons (Add Travel Update, Add Friend)
  └─ User avatar menu
[Main Split View - Desktop only]
  ├─ [Interactive Map - flex-1, min-h-screen]
  └─ [Friends Sidebar - w-[420px], bg-black/30, backdrop-blur]
```

## Typography

### Font Selection
- **Primary**: Inter (500-700 weights) - All UI text
- **Display**: Plus Jakarta Sans (700-800 weights) - Large headings only

### Hierarchy
- **Page Title**: text-2xl md:text-3xl, font-bold, text-white
- **Section Headers**: text-xl, font-semibold, text-white
- **Friend Names**: text-base, font-semibold, text-white
- **Body/Labels**: text-sm, font-medium, text-gray-400
- **Metadata**: text-xs, text-gray-500

## Component Library

### Header Bar
- Backdrop blur with semi-transparent black background (bg-black/30)
- Border bottom: border-white/10
- Left: App title (text-3xl, font-bold) + subtitle (text-gray-400)
- Right: Action buttons (Add Travel Update, Add Friend) + User avatar
- Below: Stats (friends count, traveling count, pending requests)
- Filters: Pill buttons with sunflower yellow active state

### Friend Cards (Sidebar)
- Semi-transparent cards: bg-white/5, border-white/10, rounded-lg, p-6
- Avatar: 48px, rounded-full with sunflower yellow background for initials
- Friend name: text-base, font-semibold, text-white
- Current location: text-sm, text-white with yellow MapPin icon
- Next destination: text-gray-400 with Calendar icon
- Overlap badge: "Same location!" in yellow text

### Map Component
- Full-height interactive map
- Custom markers: Circular avatars with yellow glow effect
- Zoom controls: Semi-transparent with backdrop blur

### Dialogs (Sheet Components)
- Side: bottom
- Background: Dark with proper contrast
- Borders: white/10
- Text: White for titles, gray-400 for labels

### Empty States
- Centered text: text-gray-400
- Large spacing: py-8

## Interaction Patterns

### Visual Feedback
- Primary buttons: Sunflower yellow background with black text
- Outline buttons: border-white/20, hover:bg-white/10
- Active filter: Yellow background
- Inactive filter: Transparent with white border
- Loading states: Gray-400 text

### Dark Theme Specifics
- All backgrounds use transparency over dark base (bg-black, bg-black/30)
- Borders use white/10 for subtle separation
- Text uses white for primary, gray-400 for secondary, gray-500 for tertiary
- Overlays use backdrop-blur-sm for depth
- Cards use bg-white/5 for subtle elevation

## Accessibility
- High contrast maintained on dark background (4.5:1 minimum)
- Focus indicators: Sunflower yellow ring on interactive elements
- Keyboard navigation: Tab through cards and buttons
- Screen reader labels on all interactive elements
- Touch targets minimum 44px for mobile

## Images
**Background**: City aerial photograph with dark gradient overlay (brightness 0.3, gradient from-black/50 via-black/70 to-black/90)

**Profile Avatars**: Circular crops (40px, 48px, 72px sizes). Fallback to initials on sunflower yellow background (text-primary-foreground).

**Map Tiles**: Interactive world map with custom markers featuring user avatars on yellow background.
