import {
    useContext,
    useMemo,
} from 'react';
import {
    isDefined,
    isNotDefined,
    listToMap,
    randomString,
} from '@togglecorp/fujs';
import Map from '@togglecorp/re-map';
import { removeNull } from '@togglecorp/toggle-form';
import { type } from 'arktype';

import {
    getSavedZoomRange,
    type PartialRasterTileServerInputFields,
} from '#components/domain/RasterTileServerInput/schema';
import TileServerContext from '#contexts/TileServerContext';
import { RasterTileServerNameEnum } from '#generated/types/graphql';
import {
    getRasterSourceMaxZoom,
    getRasterSourceMinZoom,
    MAP_MAX_VIEWPORT_ZOOM_LEVEL,
    MAP_MIN_VIEWPORT_ZOOM_LEVEL,
    MAPLIBRE_TILE_SIZE,
    standardizeQuadKey,
} from '#utils/geo';

const FALLBACK_TILE_URL = 'https://tiles.versatiles.org/assets/styles/eclipse/style.json';

const defaultMapOptions: Omit<maplibregl.MapOptions, 'container' | 'style' | 'children'> = {
    center: [0, 0],
    zoom: 1,
    minZoom: MAP_MIN_VIEWPORT_ZOOM_LEVEL,
    maxZoom: MAP_MAX_VIEWPORT_ZOOM_LEVEL,
    attributionControl: false,
    scrollZoom: false,
    boxZoom: false,
    doubleClickZoom: false,
    touchZoomRotate: false,
    keyboard: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
};

interface Props {
    baseTileServer: PartialRasterTileServerInputFields | undefined;
    children?: React.ReactNode;
    // NOTE: See RASTER_TILE_SIZE for when to use 256 instead of 512
    tileSize?: number;
    disablePan?: boolean;
    // Show the tile server credits on the map
    withAttribution?: boolean;
    // Limit tiles to the zoom range saved on the layer, as the app does for
    // Validate. Without it, tiles are fetched at the map zoom, as the app does
    // for the other project types.
    withSavedZoomRange?: boolean;
}

function BaseMap(props: Props) {
    const {
        baseTileServer,
        children,
        tileSize = MAPLIBRE_TILE_SIZE,
        disablePan,
        withAttribution,
        withSavedZoomRange,
    } = props;

    const { raster: rasterTileServers } = useContext(TileServerContext);

    const rasterTileServerMapping = useMemo(() => listToMap(
        rasterTileServers,
        ({ type: tileType }) => tileType,
    ), [rasterTileServers]);

    const name = baseTileServer?.name;
    const custom = name === RasterTileServerNameEnum.Custom
        ? baseTileServer?.custom
        : undefined;
    // NOTE: Callers often pass a new object on every render; a new map style
    // rebuilds the map and resets its view
    const customDefined = isDefined(custom);
    const customUrl = custom?.url;
    const customCredits = custom?.credits;

    const tileUrl = isDefined(name) ? rasterTileServerMapping[name]?.url : undefined;
    const tileCredits = isDefined(name) ? rasterTileServerMapping[name]?.credits : undefined;
    const zoomRange = withSavedZoomRange ? getSavedZoomRange(baseTileServer) : undefined;
    const minZoom = zoomRange?.minZoom ?? undefined;
    const maxZoom = zoomRange?.maxZoom ?? undefined;

    const baseTileServerDefined = isDefined(baseTileServer);

    const mapInfo = useMemo(() => {
        if (!baseTileServerDefined) {
            return FALLBACK_TILE_URL;
        }

        if (isNotDefined(name)) {
            return undefined;
        }

        if (name === RasterTileServerNameEnum.Custom) {
            if (!customDefined) {
                return undefined;
            }

            return {
                url: customUrl,
                credits: customCredits,
                minzoom: minZoom,
                maxzoom: maxZoom,
            };
        }

        return {
            url: tileUrl,
            credits: tileCredits,
            minzoom: minZoom,
            maxzoom: maxZoom,
        };
    }, [
        baseTileServerDefined,
        customDefined,
        customUrl,
        customCredits,
        maxZoom,
        minZoom,
        name,
        tileCredits,
        tileUrl,
    ]);

    const mapStyle = useMemo(() => {
        if (typeof mapInfo === 'string') {
            return mapInfo;
        }

        if (isNotDefined(mapInfo)) {
            return undefined;
        }

        const result = type('string.url')(mapInfo.url);

        if (result instanceof type.errors) {
            const spec: maplibregl.StyleSpecification = {
                version: 8,
                sources: {},
                layers: [],
            };
            return spec;
        }

        const spec: maplibregl.StyleSpecification = {
            version: 8,
            sources: {
                'base-tile-source': removeNull({
                    type: 'raster',
                    // NOTE: maplibre uses `quadkey` but mapswipe backend uses `quad_key`
                    tiles: [standardizeQuadKey(result)],
                    tileSize,
                    attribution: mapInfo.credits ?? '',
                    minzoom: isDefined(mapInfo.minzoom)
                        ? getRasterSourceMinZoom(mapInfo.minzoom, mapInfo.maxzoom)
                        : null,
                    maxzoom: getRasterSourceMaxZoom(mapInfo.maxzoom) ?? null,
                }),
            },
            layers: [{
                id: 'base-tile-layer',
                type: 'raster',
                source: 'base-tile-source',
            }],
        };
        return spec;
    }, [mapInfo, tileSize]);

    const mapOptions = useMemo((): typeof defaultMapOptions => ({
        ...defaultMapOptions,
        dragPan: !disablePan,
        attributionControl: withAttribution ? { compact: false } : false,
    }), [disablePan, withAttribution]);

    const mapKey = useMemo(() => (
        // FIXME(frozenhelium): map key is added here
        // to completely destroy and create a new map
        // to avoid race condition while recreating layers and sources
        randomString()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    ), [mapStyle]);

    if (isNotDefined(mapStyle)) {
        return null;
    }

    return (
        <Map
            key={mapKey}
            mapStyle={mapStyle}
            mapOptions={mapOptions}
        >
            {children}
        </Map>
    );
}

export default BaseMap;
