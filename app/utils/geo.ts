import {
    bboxToTile,
    getChildren,
    tileToGeoJSON,
} from '@mapbox/tilebelt';
import {
    bound,
    compareNumber,
    isDefined,
    isNotDefined,
} from '@togglecorp/fujs';
import turfBbox from '@turf/bbox';

export type BoundingBox = [number, number, number, number];

export function getCenterFromBBox(bbox: BoundingBox | undefined): [number, number] {
    if (isNotDefined(bbox)) {
        return [0, 0];
    }

    const [minLon, minLat, maxLon, maxLat] = bbox;
    const centerLon = (minLon + maxLon) / 2;
    const centerLat = (minLat + maxLat) / 2;
    return [centerLon, centerLat] as const; // [longitude, latitude]
}

export function getBbox(geoJson: GeoJSON.GeoJSON | undefined): BoundingBox | undefined {
    if (isNotDefined(geoJson)) {
        return undefined;
    }

    const bounds = turfBbox(geoJson);
    return [bounds[0], bounds[1], bounds[2], bounds[3]];
}

// NOTE: maplibre fetches tile zoom = round(view zoom + log2(512 / tileSize)).
// Validate maps use 256, the real size of the tile images, as the app's
// maplibre map does, so both fetch the same imagery for the same view.
// Other project types keep 512, so the fetched tile zoom equals the map zoom
// (the project zoom), as the app loads those tiles as images at that zoom.
export const RASTER_TILE_SIZE = 256;

// NOTE: The view limit, not the imagery limit, same as the mobile app. Each
// layer's own zoom range goes to its raster source, and tiles above it are enlarged.
export const MAP_MIN_VIEWPORT_ZOOM_LEVEL = 0;
export const MAP_MAX_VIEWPORT_ZOOM_LEVEL = 24;

export const MAPLIBRE_TILE_SIZE = 512;

// NOTE: The maxzoom maplibre gives a raster source when none is set.
// Above it, maplibre enlarges the tiles of this zoom.
const MAPLIBRE_DEFAULT_SOURCE_MAX_ZOOM = 22;

// NOTE: The deepest tile zoom maplibre can handle at all. A source maxzoom
// above it makes maplibre throw while looking for child tiles, which stops
// the map from rendering. It is also the highest tile zoom the view limit reaches.
const MAPLIBRE_TILE_ZOOM_LIMIT = 25;

// NOTE: The max zoom has no upper bound (drone imagery), so cap it for maplibre
export function getRasterSourceMaxZoom(maxZoom: number | undefined) {
    return isDefined(maxZoom) ? Math.min(maxZoom, MAPLIBRE_TILE_ZOOM_LIMIT) : undefined;
}

// NOTE: A minzoom above the source's maxzoom makes maplibre fetch no tiles
export function getRasterSourceMinZoom(minZoom: number, maxZoom: number | undefined) {
    return bound(minZoom, 0, getRasterSourceMaxZoom(maxZoom) ?? MAPLIBRE_DEFAULT_SOURCE_MAX_ZOOM);
}

// NOTE: The view zoom at which the tiles reach the max zoom
export function getRasterMaxViewZoom(tileSize: number, maxZoom: number | undefined) {
    return (getRasterSourceMaxZoom(maxZoom) ?? MAPLIBRE_DEFAULT_SOURCE_MAX_ZOOM)
        - Math.log2(MAPLIBRE_TILE_SIZE / tileSize);
}

export function getRasterTileZoom(
    viewZoom: number,
    tileSize: number,
    tileMaxZoom: number,
) {
    return bound(
        Math.round(viewZoom + Math.log2(MAPLIBRE_TILE_SIZE / tileSize)),
        0,
        tileMaxZoom,
    );
}

// NOTE: Marks only the limits the user specified on the layer
export function getTileZoomLabel(
    tileZoom: number,
    specifiedTileZoomRange?: { min?: number, max?: number },
) {
    const { min, max } = specifiedTileZoomRange ?? {};

    if (isDefined(min) && tileZoom < min) {
        return {
            label: `z=${tileZoom} (below your specified lowest zoom)`,
            title: `No imagery is fetched below your specified lowest zoom ${min}`,
        };
    }
    if (isDefined(max) && tileZoom === max) {
        return {
            label: `z=${tileZoom} (at your specified highest zoom)`,
            title: `Imagery is shown at your specified highest zoom ${max} and enlarged above it`,
        };
    }
    if (isDefined(min) && tileZoom === min) {
        return {
            label: `z=${tileZoom} (at your specified lowest zoom)`,
            title: `Imagery is shown at your specified lowest zoom ${min}`,
        };
    }
    return {
        label: `z=${tileZoom}`,
        title: `Imagery tiles are fetched at zoom ${tileZoom}`,
    };
}

// NOTE: A point or a very small feature is shown with this much ground around
// it, enough context for satellite imagery
const MIN_FIT_SIZE_IN_METERS = 20;
const METERS_PER_DEGREE_LATITUDE = 111_320;

// Grow the bbox around its center to at least the given size on the ground
function expandBbox(bbox: BoundingBox, minSizeInMeters: number): BoundingBox {
    const [minLon, minLat, maxLon, maxLat] = bbox;
    const [centerLon, centerLat] = getCenterFromBBox(bbox);

    const halfLat = minSizeInMeters / 2 / METERS_PER_DEGREE_LATITUDE;
    const halfLon = halfLat / Math.cos((centerLat * Math.PI) / 180);

    return [
        Math.min(minLon, centerLon - halfLon),
        Math.min(minLat, centerLat - halfLat),
        Math.max(maxLon, centerLon + halfLon),
        Math.max(maxLat, centerLat + halfLat),
    ];
}

export function getFitBbox(bbox: BoundingBox): BoundingBox {
    return expandBbox(bbox, MIN_FIT_SIZE_IN_METERS);
}

export function getZoomLevelFromBbox(bbox: BoundingBox | undefined) {
    if (isNotDefined(bbox)) {
        return 14;
    }

    const tile = bboxToTile(bbox);
    return tile[2];
}

export function standardizeQuadKey(url: string) {
    // NOTE: maplibre uses `quadkey` but mapswipe backend uses `quad_key`
    return url.replace('{quad_key}', '{quadkey}');
}

export function createSubGridGeoJsonFromTile(
    x: number,
    y: number,
    z: number,
    subgridSize: 1 | 2 | 3,
    reference: (number | undefined)[] | undefined,
) {
    let childrenTiles = getChildren(
        [x, y, z],
    );

    if (subgridSize > 1) {
        new Array(subgridSize - 1).keys().forEach(() => {
            childrenTiles = childrenTiles.flatMap((tile) => (
                getChildren(tile)
            ));
        });
    }

    // 1, 2  ->  1.1 1.2  2.1 2.2
    // 3, 4      1.3 1.4  2.3 2.4
    //
    //           3.1 3.2  4.1 4.2
    //           3.3 3.4  4.3 4.4
    // For this, list would look like [1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2,3, ...]
    // Ordering it to [1.1, 1.2, 2.1, 2.2, 1.3, 1.4, 2.3, ...]
    // Fixing the order of subgrids (since they're created recursively)
    childrenTiles.sort(
        (a, b) => compareNumber(a[1], b[1]) || compareNumber(a[0], b[0]),
    );

    const geojson: GeoJSON.GeoJSON = {
        type: 'FeatureCollection' as const,
        features: childrenTiles.map((tile, i) => ({
            type: 'Feature' as const,
            geometry: tileToGeoJSON(tile),
            properties: {
                tile_x: x,
                tile_y: y,
                tile_z: z,
                reference: reference?.[i],
            },
        })),
    };

    return geojson;
}

export function createGeoJsonFromTiles(
    tiles: {
        tileX: number | undefined,
        tileY: number | undefined,
        tileZ: number | undefined,
        reference: number | undefined,
    }[] | undefined,
) {
    if (isNotDefined(tiles) || tiles.length === 0) {
        return undefined;
    }

    const tilesSafe = tiles.map((tile) => {
        const {
            tileX,
            tileY,
            tileZ,
        } = tile;

        if (isNotDefined(tileX) || isNotDefined(tileY) || isNotDefined(tileZ)) {
            return undefined;
        }

        return {
            ...tile,
            tileX,
            tileY,
            tileZ,
        };
    }).filter(isDefined);

    if (tilesSafe.length === 0) {
        return undefined;
    }

    const geojson: GeoJSON.GeoJSON = {
        type: 'FeatureCollection' as const,
        features: tilesSafe.map((tile) => {
            const {
                tileX,
                tileY,
                tileZ,
                reference,
            } = tile;

            const feature = {
                type: 'Feature' as const,
                geometry: tileToGeoJSON([tileX, tileY, tileZ]),
                properties: {
                    tile_x: tileX,
                    tile_y: tileY,
                    tile_z: tileZ,
                    reference: reference ?? 0,
                },
            };

            return feature;
        }).filter(isDefined),
    };

    return geojson;
}
