# VizMask

VizMask is a simple network subnet mask visualizer.

## How to use

1. Enter an IPv4 address using the four octet fields. Each octet must be between
   0 and 255.
2. Enter a prefix length between 0 and 32.
3. Select **Visualize**, then select **Keep Going** to advance through the
   visualization:
   - Convert each IP octet to an 8-bit binary value.
   - Remove the octet delimiters.
   - Expand the prefix length into subnet-mask bits and pad the mask to 32 bits.
   - AND the IP address with the subnet mask to calculate the network address.
   - Restore the octet delimiters and convert both results back to decimal.
   - Identify the network address and subnet mask in the two result displays.
4. Select **Speed Up** when it appears to skip remaining animation pauses.
5. Select **Start Over** after the final stage to enter another address.

All calculations run in your browser; the app does not send entered values to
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
