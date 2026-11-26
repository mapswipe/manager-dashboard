import {
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react';
import {
    PiMinus,
    PiPlus,
} from 'react-icons/pi';
import {
    bound,
    isDefined,
    isNotDefined,
} from '@togglecorp/fujs';
import { MapChildContext } from '@togglecorp/re-map';
import type {
    MapLibreEvent,
    RasterTileSource,
} from 'maplibre-gl';

import DefaultMapContainer from '#components/DefaultMapContainer';
import RawButton from '#components/RawButton';
import {
    getRasterTileZoom,
    getTileZoomLabel,
} from '#utils/geo';

import styles from './styles.module.css';

// NOTE: maplibre copies easeTo's eventData onto the events the ease fires
interface ZoomButtonEventData {
    fromZoomButton?: boolean;
}

interface Props {
    compact?: boolean;
    // Mark the tile zoom against the zoom range saved on the layer
    withSavedZoomRange?: boolean;
    onZoomButtonClick?: () => void;
}

// NOTE: Must be rendered as a child of BaseMap to read the map
function MapZoomControl(props: Props) {
    const {
        compact,
        withSavedZoomRange,
        onZoomButtonClick,
    } = props;

    const { map, mapStyle } = useContext(MapChildContext);
    const source = isNotDefined(mapStyle)
        ? undefined
        : map?.getSource<RasterTileSource>('base-tile-source');

    const [viewZoom, setViewZoom] = useState<number | undefined>();

    // NOTE: So that quick clicks step from the target zoom, not mid-animation
    const targetViewZoomRef = useRef<number | undefined>();

    useEffect(() => {
        if (isNotDefined(map)) {
            setViewZoom(undefined);
            return undefined;
        }

        const handleZoom = () => {
            setViewZoom(map.getZoom());
        };

        const handleMoveStart = (e: MapLibreEvent & ZoomButtonEventData) => {
            if (!e.fromZoomButton) {
                targetViewZoomRef.current = undefined;
            }
        };

        handleZoom();
        map.on('zoom', handleZoom);
        map.on('movestart', handleMoveStart);

        return () => {
            map.off('zoom', handleZoom);
            map.off('movestart', handleMoveStart);
        };
    }, [map]);

    const handleZoomClick = useCallback((step: number) => {
        if (isNotDefined(map)) {
            return;
        }

        const baseViewZoom = map.isEasing() && isDefined(targetViewZoomRef.current)
            ? targetViewZoomRef.current
            : map.getZoom();

        const nextViewZoom = bound(baseViewZoom + step, map.getMinZoom(), map.getMaxZoom());

        targetViewZoomRef.current = nextViewZoom;
        const eventData: ZoomButtonEventData = { fromZoomButton: true };
        map.easeTo({ zoom: nextViewZoom }, eventData);
        onZoomButtonClick?.();
    }, [map, onZoomButtonClick]);

    const mapLoaded = isDefined(map) && isDefined(source) && isDefined(viewZoom);

    const atMinViewZoom = mapLoaded && viewZoom <= map.getMinZoom();
    const atMaxViewZoom = mapLoaded && viewZoom >= map.getMaxZoom();

    const tileZoomLabel = mapLoaded
        ? getTileZoomLabel(
            getRasterTileZoom(viewZoom, source.tileSize, source.maxzoom),
            withSavedZoomRange ? { min: source.minzoom, max: source.maxzoom } : undefined,
        )
        : undefined;

    return (
        <div className={styles.mapZoomControl}>
            <DefaultMapContainer compact={compact} />
            {isDefined(tileZoomLabel) && (
                <>
                    <div
                        className={styles.zoomLabel}
                        title={tileZoomLabel.title}
                    >
                        {tileZoomLabel.label}
                    </div>
                    <div className={styles.zoomButtons}>
                        <RawButton
                            name={1}
                            className={styles.button}
                            onClick={handleZoomClick}
                            disabled={atMaxViewZoom}
                            title="Zoom in"
                            aria-label="Zoom in"
                        >
                            <PiPlus />
                        </RawButton>
                        <RawButton
                            name={-1}
                            className={styles.button}
                            onClick={handleZoomClick}
                            disabled={atMinViewZoom}
                            title="Zoom out"
                            aria-label="Zoom out"
                        >
                            <PiMinus />
                        </RawButton>
                    </div>
                </>
            )}
        </div>
    );
}

export default MapZoomControl;
