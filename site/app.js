// NASA Earth & Space Image Explorer
// Combines NASA GIBS WMTS Satellite Imagery + NASA Image & Video Library Search API

const GIBS_LAYERS = {
  modis_true: {
    id: "MODIS_Terra_CorrectedReflectance_TrueColor",
    label: "MODIS Terra True Color",
    matrix: "GoogleMapsCompatible_Level9",
    ext: "jpg",
    maxZoom: 9,
    dated: true,
    desc: "Natural-color daytime satellite imagery from NASA's Terra satellite.",
  },
  viirs_true: {
    id: "VIIRS_SNPP_CorrectedReflectance_TrueColor",
    label: "VIIRS SNPP True Color",
    matrix: "GoogleMapsCompatible_Level9",
    ext: "jpg",
    maxZoom: 9,
    dated: true,
    desc: "High-resolution corrected reflectance imagery from Suomi NPP VIIRS.",
  },
  black_marble: {
    id: "VIIRS_Black_Marble",
    label: "VIIRS Black Marble (Night)",
    matrix: "GoogleMapsCompatible_Level8",
    ext: "png",
    maxZoom: 8,
    dated: false,
    fixedDate: "2016-01-01",
    desc: "Composite global night-time lights capturing cities and coastlines.",
  },
  lst_day: {
    id: "MODIS_Terra_Land_Surface_Temp_Day",
    label: "Land Surface Temp (Day)",
    matrix: "GoogleMapsCompatible_Level7",
    ext: "png",
    maxZoom: 7,
    dated: true,
    desc: "Thermal infrared daytime land surface temperature observations.",
  },
  aerosol: {
    id: "MODIS_Terra_Aerosol",
    label: "Aerosol Optical Depth",
    matrix: "GoogleMapsCompatible_Level6",
    ext: "png",
    maxZoom: 6,
    dated: true,
    desc: "Global atmospheric dust, smoke, haze, and particulate density.",
  },
  snow: {
    id: "MODIS_Terra_NDSI_Snow_Cover",
    label: "Global Snow Cover",
    matrix: "GoogleMapsCompatible_Level8",
    ext: "png",
    maxZoom: 8,
    dated: true,
    desc: "Normalized Difference Snow Index mapping ice and snowpack extent.",
  },
};

// --- Mode Switching ---
const modeBtns = document.querySelectorAll(".mode-btn");
const views = {
  gibs: document.getElementById("view-gibs"),
  library: document.getElementById("view-library"),
};

let libraryLoaded = false;

modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode;
    modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
    Object.entries(views).forEach(([k, el]) => el.classList.toggle("active", k === mode));
    if (mode === "gibs") {
      setTimeout(() => map.invalidateSize(), 60);
    } else if (!libraryLoaded) {
      libraryLoaded = true;
      searchNasaLibrary("James Webb");
    }
  });
});

// --- NASA GIBS Leaflet Map ---
const map = L.map("gibs-map", {
  center: [20, 10],
  zoom: 3,
  minZoom: 1,
  maxZoom: 9,
  worldCopyJump: true,
});

// Subtle dark reference base beneath overlay layers (e.g. LST, Aerosol, Snow)
L.tileLayer(
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png",
  {
    maxZoom: 8,
    opacity: 0.25,
    attribution: "Imagery: NASA GIBS / Earthdata",
  }
).addTo(map);

const layerSelect = document.getElementById("layer-select");
const layerDesc = document.getElementById("layer-desc");
const dateInput = document.getElementById("date-input");
const dateGroup = document.getElementById("date-group");
const tileStatus = document.getElementById("tile-status");
const opacityRange = document.getElementById("opacity-range");
const opacityVal = document.getElementById("opacity-val");
const hudLayer = document.getElementById("hud-layer");
const hudDate = document.getElementById("hud-date");
const cursorCoords = document.getElementById("cursor-coords");
const cursorZoom = document.getElementById("cursor-zoom");

let activeTileLayer = null;

function buildGibsUrl(cfg, dateStr) {
  const effectiveDate = cfg.dated ? dateStr : cfg.fixedDate;
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${cfg.id}/default/${effectiveDate}/${cfg.matrix}/{z}/{y}/{x}.${cfg.ext}`;
}

function updateGibsLayer() {
  const key = layerSelect.value;
  const cfg = GIBS_LAYERS[key];
  const dateStr = dateInput.value || "2026-06-15";

  layerDesc.textContent = cfg.desc;
  dateGroup.style.opacity = cfg.dated ? "1" : "0.55";
  dateInput.disabled = !cfg.dated;

  hudLayer.textContent = cfg.label;
  hudDate.textContent = cfg.dated ? dateStr : `Composite (${cfg.fixedDate})`;

  if (activeTileLayer) {
    map.removeLayer(activeTileLayer);
  }

  tileStatus.textContent = "Loading live GIBS tiles…";
  activeTileLayer = L.tileLayer(buildGibsUrl(cfg, dateStr), {
    maxZoom: cfg.maxZoom,
    opacity: parseFloat(opacityRange.value),
    attribution: "NASA EOSDIS GIBS",
  });

  let loadedCount = 0;
  let errorCount = 0;
  activeTileLayer.on("tileload", () => {
    loadedCount += 1;
    tileStatus.textContent = `Live: ${loadedCount} tiles loaded`;
  });
  activeTileLayer.on("tileerror", () => {
    errorCount += 1;
    if (loadedCount === 0 && errorCount >= 3) {
      tileStatus.textContent = "No data for this date — try an earlier day";
    }
  });

  activeTileLayer.addTo(map);
}

function shiftDate(deltaDays) {
  const d = new Date(dateInput.value + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return;
  d.setUTCDate(d.getUTCDate() + deltaDays);
  dateInput.value = d.toISOString().slice(0, 10);
  updateGibsLayer();
}

layerSelect.addEventListener("change", updateGibsLayer);
dateInput.addEventListener("change", updateGibsLayer);
document.getElementById("btn-prev-day").addEventListener("click", () => shiftDate(-1));
document.getElementById("btn-next-day").addEventListener("click", () => shiftDate(1));

opacityRange.addEventListener("input", () => {
  const v = parseFloat(opacityRange.value);
  opacityVal.textContent = `${Math.round(v * 100)}%`;
  if (activeTileLayer) activeTileLayer.setOpacity(v);
});

document.querySelectorAll(".preset-grid .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    map.flyTo(
      [parseFloat(chip.dataset.lat), parseFloat(chip.dataset.lon)],
      parseInt(chip.dataset.zoom, 10),
      { duration: 0.9 }
    );
  });
});

map.on("mousemove", (e) => {
  cursorCoords.textContent = `${e.latlng.lat.toFixed(2)}°, ${e.latlng.lng.toFixed(2)}°`;
});
map.on("zoomend", () => {
  cursorZoom.textContent = String(map.getZoom());
});

updateGibsLayer();

// --- NASA Image & Video Library Search ---
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const centerFilter = document.getElementById("center-filter");
const yearStart = document.getElementById("year-start");
const yearEnd = document.getElementById("year-end");
const resultsMeta = document.getElementById("results-meta");
const galleryGrid = document.getElementById("gallery-grid");

async function searchNasaLibrary(overrideQuery) {
  const q = (overrideQuery ?? searchInput.value).trim();
  if (!q) return;
  searchInput.value = q;

  const params = new URLSearchParams({ q, media_type: "image", page_size: "24" });
  if (centerFilter.value) params.set("center", centerFilter.value);
  if (yearStart.value) params.set("year_start", yearStart.value);
  if (yearEnd.value) params.set("year_end", yearEnd.value);

  resultsMeta.textContent = `Searching NASA archive for "${q}"…`;
  galleryGrid.innerHTML = "";

  try {
    const res = await fetch(`https://images-api.nasa.gov/search?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const items = (json.collection && json.collection.items) || [];
    const total = (json.collection && json.collection.metadata && json.collection.metadata.total_hits) || items.length;

    resultsMeta.textContent = `Showing ${items.length} of ${total.toLocaleString()} results for "${q}"`;

    if (!items.length) {
      galleryGrid.innerHTML = `<p class="hint">No images matched those filters. Try widening the year range or clearing the center filter.</p>`;
      return;
    }

    items.forEach((item) => {
      const data = (item.data && item.data[0]) || {};
      const link = (item.links && item.links.find((l) => l.render === "image")) || (item.links && item.links[0]);
      if (!link || !link.href) return;

      const card = document.createElement("article");
      card.className = "photo-card";
      const dateStr = (data.date_created || "").slice(0, 10);
      card.innerHTML = `
        <img class="photo-thumb" src="${link.href}" alt="${escapeHtml(data.title || "NASA image")}" loading="lazy" />
        <div class="photo-body">
          <h3 class="photo-title">${escapeHtml(data.title || "Untitled")}</h3>
          <div class="photo-meta mono">${escapeHtml(data.center || "NASA")} &bull; ${escapeHtml(dateStr)}</div>
        </div>
      `;
      card.addEventListener("click", () => openModal(data, link.href));
      galleryGrid.appendChild(card);
    });
  } catch (err) {
    resultsMeta.textContent = `Could not reach images-api.nasa.gov (${err.message})`;
  }
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  searchNasaLibrary();
});

document.querySelectorAll(".topic-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".topic-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    searchNasaLibrary(chip.dataset.q);
  });
});

// --- Lightbox Modal ---
const modal = document.getElementById("img-modal");
const modalImg = document.getElementById("modal-img");
const modalTitle = document.getElementById("modal-title");
const modalDesc = document.getElementById("modal-desc");
const modalTags = document.getElementById("modal-tags");
const modalMeta = document.getElementById("modal-meta");
const modalLink = document.getElementById("modal-link");

function openModal(data, imgUrl) {
  modalImg.src = imgUrl;
  modalImg.alt = data.title || "NASA image";
  modalTitle.textContent = data.title || "Untitled";
  modalDesc.textContent = (data.description || "No description provided.").slice(0, 900);
  const kws = Array.isArray(data.keywords) ? data.keywords.slice(0, 5).join(" • ") : "";
  modalTags.textContent = kws || "NASA ARCHIVE";
  modalMeta.textContent = `ID: ${data.nasa_id || "—"} | Center: ${data.center || "NASA"} | Date: ${(data.date_created || "").slice(0, 10)}`;
  modalLink.href = imgUrl;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

document.getElementById("modal-close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}
