#!/bin/sh
set -e

DATA_DIR="/data"
PBF_PATH="${DATA_DIR}/argentina-latest.osm.pbf"
OSRM_PATH="${DATA_DIR}/argentina-latest.osrm"
PBF_URL="https://download.geofabrik.de/south-america/argentina-latest.osm.pbf"
PROFILE="/opt/car.lua"

mkdir -p "${DATA_DIR}"

# Download Argentina OSM extract if missing
if [ ! -f "${PBF_PATH}" ]; then
  echo "[osrm] Downloading Argentina OSM extract..."
  curl -L -o "${PBF_PATH}" "${PBF_URL}"
  echo "[osrm] Download complete."
fi

# Build OSRM data if missing or PBF is newer
if [ ! -f "${OSRM_PATH}" ] || [ "${PBF_PATH}" -nt "${OSRM_PATH}" ]; then
  echo "[osrm] Extracting OSRM data (this takes 5–10 min on first run)..."
  osrm-extract -p "${PROFILE}" "${PBF_PATH}"

  echo "[osrm] Contracting graph..."
  osrm-contract "${OSRM_PATH}"

  echo "[osrm] Build complete."
fi

echo "[osrm] Starting OSRM routed on port 5000..."
exec osrm-routed --algorithm ch --ip 0.0.0.0 --port 5000 "${OSRM_PATH}"
