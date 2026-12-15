import {
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';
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
import Modal from '#components/Modal';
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

// NOTE: Only what the control shows, so a zoom animation renders it only
// when one of these changes
interface ZoomState {
    tileZoom: number | undefined;
    atMinViewZoom: boolean;
    atMaxViewZoom: boolean;
}

function isSameZoomState(a: ZoomState | undefined, b: ZoomState) {
    return isDefined(a)
        && a.tileZoom === b.tileZoom
        && a.atMinViewZoom === b.atMinViewZoom
        && a.atMaxViewZoom === b.atMaxViewZoom;
}

interface Props {
    compact?: boolean;
    // The zoom range saved on the layer; the label marks its limits
    savedZoomRange?: SavedZoomRange;
    onZoomButtonClick?: () => void;
    // Shown below the map while it is expanded, e.g. the view switch
    expandedFooter?: React.ReactNode;
    // Drawn on top of the map, e.g. a warning
    overlay?: React.ReactNode;
}

// NOTE: Must be rendered as a child of BaseMap to read the map
function MapZoomControl(props: Props) {
    const {
        compact,
        savedZoomRange,
        onZoomButtonClick,
        expandedFooter,
        overlay,
    } = props;

    const { map, mapStyle } = useContext(MapChildContext);
    const source = isNotDefined(mapStyle)
        ? undefined
        : map?.getSource<RasterTileSource>('base-tile-source');

    const [zoomState, setZoomState] = useState<ZoomState | undefined>();
    const [expanded, setExpanded] = useState(false);

    // NOTE: React remounts an element moved to a new parent, which would
    // recreate the map. The map is portaled into this node, and the node is
    // moved between the inline and the modal slot instead.
    const [mapNode] = useState(() => {
        const node = document.createElement('div');
        node.className = styles.mapNode;
        return node;
    });
    const inlineSlotRef = useRef<HTMLDivElement>(null);
    const modalSlotRef = useRef<HTMLDivElement>(null);

    // NOTE: So that quick clicks step from the target zoom, not mid-animation
    const targetViewZoomRef = useRef<number | undefined>();

    useEffect(() => {
        if (isNotDefined(map)) {
            setZoomState(undefined);
            return undefined;
        }

        const handleZoom = () => {
            const viewZoom = map.getZoom();
            const nextZoomState: ZoomState = {
                tileZoom: isDefined(source)
                    ? getRasterTileZoom(viewZoom, source.tileSize, source.maxzoom)
                    : undefined,
                atMinViewZoom: viewZoom <= map.getMinZoom(),
                atMaxViewZoom: viewZoom >= map.getMaxZoom(),
            };
            setZoomState((prevZoomState) => (
                isSameZoomState(prevZoomState, nextZoomState) ? prevZoomState : nextZoomState
            ));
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
    }, [map, source]);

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

    useLayoutEffect(() => {
        const slot = expanded ? modalSlotRef.current : inlineSlotRef.current;
        slot?.appendChild(mapNode);
    }, [expanded, mapNode]);

    const tileZoomLabel = isDefined(source) && isDefined(zoomState?.tileZoom)
        ? getTileZoomLabel(
            zoomState.tileZoom,
            {
                min: isDefined(savedZoomRange?.minZoom) ? source.minzoom : undefined,
                max: isDefined(savedZoomRange?.maxZoom) ? source.maxzoom : undefined,
            },
        )
        : undefined;

    const mapArea = (
        <div className={_cs(styles.mapArea, expanded && styles.expanded)}>
            <DefaultMapContainer
                className={styles.mapContainer}
                compact={compact}
            />
            {overlay}
            {isDefined(tileZoomLabel) && (
                <div
                    className={styles.zoomLabel}
                    title={tileZoomLabel.title}
                >
                    {tileZoomLabel.label}
                </div>
            )}
            {isDefined(zoomState) && (
                <div className={styles.controls}>
                    <div className={styles.controlGroup}>
                        <RawButton
                            name={1}
                            className={styles.button}
                            onClick={handleZoomClick}
                            disabled={zoomState.atMaxViewZoom}
                            title="Zoom in"
                            aria-label="Zoom in"
                        >
                            <PiPlus />
                        </RawButton>
                        <RawButton
                            name={-1}
                            className={styles.button}
                            onClick={handleZoomClick}
                            disabled={zoomState.atMinViewZoom}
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
            )}
        </div>
    );

    return (
        <>
            {createPortal(mapArea, mapNode)}
            <div ref={inlineSlotRef} />
            {expanded && (
                <Modal
                    size="lg"
                    onClose={handleExpandClick}
                    contentClassName={styles.modalContent}
                    footer={isDefined(expandedFooter) && (
                        <div className={styles.footer}>
                            {expandedFooter}
                        </div>
                    )}
                >
                    <div
                        ref={modalSlotRef}
                        className={styles.modalSlot}
                    />
                </Modal>
            )}
        </>
    );
}

export default MapZoomControl;
