# edLive Design System

## Overview
Platform debat publik dengan UI responsif yang mendukung fitur live streaming, voting, dan partisipasi viewer.

---

## Design System Specs

### Colors
| Name | Hex | Usage |
|------|-----|-------|
| Primary | `#0F172A` | Headings, dark elements |
| Secondary | `#334155` | Body text, borders |
| CTA | `#0369A1` | Buttons, highlights |
| Background | `#F8FAFC` | Page background |
| Accent Orange | `#F97316` | Session indicators, challenges |
| Accent Red | `#EF4444` | LIVE badges, kontra vote |
| Accent Green | `#22C55E` | Active states, success |
| Accent Yellow | `#EAB308` | Speaking indicator |

### Typography
- **Heading**: Fira Code (monospace, technical feel)
- **Body**: Fira Sans (readable, modern)

### Responsive Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

---

## Components

### Navigation
- Floating navbar with glassmorphism effect
- Logo + Live indicator

### Live Dashboard
- TikTok embed placeholder (16:9 aspect ratio)
- Session indicator (Viewer/Education/Enjoy)
- Timer display

### Speaker Cards
- Pro/Kontra badges
- Active/Speaking states
- Progress bars (logical score)

### AI Summary Panel
- Real-time AI summary
- Logical fallacy detection
- Purple/pink gradient accent

### Voting System
- Pro/Kontra vote bars with animation
- Vote categories (Logis, Meyakinkan, Berbasis Data, Emosional)

### Media Board
- Grid layout for media证据
- Support for images, PDF, articles, graphs

### Comments/Chat
- Scrollable comment container
- Comment input
- Fire emoji reactions

### Typing Challenge
- Pulse animation
- Session engagement feature

---

## Component States
- Default, Hover, Active, Speaking (animated)
- All clickables have `cursor-pointer`
- Transitions: 150-300ms ease-out

---

## File Structure
```
edLive/
├── index.html          # Main dashboard
├── tailwind.config.js  # Tailwind configuration
├── package.json        # Project dependencies
├── src/
│   └── css/
│       └── styles.css  # Custom styles + Tailwind
├── dist/
│   └── styles.css      # Built + minified CSS
├── DESIGN.md           # Design system docs
└── IDE.md             # Project concept
```

---

## Build Commands
```bash
npm install          # Install dependencies
npm run dev          # Watch mode for development
npm run build        # Production build (minified)
```

---

## Accessibility
- Focus states visible
- Reduced motion support
- Semantic HTML
- Keyboard navigation