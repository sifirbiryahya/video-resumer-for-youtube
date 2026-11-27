---
name: "Kaldığım Yer — Chrome Extension Design System"
description: "Minimalist dark-mode design system matching YouTube's #0F0F0F surface with #FF0000 red accents and Inter typography for a 380x600 px Chrome extension popup."
---

## Overview

Kaldığım Yer is a focused, utilitarian Chrome extension popup that remembers where users stopped watching YouTube videos. The interface is clean, modern, and minimal—built to feel native inside YouTube's dark mode (`#0F0F0F`) with a crisp YouTube red (`#FF0000`) accent for playback progress, active controls, and brand identity.

The design strictly avoids gradients, glassmorphism, decorative shadows, and emoji. Hierarchy is achieved through tonal surface steps, restrained 1px hairline borders, and high-contrast Inter typography.

## Colors

The palette preserves YouTube's signature dark surface (`#0F0F0F`) and the extension's red accent (`#FF0000`). All text and interactive roles meet WCAG AA contrast against their paired surfaces.

- **YouTube Background (`youtube-bg` / `surface`):** `#0F0F0F` deep neutral canvas that prevents halation.
- **Accent Red (`accent-orange` / `primary-container`):** `#FF0000` used for the brand mark, active toggles, segmented controls, and video progress bars.
- **Error / Destructive (`error`):** `#FF6B63` high-contrast coral-red reserved exclusively for destructive actions such as "Hepsini sil" and item deletion states.

```yaml
colors:
  accent-orange: "#FF0000"
  youtube-bg: "#0F0F0F"
  dark:
    primary: "#FF0000"
    on-primary: "#140000"
    primary-container: "#FF0000"
    on-primary-container: "#140000"
    secondary: "#E0E0E0"
    on-secondary: "#181818"
    error: "#FF6B63"
    on-error: "#3B0002"
    background: "#0F0F0F"
    on-background: "#F1F1F1"
    surface: "#0F0F0F"
    surface-container-low: "#181818"
    surface-container: "#212121"
    surface-container-high: "#272727"
    surface-container-highest: "#303030"
    on-surface: "#F1F1F1"
    on-surface-variant: "#AAAAAA"
    outline: "#717171"
    outline-variant: "#272727"
```

## Typography

**Inter** is used across all UI roles for maximum legibility at compact 380px popup widths. Timestamps, video durations, and day counts use `tabular-nums` so numbers align cleanly.

```yaml
typography:
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.2px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
```

## Layout & Spacing

The popup has a fixed viewport of **380×600 px** with a single-column vertical layout: sticky header, scrollable main content area, and a subtle grounded footer where applicable. Spacing follows a strict 4px base grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  page-margin: 16px
```

## Elevation & Depth

Depth is communicated strictly through **tonal layers** (`#0F0F0F` → `#181818` → `#212121` → `#272727`) and subtle 1px `outline-variant` (`#272727`) borders. No gradients, no drop shadows, and no backdrop blurs are used anywhere in the interface.

## Shapes

Corners are crisp and modern: small 4px–6px radii on video thumbnails and duration badges, 8px on inputs, segmented controls, and buttons, and pill (`9999px`) on toggle switches.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and mechanical. Hover backgrounds, toggle thumbs, and segmented control indicators transition smoothly in 120ms without layout shifts.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All UI copy is in concise, natural **Turkish**, using sentence case for titles, settings labels, and actions, and uppercase tracking only for the section label (`SON İZLENENLER`). Timestamps use `MM:SS` or `H:MM:SS` format with `tabular-nums`. Emoji are never used.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
