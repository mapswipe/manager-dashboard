import { isNotDefined } from '@togglecorp/fujs';
import { removeNull } from '@togglecorp/toggle-form';

import AoiMapPreview from '#components/domain/AoiMapPreview';
import MapZoomViewSelectInput from '#components/domain/MapZoomViewSelectInput';
import useMapZoomView from '#components/domain/MapZoomViewSelectInput/useMapZoomView';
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
    const zoomViewState = useMapZoomView();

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
                    zoomViewState={zoomViewState}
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
                    zoomViewState={zoomViewState}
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
                        value={zoomViewState.selectedZoomView}
                        onChange={zoomViewState.setZoomView}
                    />
                </InlineLayout>
                <div />
            </ListLayout>
        </>
    );
}

export default CompareDetails;
