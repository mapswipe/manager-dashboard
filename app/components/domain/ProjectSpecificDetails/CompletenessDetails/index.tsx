import { isNotDefined } from '@togglecorp/fujs';
import { removeNull } from '@togglecorp/toggle-form';

import AoiMapPreview from '#components/domain/AoiMapPreview';
import OverlayTileServerConfigOutput from '#components/domain/OverlayTileServerConfigOutput';
import RasterTileMapSource from '#components/domain/RasterTileMapSource';
import RasterTileServerOutput from '#components/domain/RasterTileServerOutput';
import VectorTileMapSource from '#components/domain/VectorTileMapSource';
import ListLayout from '#components/ListLayout';
import ZoomLevelOutput from '#components/ZoomLevelOutput';
import { ProjectSpecificDetailsQuery } from '#generated/types/graphql';

interface Props {
    data: ProjectSpecificDetailsQuery['project']['projectTypeSpecifics'];
    defaultBounds: GeoJSON.Polygon | undefined | null;
}

function CompletenessDetails(props: Props) {
    const {
        data,
        defaultBounds,
    } = props;

    // eslint-disable-next-line no-underscore-dangle
    if (isNotDefined(data) || data.__typename !== 'CompletenessProjectPropertyType') {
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
                    aoiGeoJsonAssetId={data.aoiGeometry}
                    defaultBounds={defaultBounds}
                    zoomLevel={tileZ}
                >
                    <VectorTileMapSource
                        tileConfig={removeNull(data.overlayTileServerProperty.vector)}
                    />
                    <RasterTileMapSource
                        tileConfig={removeNull(data.overlayTileServerProperty.raster)}
                    />
                </AoiMapPreview>
                <ListLayout layout="block">
                    <RasterTileServerOutput
                        heading="Base tile server"
                        value={data.tileServerProperty}
                        withPadding
                        withHeaderBorder
                    />
                    <OverlayTileServerConfigOutput
                        value={data.overlayTileServerProperty}
                        withPadding
                        withHeaderBorder
                    />
                </ListLayout>
            </ListLayout>
        </>
    );
}

export default CompletenessDetails;
