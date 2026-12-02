import { isNotDefined } from '@togglecorp/fujs';
import { removeNull } from '@togglecorp/toggle-form';

import Container from '#components/Container';
import AoiMapPreview from '#components/domain/AoiMapPreview';
import CustomOptionPreview from '#components/domain/CustomOptionsPreview';
import RasterTileServerOutput from '#components/domain/RasterTileServerOutput';
import ListLayout from '#components/ListLayout';
import TextOutput from '#components/TextOutput';
import ZoomLevelOutput from '#components/ZoomLevelOutput';
import { ProjectSpecificDetailsQuery } from '#generated/types/graphql';

interface Props {
    data: ProjectSpecificDetailsQuery['project']['projectTypeSpecifics'];
    defaultBounds: GeoJSON.Polygon | undefined | null;
}

function LocateObjectDetails(props: Props) {
    const {
        data,
        defaultBounds,
    } = props;

    // eslint-disable-next-line no-underscore-dangle
    if (isNotDefined(data) || data.__typename !== 'LocateProjectPropertyType') {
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
            <TextOutput
                label="Sub grid size"
                value={data.subGridSize}
            />
            <Container
                heading="Answer options"
                headingLevel={5}
            >
                <CustomOptionPreview
                    variant="tile"
                    value={removeNull(data.customOptions)}
                />
            </Container>
        </>
    );
}

export default LocateObjectDetails;
