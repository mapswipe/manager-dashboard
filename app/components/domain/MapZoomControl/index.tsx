import {
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react';
import {
    PiCornersIn,
    PiCornersOut,
    PiMinus,
    PiPlus,
} from 'react-icons/pi';
import {
    _cs,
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
import { type SavedZoomRange } from '#components/domain/RasterTileServerInput/schema';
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
    // The zoom range saved on the layer; the label marks its limits
    savedZoomRange?: SavedZoomRange;
    onZoomButtonClick?: () => void;
    // Shown below the map while it is expanded, e.g. the view switch
    expandedFooter?: React.ReactNode;
}

// NOTE: Must be rendered as a child of BaseMap to read the map
function MapZoomControl(props: Props) {
    const {
        compact,
        savedZoomRange,
        onZoomButtonClick,
        expandedFooter,
    } = props;

    const { map, mapStyle } = useContext(MapChildContext);
    const source = isNotDefined(mapStyle)
        ? undefined
        : map?.getSource<RasterTileSource>('base-tile-source');

    const [viewZoom, setViewZoom] = useState<number | undefined>();
    const [expanded, setExpanded] = useState(false);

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

    const handleExpandClick = useCallback(() => {
        setExpanded((prevExpanded) => !prevExpanded);
    }, []);

    useEffect(() => {
        if (!expanded) {
            return undefined;
        }

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setExpanded(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [expanded]);

    const mapLoaded = isDefined(map) && isDefined(source) && isDefined(viewZoom);

    const atMinViewZoom = mapLoaded && viewZoom <= map.getMinZoom();
    const atMaxViewZoom = mapLoaded && viewZoom >= map.getMaxZoom();

    const tileZoomLabel = mapLoaded
        ? getTileZoomLabel(
            getRasterTileZoom(viewZoom, source.tileSize, source.maxzoom),
            {
                min: isDefined(savedZoomRange?.minZoom) ? source.minzoom : undefined,
                max: isDefined(savedZoomRange?.maxZoom) ? source.maxzoom : undefined,
            },
        )
        : undefined;

    return (
        <>
            {expanded && (
                <RawButton
                    name={undefined}
                    className={styles.backdrop}
                    onClick={handleExpandClick}
                    tabIndex={-1}
                    aria-label="Collapse map"
                />
            )}
            <div className={_cs(styles.mapZoomControl, expanded && styles.expanded)}>
                <div className={styles.mapArea}>
                    <DefaultMapContainer
                        className={styles.mapContainer}
                        compact={compact}
                    />
                    {isDefined(tileZoomLabel) && (
                        <>
                            <div
                                className={styles.zoomLabel}
                                title={tileZoomLabel.title}
                            >
                                {tileZoomLabel.label}
                            </div>
                            <div className={styles.controls}>
                                <div className={styles.controlGroup}>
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
                                <div className={styles.controlGroup}>
                                    <RawButton
                                        name={undefined}
                                        className={styles.button}
                                        onClick={handleExpandClick}
                                        title={expanded ? 'Collapse map' : 'Expand map'}
                                        aria-label={expanded ? 'Collapse map' : 'Expand map'}
                                    >
                                        {expanded ? <PiCornersIn /> : <PiCornersOut />}
                                    </RawButton>
                                </div>
                            </div>
                        </>
                    )}
                </div>
                {expanded && isDefined(expandedFooter) && (
                    <div className={styles.footer}>
                        {expandedFooter}
                    </div>
                )}
            </div>
        </>
    );
}

export default MapZoomControl;
