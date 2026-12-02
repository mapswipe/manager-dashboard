import { isNotDefined } from '@togglecorp/fujs';
import { removeNull } from '@togglecorp/toggle-form';

import AoiMapPreview from '#components/domain/AoiMapPreview';
import RasterTileServerOutput from '#components/domain/RasterTileServerOutput';
import ListLayout from '#components/ListLayout';
import ZoomLevelOutput from '#components/ZoomLevelOutput';
import { ProjectSpecificDetailsQuery } from '#generated/types/graphql';

interface Props {
    data: ProjectSpecificDetailsQuery['project']['projectTypeSpecifics'];
    defaultBounds: GeoJSON.Polygon | undefined | null;
}

function FindDetails(props: Props) {
    const {
        data,
        defaultBounds,
    } = props;

    // eslint-disable-next-line no-underscore-dangle
    if (isNotDefined(data) || data.__typename !== 'FindProjectPropertyType') {
        return null;
    }

    const tileZ = data.zoomLevel;

    return (
        <>
            <ZoomLevelOutput value={data.zoomLevel} />
            <ListLayout layout="grid">
                <AoiMapPreview
                    baseTileServer={removeNull(data?.tileServerProperty)}
                    aoiGeoJsonAssetId={data?.aoiGeometry}
                    defaultBounds={defaultBounds}
                    zoomLevel={tileZ}
                />
                <RasterTileServerOutput
                    value={data.tileServerProperty}
                    withHeaderBorder
                    withPadding
                />
            </ListLayout>
        </>
    );
}

export default FindDetails;
