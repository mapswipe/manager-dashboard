import { useState } from 'react';
import { isNotDefined } from '@togglecorp/fujs';
import { removeNull } from '@togglecorp/toggle-form';

import AoiMapPreview from '#components/domain/AoiMapPreview';
import MapZoomViewSelectInput, { MapZoomViewType } from '#components/domain/MapZoomViewSelectInput';
import RasterTileServerOutput from '#components/domain/RasterTileServerOutput';
import InlineLayout from '#components/InlineLayout';
import ListLayout from '#components/ListLayout';
import ZoomLevelOutput from '#components/ZoomLevelOutput';
import { CompareProjectPropertyType } from '#generated/types/graphql';

interface Props {
    data: CompareProjectPropertyType | undefined;
    defaultBounds: GeoJSON.Polygon | undefined | null;
}

function CompareDetails(props: Props) {
    const {
        data,
        defaultBounds,
    } = props;
    const [zoomView, setZoomView] = useState<MapZoomViewType>('aoiBounds');

    if (isNotDefined(data)) {
        return null;
    }

    const tileZ = data.zoomLevel;

    return (
        <>
            <ZoomLevelOutput
                value={data.zoomLevel}
            />
            <ListLayout layout="grid">
                <AoiMapPreview
                    baseTileServer={removeNull(data.tileServerProperty)}
                    compact
                    aoiGeoJsonAssetId={data.aoiGeometry}
                    defaultBounds={defaultBounds}
                    zoomLevel={tileZ}
                    zoomView={zoomView}
                />
                <RasterTileServerOutput
                    value={data.tileServerProperty}
                    withPadding
                    withHeaderBorder
                />
            </ListLayout>
            <ListLayout layout="grid">
                <AoiMapPreview
                    baseTileServer={removeNull(data.tileServerBProperty)}
                    compact
                    aoiGeoJsonAssetId={data.aoiGeometry}
                    defaultBounds={defaultBounds}
                    zoomLevel={tileZ}
                    zoomView={zoomView}
                />
                <RasterTileServerOutput
                    value={data.tileServerBProperty}
                    heading="Tile Server B"
                    withPadding
                    withHeaderBorder
                />
            </ListLayout>
            <ListLayout layout="grid">
                <InlineLayout withCenteredContent>
                    <MapZoomViewSelectInput
                        value={zoomView}
                        onChange={setZoomView}
                    />
                </InlineLayout>
                <div />
            </ListLayout>
        </>
    );
}

export default CompareDetails;
