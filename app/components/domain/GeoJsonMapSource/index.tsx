import {
    ComponentProps,
    useContext,
    useEffect,
    useMemo,
} from 'react';
import { pointToTileFraction } from '@mapbox/tilebelt';
import {
    isDefined,
    isNotDefined,
} from '@togglecorp/fujs';
import {
    MapBounds,
    MapCenter,
    MapChildContext,
    MapLayer,
    MapSource,
} from '@togglecorp/re-map';

import {
    BoundingBox,
    getBbox,
    getFitBbox,
} from '#utils/geo';

function getTileZ(bbox: BoundingBox) {
    // check for if bounding box fits into a single tile in width and height
    // at a given zoom level
    // start to check for zoom level 19 and
    // then go to lower levels when needed
    // zoom level 19 is considered here as the maximum zoom that we support
    // zoom level 14 is the minimum zoom level
    let tileZ = 19;
    while (tileZ >= 14) {
        // get the tiles for the bbox coordinates
        const tileAFraction = pointToTileFraction(
            bbox[0],
            bbox[1],
            tileZ,
        );
        const tileBFraction = pointToTileFraction(
            bbox[2],
            bbox[3],
            tileZ,
        );

        // check if bbox fits into one tile at this zoom level
        // need to check in x and y dimensions
        const yDifference = Math.abs(tileAFraction[0] - tileBFraction[0]);
        const xDifference = Math.abs(tileAFraction[1] - tileBFraction[1]);

        if (yDifference < 1 && xDifference < 1) {
            // x dimension and y dimension fit into a box with the size of one tile
            break;
        }
        tileZ -= 1;
    }
    return tileZ;
}

const geoJsonSourceOptions: Omit<maplibregl.GeoJSONSourceSpecification, 'data'> = {
    type: 'geojson',
};

const geoJsonLayerOptions: ComponentProps<typeof MapLayer>['layerOptions'] = {
    type: 'line',
    paint: {
        'line-color': '#ffffff',
        'line-width': 2,
        'line-opacity': 1,
    },
    layout: {
        visibility: 'visible',
    },
};

interface Props {
    geoJson: (
        GeoJSON.FeatureCollection<GeoJSON.Geometry>
        | GeoJSON.Feature<GeoJSON.Geometry>
        | GeoJSON.Geometry
        | undefined | null
    );
    sourceKey: string;
    layerKey: string;
    layerOptions?: typeof geoJsonLayerOptions;

    fit?: 'single-tile' | 'default';
    overrideZoomLevel?: number;
    overrideBounds?: GeoJSON.Polygon | null;
    withPadding?: boolean;
    // Fraction of the map width and height kept clear on each side when
    // fitting the bounds, as the app fits a Validate feature; takes precedence
    // over withPadding and also grows small features to the minimum fit size
    fitPaddingRatio?: number;
    // Fit only when the map, the bounds or the zoom change, keeping the view
    // when the map resizes
    fitOnce?: boolean;
    // With fitOnce, a change fits again
    fitKey?: number;
}

function GeoJsonMapSource(props: Props) {
    const {
        geoJson,
        overrideZoomLevel,
        sourceKey,
        layerKey,
        withPadding,
        layerOptions = geoJsonLayerOptions,
        overrideBounds,
        fit = 'default',
        fitPaddingRatio,
        fitOnce,
        fitKey,
    } = props;

    const { map } = useContext(MapChildContext);

    const bounds = useMemo(
        () => {
            if (isDefined(overrideBounds)) {
                return getBbox(overrideBounds);
            }

            if (isDefined(geoJson)) {
                return getBbox(geoJson as GeoJSON.GeoJSON);
            }

            return undefined;
        },
        [geoJson, overrideBounds],
    );

    const zoomLevel = useMemo(
        () => {
            if (isDefined(overrideZoomLevel)) {
                return overrideZoomLevel;
            }

            if (isDefined(bounds) && fit === 'single-tile') {
                return getTileZ(bounds) - 1;
            }

            return undefined;
        },
        [bounds, overrideZoomLevel, fit],
    );

    const fitBounds = useMemo(
        () => (isDefined(bounds) && isDefined(fitPaddingRatio) ? getFitBbox(bounds) : bounds),
        [bounds, fitPaddingRatio],
    );

    const fitPadding = useMemo(
        () => {
            if (isNotDefined(fitPaddingRatio) || isNotDefined(map)) {
                return withPadding ? 20 : 0;
            }

            const container = map.getContainer();
            const horizontal = container.clientWidth * fitPaddingRatio;
            const vertical = container.clientHeight * fitPaddingRatio;

            return {
                top: vertical,
                bottom: vertical,
                left: horizontal,
                right: horizontal,
            };
        },
        [map, fitPaddingRatio, withPadding],
    );

    const center = useMemo<[number, number] | undefined>(() => {
        if (isNotDefined(bounds)) {
            return undefined;
        }

        const x1 = bounds[0];
        const y1 = bounds[1];
        const x2 = bounds[2];
        const y2 = bounds[3];

        const centerX = (x1 + x2) / 2;
        const centerY = (y1 + y2) / 2;

        return [centerX, centerY];
    }, [bounds]);

    // NOTE: MapBounds makes re-map refit the bounds on every resize
    useEffect(() => {
        if (!fitOnce || isNotDefined(map)) {
            return;
        }

        if (isDefined(zoomLevel) && isDefined(center)) {
            map.jumpTo({
                center,
                zoom: zoomLevel,
            });
        } else if (isDefined(fitBounds)) {
            map.fitBounds(fitBounds, {
                padding: fitPadding,
                duration: 0,
            });
        }
    }, [fitOnce, fitKey, map, zoomLevel, center, fitBounds, fitPadding]);

    return (
        <>
            {isDefined(geoJson) && (
                <MapSource
                    key={sourceKey}
                    sourceKey={sourceKey}
                    sourceOptions={geoJsonSourceOptions}
                    geoJson={geoJson as GeoJSON.FeatureCollection}
                >
                    <MapLayer
                        key={layerKey}
                        layerKey={layerKey}
                        layerOptions={layerOptions}
                    />
                </MapSource>
            )}
            {!fitOnce && isNotDefined(zoomLevel) && isDefined(fitBounds) && (
                <MapBounds
                    bounds={fitBounds}
                    duration={0}
                    padding={fitPadding}
                />
            )}
            {!fitOnce && isDefined(zoomLevel) && isDefined(center) && (
                <MapCenter
                    center={center}
                    centerOptions={{
                        zoom: zoomLevel,
                        duration: 0,
                        padding: withPadding ? 20 : 0,
                    }}
                />
            )}
        </>
    );
}

export default GeoJsonMapSource;
