import { useMemo } from 'react';
import { isNotDefined } from '@togglecorp/fujs';
import {
    getLayerName,
    MapOrder,
} from '@togglecorp/re-map';
import { type } from 'arktype';

import AoiMapPreview from '#components/domain/AoiMapPreview';
import { type PartialRasterTileServerInputFields } from '#components/domain/RasterTileServerInput/schema';
import TileCorsErrorWatcher from '#components/domain/TileCorsErrorWatcher';
import VectorTileMapSource from '#components/domain/VectorTileMapSource';
import { vectorTileServerNameToTileInputKey } from '#components/domain/VectorTileServerInput/schema';
import {
    ProjectOverlayVectorTileServerConfig,
    VectorTileServerNameEnum,
} from '#generated/types/graphql';

import { PartialOverlayVectorTileConfigInputFields } from '../schema';

interface Props {
    className?: string;
    baseTileServer: PartialRasterTileServerInputFields | undefined;
    aoiGeometryAssetId?: string;
    vectorTileConfig: PartialOverlayVectorTileConfigInputFields | undefined;
    zoomLevel?: number;
    onTileServerWarningChange: (warning: string | undefined) => void;
}

function VectorTilePreview(props: Props) {
    const {
        className,
        baseTileServer,
        vectorTileConfig,
        aoiGeometryAssetId,
        zoomLevel,
        onTileServerWarningChange,
    } = props;

    const sourceLayer = useMemo(() => {
        if (isNotDefined(vectorTileConfig) || isNotDefined(vectorTileConfig.tileServer)) {
            return {};
        }

        const { name } = vectorTileConfig.tileServer;

        if (isNotDefined(name)) {
            return undefined;
        }

        const tileServer = vectorTileConfig.tileServer[
            vectorTileServerNameToTileInputKey[name]
        ];

        return tileServer?.sourceLayer;
    }, [vectorTileConfig]);

    const vectorTileConfigValue = type.object.as<ProjectOverlayVectorTileServerConfig>()(
        vectorTileConfig,
    );

    return (
        <AoiMapPreview
            className={className}
            baseTileServer={baseTileServer}
            aoiGeoJsonAssetId={aoiGeometryAssetId}
            zoomLevel={zoomLevel}
        >
            {!(vectorTileConfigValue instanceof type.errors) && (
                <VectorTileMapSource
                    tileConfig={vectorTileConfigValue}
                />
            )}
            {vectorTileConfig?.tileServer?.name === VectorTileServerNameEnum.Custom && (
                <TileCorsErrorWatcher
                    sourceId={`overlay-source-${vectorTileConfig.tileServer.name}`}
                    tileUrl={vectorTileConfig.tileServer.custom?.url}
                    onChange={onTileServerWarningChange}
                />
            )}
            <MapOrder
                ordering={[
                    getLayerName('base-tile-source', 'base-tile-layer', true),
                    getLayerName(
                        `overlay-source-${vectorTileConfig?.tileServer?.name}`,
                        `overlay-fill-layer-${sourceLayer}`,
                        true,
                    ),
                    getLayerName(
                        `overlay-source-${vectorTileConfig?.tileServer?.name}`,
                        `overlay-line-layer-${sourceLayer}`,
                        true,
                    ),
                ]}
            />
        </AoiMapPreview>
    );
}

export default VectorTilePreview;
