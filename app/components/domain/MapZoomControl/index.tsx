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

    const [zoomState, setZoomState] = useState<ZoomState | undefined>();
    const [expanded, setExpanded] = useState(false);

    const dialogRef = useRef<HTMLDialogElement>(null);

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

    // NOTE: Escape on a modal dialog fires cancel; the expanded state is kept
    // in React instead of letting the dialog close itself
    const handleDialogCancel = useCallback((e: React.SyntheticEvent<HTMLDialogElement>) => {
        e.preventDefault();
        setExpanded(false);
    }, []);

    // NOTE: The same dialog element shows the map inline and as a modal, so
    // the map is kept. showModal() makes the rest of the page inert.
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!expanded || !dialog) {
            return undefined;
        }

        dialog.close();
        dialog.showModal();

        const { overflow } = document.documentElement.style;
        document.documentElement.style.overflow = 'hidden';

        // NOTE: A click on the backdrop targets the dialog, outside its box
        const handleClick = (e: MouseEvent) => {
            if (e.target !== dialog) {
                return;
            }
            const rect = dialog.getBoundingClientRect();
            const insideDialog = e.clientX >= rect.left && e.clientX <= rect.right
                && e.clientY >= rect.top && e.clientY <= rect.bottom;
            if (!insideDialog) {
                setExpanded(false);
            }
        };
        dialog.addEventListener('click', handleClick);

        return () => {
            dialog.removeEventListener('click', handleClick);
            document.documentElement.style.overflow = overflow;
            dialog.close();
            dialog.show();
        };
    }, [expanded]);

    const tileZoomLabel = isDefined(source) && isDefined(zoomState?.tileZoom)
        ? getTileZoomLabel(
            zoomState.tileZoom,
            {
                min: isDefined(savedZoomRange?.minZoom) ? source.minzoom : undefined,
                max: isDefined(savedZoomRange?.maxZoom) ? source.maxzoom : undefined,
            },
        )
        : undefined;

    return (
        <dialog
            ref={dialogRef}
            className={_cs(styles.mapZoomControl, expanded && styles.expanded)}
            onCancel={handleDialogCancel}
            open
        >
            <div className={styles.mapArea}>
                <DefaultMapContainer
                    className={styles.mapContainer}
                    compact={compact}
                />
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
            {expanded && isDefined(expandedFooter) && (
                <div className={styles.footer}>
                    {expandedFooter}
                </div>
            )}
        </dialog>
    );
}

export default MapZoomControl;
