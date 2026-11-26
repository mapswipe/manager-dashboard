import { useState } from 'react';
import {
    isDefined,
    isNotDefined,
} from '@togglecorp/fujs';

import { type PartialRasterTileServerInputFields } from '#components/domain/RasterTileServerInput/schema';
import InlineLayout from '#components/InlineLayout';
import ListLayout from '#components/ListLayout';

import BaseMap from '../BaseMap';
import GeoJsonAssetMapSource from '../GeoJsonAssetMapSource';
import MapZoomControl from '../MapZoomControl';
import MapZoomViewSelectInput, { type MapZoomViewType } from '../MapZoomViewSelectInput';

interface Props {
    baseTileServer: PartialRasterTileServerInputFields | undefined;
    // NOTE: See RASTER_TILE_SIZE for when to use 256 instead of 512
    tileSize?: number;
    withSavedZoomRange?: boolean;
    disablePan?: boolean;
    compact?: boolean;
    aoiGeoJsonAssetId: string | undefined;
    defaultBounds?: GeoJSON.Polygon | null;
    // The zoom the AOI is centered at in the "Zoom level" view. Without it,
    // the map always shows the AOI bounds.
    zoomLevel?: number;
    // Shares the view with other maps; the caller then renders the switch
    zoomView?: MapZoomViewType;
    // Extra map sources and layers, drawn below the AOI outline
    children?: React.ReactNode;
}

function AoiMapPreview(props: Props) {
    const {
        baseTileServer,
        tileSize,
        withSavedZoomRange,
        disablePan,
        compact,
        aoiGeoJsonAssetId,
        defaultBounds,
        zoomLevel,
        zoomView: zoomViewFromProps,
        children,
    } = props;

    const [ownZoomView, setOwnZoomView] = useState<MapZoomViewType>('aoiBounds');
    const zoomView = zoomViewFromProps ?? ownZoomView;

    return (
        <ListLayout layout="block">
            <BaseMap
                baseTileServer={baseTileServer}
                tileSize={tileSize}
                withSavedZoomRange={withSavedZoomRange}
                disablePan={disablePan}
            >
                <MapZoomControl
                    compact={compact}
                    withSavedZoomRange={withSavedZoomRange}
                />
                {children}
                <GeoJsonAssetMapSource
                    geoJsonAssetId={aoiGeoJsonAssetId}
                    defaultBounds={defaultBounds}
                    zoomLevel={zoomView === 'zoomLevel' ? zoomLevel : undefined}
                    withPadding={zoomView === 'aoiBounds'}
                />
            </BaseMap>
            {isDefined(zoomLevel) && isNotDefined(zoomViewFromProps) && (
                <InlineLayout withCenteredContent>
                    <MapZoomViewSelectInput
                        value={ownZoomView}
                        onChange={setOwnZoomView}
                    />
                </InlineLayout>
            )}
        </ListLayout>
    );
}

export default AoiMapPreview;
