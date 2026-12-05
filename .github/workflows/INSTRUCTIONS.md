# Project Instructions

## Overview

VizMask is a React and TypeScript Base64 encoding visualizer built with Vite. The
application runs entirely in the browser.

## Development

- Use the existing npm scripts for project tasks:
  - `npm run dev` starts the Vite development server.
  - `npm run build` runs TypeScript project builds and creates the production bundle.
  - `npm run preview` serves the production build locally.
- Keep changes focused and preserve the existing step-by-step visualization behavior.
- Do not add server-side processing or send user-entered text to external services.

## Code Style

- Follow the existing React, TypeScript, and formatting patterns in `src/`.
- Use small, clear functions for conversion or animation logic.
- Keep TypeScript types explicit at public component boundaries and exported APIs.
- Preserve keyboard and screen-reader accessibility for controls and status updates.
- Prefer semantic HTML and existing CSS conventions in `src/App.css` and
  `src/index.css`.

## Validation

- Use the Vite dev server for changes; Vite hot updates code, so a manual build is not necessary during development.
- Run `npm run build` only when a production bundle needs to be verified.
- Manually verify the relevant visualization stages in the browser when UI behavior changes.
