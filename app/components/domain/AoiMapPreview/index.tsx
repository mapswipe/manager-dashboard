import {
    isDefined,
    isNotDefined,
} from '@togglecorp/fujs';

import {
    getSavedZoomRange,
    type PartialRasterTileServerInputFields,
} from '#components/domain/RasterTileServerInput/schema';
import InlineLayout from '#components/InlineLayout';
import ListLayout from '#components/ListLayout';
import {
    getRasterMaxViewZoom,
    MAPLIBRE_TILE_SIZE,
} from '#utils/geo';

import BaseMap from '../BaseMap';
import GeoJsonAssetMapSource from '../GeoJsonAssetMapSource';
import MapZoomControl from '../MapZoomControl';
import MapZoomViewSelectInput from '../MapZoomViewSelectInput';
import useMapZoomView, { type MapZoomViewState } from '../MapZoomViewSelectInput/useMapZoomView';

interface Props {
    className?: string;
    baseTileServer: PartialRasterTileServerInputFields | undefined;
    // NOTE: See RASTER_TILE_SIZE for when to use 256 instead of 512
    tileSize?: number;
    withSavedZoomRange?: boolean;
    disablePan?: boolean;
    compact?: boolean;
    aoiGeoJsonAssetId: string | undefined;
    defaultBounds?: GeoJSON.Polygon | null;
    // The zoom the AOI is centered at in the "Zoom level" view. Without it,
    // the map always shows the AOI bounds. With withSavedZoomRange, the view
    // is "Highest zoom" instead, at the saved highest zoom.
    zoomLevel?: number;
    // Shares the view with other maps; the caller then renders the switch
    zoomViewState?: MapZoomViewState;
    // Extra map sources and layers, drawn below the AOI outline
    children?: React.ReactNode;
    // Drawn on top of the map, e.g. a warning
    mapOverlay?: React.ReactNode;
}

function AoiMapPreview(props: Props) {
    const {
        className,
        baseTileServer,
        tileSize = MAPLIBRE_TILE_SIZE,
        withSavedZoomRange,
        disablePan,
        compact,
        aoiGeoJsonAssetId,
        defaultBounds,
        zoomLevel: zoomLevelFromProps,
        zoomViewState: zoomViewStateFromProps,
        children,
        mapOverlay,
    } = props;

    const ownZoomViewState = useMapZoomView();
    const {
        zoomView,
        selectedZoomView,
        fitKey,
        setZoomView,
        clearZoomViewSelection,
    } = zoomViewStateFromProps ?? ownZoomViewState;

    const savedZoomRange = withSavedZoomRange ? getSavedZoomRange(baseTileServer) : undefined;
    const zoomLevel = withSavedZoomRange
        ? getRasterMaxViewZoom(tileSize, savedZoomRange?.maxZoom ?? undefined)
        : zoomLevelFromProps;

    const zoomViewSelectInput = isDefined(zoomLevel) ? (
        <MapZoomViewSelectInput
            value={selectedZoomView}
            onChange={setZoomView}
            zoomLevelLabel={withSavedZoomRange ? 'Highest zoom' : undefined}
        />
    ) : undefined;

    return (
        <ListLayout
            className={className}
            layout="block"
        >
            <BaseMap
                baseTileServer={baseTileServer}
                tileSize={tileSize}
                withSavedZoomRange={withSavedZoomRange}
                disablePan={disablePan}
                withAttribution
            >
                <MapZoomControl
                    compact={compact}
                    savedZoomRange={savedZoomRange}
                    onZoomButtonClick={clearZoomViewSelection}
                    expandedFooter={zoomViewSelectInput}
                    overlay={mapOverlay}
                />
                {children}
                <GeoJsonAssetMapSource
                    geoJsonAssetId={aoiGeoJsonAssetId}
                    defaultBounds={defaultBounds}
                    zoomLevel={zoomView === 'zoomLevel' ? zoomLevel : undefined}
                    withPadding={zoomView === 'aoiBounds'}
                    fitKey={fitKey}
                />
            </BaseMap>
            {isDefined(zoomViewSelectInput) && isNotDefined(zoomViewStateFromProps) && (
                <InlineLayout withCenteredContent>
                    {zoomViewSelectInput}
                </InlineLayout>
            )}
        </ListLayout>
    );
}

export default AoiMapPreview;
