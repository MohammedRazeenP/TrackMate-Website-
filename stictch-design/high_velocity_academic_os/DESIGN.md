---
name: High-Velocity Academic OS
colors:
  surface: '#17111b'
  surface-dim: '#17111b'
  surface-bright: '#3e3742'
  surface-container-lowest: '#110c16'
  surface-container-low: '#1f1924'
  surface-container: '#231d28'
  surface-container-high: '#2e2832'
  surface-container-highest: '#39323d'
  on-surface: '#ebdfee'
  on-surface-variant: '#cfc2d7'
  inverse-surface: '#ebdfee'
  inverse-on-surface: '#352e39'
  outline: '#988ca0'
  outline-variant: '#4d4354'
  surface-tint: '#ddb7ff'
  primary: '#ddb7ff'
  on-primary: '#490080'
  primary-container: '#b76dff'
  on-primary-container: '#400071'
  inverse-primary: '#861fdc'
  secondary: '#ddb8ff'
  on-secondary: '#44186d'
  secondary-container: '#5f3488'
  on-secondary-container: '#d3a5ff'
  tertiary: '#ffb779'
  on-tertiary: '#4c2700'
  tertiary-container: '#ac661e'
  on-tertiary-container: '#0c0300'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#f0dbff'
  primary-fixed-dim: '#ddb7ff'
  on-primary-fixed: '#2c0051'
  on-primary-fixed-variant: '#6900b3'
  secondary-fixed: '#f0dbff'
  secondary-fixed-dim: '#ddb8ff'
  on-secondary-fixed: '#2c0051'
  on-secondary-fixed-variant: '#5c3286'
  tertiary-fixed: '#ffdcc1'
  tertiary-fixed-dim: '#ffb779'
  on-tertiary-fixed: '#2e1500'
  on-tertiary-fixed-variant: '#6c3a00'
  background: '#17111b'
  on-background: '#ebdfee'
  surface-variant: '#39323d'
typography:
  display:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  h1:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  h2:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  h3:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Epilogue
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Epilogue
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Epilogue
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  caption:
    fontFamily: Be Vietnam Pro
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1.4'
    letterSpacing: 0.02em
  button:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container_max_width: 1280px
  gutter: 24px
  margin: 32px
  stack_sm: 8px
  stack_md: 16px
  stack_lg: 32px
---

## Brand & Style

The visual identity of this design system is engineered for the modern, tech-savvy Indian college student. It captures the ambition of a high-growth startup environment and translates it into a personal productivity workspace. The brand personality is **precise, ambitious, and deep-focus.**

The aesthetic combines **Minimalism** with **Glassmorphism**. By stripping away unnecessary decorative elements and focusing on clear typography and spatial depth, the design system minimizes cognitive load during intense study sessions. The "High-Tech" vibe is achieved through dark-mode depth, electric violet accents, and subtle luminosity that evokes the feel of high-end developer tools like Linear.

## Colors

The color palette is built on a "Deep Space" foundation. The background is a near-black neutral that eliminates eye strain, while the card surfaces provide a subtle lift to create a clear information hierarchy. 

**Accent Logic:**
- **Primary (Electric Violet):** Used for main actions, active states, and progress indicators. It represents focus and intelligence.
- **Secondary (Muted Lavender):** Used for supplementary information and lower-priority UI elements.
- **Tertiary (Deep Amber):** Used for high-contrast highlights, warnings, or specific academic category tagging.
- **Glows:** Use 10-15% opacity versions of the Primary and Secondary colors for "glowing" border effects and soft background gradients.

## Typography

This design system utilizes a tiered typography stack to maintain a systematic, utilitarian aesthetic while ensuring comfort for long-form reading.

- **Headlines:** Use **Inter** with tighter letter-spacing and heavier weights to create a strong visual anchor and high-tech feel.
- **Body Text:** Use **Epilogue** for study notes and long-form reading to provide a modern, readable rhythm.
- **Labels & Functional UI:** Use **Be Vietnam Pro** for buttons, tags, and captions to ensure clarity and character at small sizes.

## Layout & Spacing

The layout philosophy follows a **Fluid Grid** system based on a 4px baseline. Components should snap to 8px increments to ensure a rigorous, clean structure.

- **Desktop:** 12-column grid with 24px gutters.
- **Padding:** Use generous internal padding within cards (minimum 24px) to mimic the airy feel of high-utility workspaces.
- **Rhythm:** Vertical spacing between sections should be large (32px+) to signify distinct modules of a student's workflow (e.g., separating "Class Schedule" from "To-Do List").

## Elevation & Depth

Hierarchy is achieved through **Glassmorphism** and **Tonal Layering** rather than traditional heavy shadows.

- **Layer 0 (Background):** A deep neutral base.
- **Layer 1 (Cards):** Elevated surface with a 1px border. The border uses a linear gradient: `rgba(255,255,255,0.1)` at the top-left to `rgba(255,255,255,0.02)` at the bottom-right.
- **Glow Effect:** Interactive cards should feature a subtle outer glow using the primary electric violet: `box-shadow: 0 0 20px rgba(161, 68, 247, 0.12)`.
- **Backdrop Blur:** Modals and navigation overlays must use `backdrop-filter: blur(12px)` with a semi-transparent surface color.

## Shapes

The shape language is consistently **Rounded**, providing a friendly yet professional balance. 

- **Cards & Modals:** 16px (`1rem`) border-radius.
- **Buttons & Inputs:** 8px (`0.5rem`) border-radius for a more precise, tool-like appearance.
- **Status Pills:** Fully rounded (pill-shaped) to distinguish them from interactive buttons.

## Components

### Buttons
- **Primary:** Solid #a144f7 with white text. On hover, apply a subtle scale (98%) and increase the violet glow.
- **Secondary:** Border 1px #8f63ba with lavender text. Background is transparent or 5% tint.
- **Ghost:** No background or border. Text is `on-surface-variant`, turning `primary` on hover.

### Cards
- **Standard:** Surface elevation, 16px radius, subtle border.
- **Interactive:** On hover, the border color transitions to the primary violet accent, and the background shifts slightly lighter.

### Input Fields
- **Normal:** 1px border #outline-variant. Placeholder text in `on-surface-variant`.
- **Focus:** Border transitions to Primary Violet with a 2px outer ring.
- **Error:** Border color #ffb4ab. Error message displayed in Caption style below the field.

### Specialized Components
- **Academic Chips:** Small, Amber-bordered badges for high-priority academic subjects or Lavender-bordered for standard categories.
- **Progress Trackers:** Thin, 4px height bars using the Primary accent for completion status.