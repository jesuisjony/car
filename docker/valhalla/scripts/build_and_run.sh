#!/bin/sh
set -e

DATA_DIR="/data/valhalla"
CONFIG="${DATA_DIR}/valhalla.json"
TILE_DIR="${DATA_DIR}/tiles"
PBF_PATH="${DATA_DIR}/argentina-latest.osm.pbf"
PBF_URL="https://download.geofabrik.de/south-america/argentina-latest.osm.pbf"

mkdir -p "${DATA_DIR}" "${TILE_DIR}"

# Download Argentina OSM extract if missing
if [ ! -f "${PBF_PATH}" ]; then
  echo "[valhalla] Downloading Argentina OSM extract..."
  curl -L -o "${PBF_PATH}" "${PBF_URL}"
  echo "[valhalla] Download complete."
fi

# Build tiles if missing or PBF is newer
if [ ! -d "${TILE_DIR}" ] || [ "${PBF_PATH}" -nt "${TILE_DIR}" ]; then
  echo "[valhalla] Building tiles (this takes 10–20 min on first run)..."
  valhalla_build_config \
    --mjolnir-tile-dir "${TILE_DIR}" \
    --mjolnir-tile-extract "${DATA_DIR}/valhalla_tiles.tar" \
    --mjolnir-timezone "${DATA_DIR}/timezones.sqlite" \
    --mjolnir-admin "${DATA_DIR}/admins.sqlite" \
    > "${CONFIG}"

  valhalla_build_tiles -c "${CONFIG}" "${PBF_PATH}"

  # Build tile extract for faster startup
  valhalla_build_extract -c "${CONFIG}" -v

  echo "[valhalla] Tile build complete."
fi

# Create config if missing
if [ ! -f "${CONFIG}" ]; then
  valhalla_build_config \
    --mjolnir-tile-dir "${TILE_DIR}" \
    --mjolnir-tile-extract "${DATA_DIR}/valhalla_tiles.tar" \
    --mjolnir-timezone "${DATA_DIR}/timezones.sqlite" \
    --mjolnir-admin "${DATA_DIR}/admins.sqlite" \
    > "${CONFIG}"
fi

echo "[valhalla] Starting service on port 8002..."
exec valhalla_service "${CONFIG}" 1
