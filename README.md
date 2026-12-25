# NASA Earth & Space Image Explorer

Interactive web app combining **NASA's Global Imagery Browse Services (GIBS)** WMTS satellite tiles with the **NASA Image & Video Library API**. Zero build step and zero API key required.

- **Live Demo (Netlify):** https://nasa-image-explorer-app.netlify.app
- **Source Code (GitHub):** https://github.com/eshangodambe83-afk/nasa-image-explorer

## Features
- **Live Satellite Map (NASA GIBS + Leaflet)**
  - 6 switchable global satellite layers: MODIS Terra True Color, VIIRS SNPP True Color, VIIRS Black Marble (Earth at Night), Land Surface Temperature (Day), Aerosol Optical Depth, and Snow Cover
  - UTC observation date picker with Prev/Next day navigation
  - Opacity slider & live cursor Lat/Lon coordinate readout
  - Quick location jumps (Himalayas, Amazon Basin, Sahara, Tokyo Bay, Mumbai Coast, Iceland, Antarctica, Global)
- **Mission Archive Search (images-api.nasa.gov)**
  - Search NASA's 140,000+ public images by keyword, NASA Center (`JPL`, `GSFC`, `JSC`, `KSC`, `ARC`, `MSFC`), and year range
  - One-click topic presets + responsive image grid
  - High-resolution lightbox modal with metadata, NASA ID, keywords, and source link

## Run Locally

```bash
cd "nasa-image-explorer/site"
python3 -m http.server 8080
```
Then open `http://localhost:8080`.
