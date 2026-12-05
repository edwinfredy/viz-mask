# VizMask

VizMask is an interactive Base64 encoding visualizer. Enter text and step through
how it is encoded, with each character's data highlighted as it moves through
the conversion.

## How to use

1. Enter text in the input box and select **Visualize**.
2. Select **Keep Going** to advance through each stage:
   - Encode each character as its UTF-8 bytes and display the bytes in binary.
   - Join the binary data and divide it into 6-bit groups.
   - Pad the final group with zero bits when needed.
   - Convert each group to a decimal value and map it to a Base64 character.
   - Add `=` padding to complete the final Base64 block.
3. Once the animation has been running for a short time, select **Speed Up** to
   skip the remaining pauses.
4. Select **Start Over** after the final stage to enter new text.

The conversion runs in your browser; the app does not send the entered text to
a server.

## Run locally

You need Node.js and npm installed.

```bash
npm install
npm run dev
```

Vite prints the local URL when the development server starts.

## Project commands

```bash
npm run build  # Type-check and create a production build in dist/
npm run lint   # Run Oxlint
npm run preview # Serve the production build locally
```

## Deployment

The GitHub Actions workflow builds and deploys the site to GitHub Pages when
changes are pushed to `master`; it can also be started manually from the
Actions tab. Set **Settings → Pages → Build and deployment → Source** to
**GitHub Actions** in the repository.
