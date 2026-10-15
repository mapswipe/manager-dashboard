import {
    useCallback,
    useContext,
    useMemo,
    useState,
} from 'react';
import {
    isDefined,
    listToMap,
} from '@togglecorp/fujs';
import {
    EntriesAsList,
    getErrorObject,
    LeafError,
    ObjectError,
    useFormObject,
} from '@togglecorp/toggle-form';

import Container, { type ContainerProps } from '#components/Container';
import DefaultMapContainer from '#components/DefaultMapContainer';
import InlineLayout from '#components/InlineLayout';
import ListLayout from '#components/ListLayout';
import NumberInput from '#components/NumberInput';
import RadioInput from '#components/RadioInput';
import TextInput from '#components/TextInput';
import TileServerContext from '#contexts/TileServerContext';
import { RasterTileServerNameEnum } from '#generated/types/graphql';
import {
    getRasterMaxViewZoom,
    RASTER_TILE_SIZE,
} from '#utils/geo';

import BaseMap from '../BaseMap';
import GeoJsonAssetMapSource from '../GeoJsonAssetMapSource';
import MapZoomControl from '../MapZoomControl';
import MapZoomViewSelectInput, { MapZoomViewType } from '../MapZoomViewSelectInput';
import TileCorsErrorWatcher from '../TileCorsErrorWatcher';
import {
    defaultCustomRasterTileServerValue,
    PartialCommonRasterTileServerConfigFields,
    PartialCustomRasterTileServerConfigFields,
    type PartialRasterTileServerInputFields,
    rasterTileServerNameToTileInputKey,
    TileInputKeys,
} from './schema';

interface Option {
    type: RasterTileServerNameEnum;
    label: string;
}

function imageryKeySelector(item: Option) {
    return item.type;
}
function imageryLabelSelector(item: Option) {
    return item.label;
}

interface Props {
    label?: React.ReactNode;
    value: PartialRasterTileServerInputFields | undefined,
    error: LeafError | ObjectError<PartialRasterTileServerInputFields>,
    setFieldValue: (...entries: EntriesAsList<PartialRasterTileServerInputFields>) => void;
    disabled?: boolean;
    aoiGeoJsonAssetId?: string;
    withContainerBackground?: ContainerProps['withBackground'];
    withContainerPadding?: ContainerProps['withPadding'];
    containerSpacing?: ContainerProps['spacing'];
    containerHeadingLevel?: ContainerProps['headingLevel'];
    withoutPreview?: boolean;
    zoomLevel?: number;
    headerActions?: ContainerProps['headerActions'];
    showZoomRange?: boolean;
    customUrlWarning?: string;
}

// NOTE: maplibre's raster source max zoom when none is given
const MAPLIBRE_DEFAULT_MAX_ZOOM = 22;

function RasterTileServerInput(props: Props) {
    const {
        label = 'Tile Server',
        value,
        error: formError,
        setFieldValue,
        disabled,
        aoiGeoJsonAssetId,
        withContainerPadding,
        withContainerBackground,
        containerSpacing,
        containerHeadingLevel = 4,
        withoutPreview = false,
        zoomLevel,
        headerActions,
        showZoomRange = false,
        customUrlWarning,
    } = props;

    const error = getErrorObject(formError);

    const { raster: rasterTileServerNameOptions } = useContext(TileServerContext);
    const [zoomView, setZoomView] = useState<MapZoomViewType>(
        showZoomRange ? 'zoomLevel' : 'aoiBounds',
    );
    const [tileServerWarning, setTileServerWarning] = useState<string | undefined>();
    const urlWarning = customUrlWarning ?? tileServerWarning;

    const workingRasterTileServerNameOptions = useMemo(
        () => [
            ...rasterTileServerNameOptions.filter((option) => !option.disabled) ?? [],
            { type: RasterTileServerNameEnum.Custom, label: 'Custom' },
        ],
        [rasterTileServerNameOptions],
    );

    const fieldName = (isDefined(value)
        && isDefined(value.name)
    ) ? rasterTileServerNameToTileInputKey[value.name] : 'custom';

    const zoomRange = isDefined(value?.name) ? value[fieldName] : undefined;

    // NOTE: With a zoom range, the preview opens at the max zoom of the imagery,
    // and the zoom buttons let users zoom out from it
    const previewZoomLevel = showZoomRange
        ? getRasterMaxViewZoom(
            RASTER_TILE_SIZE,
            zoomRange?.maxZoom ?? MAPLIBRE_DEFAULT_MAX_ZOOM,
        )
        : zoomLevel;

    const setCommonRasterTileServerFieldValue = useFormObject<
        Exclude<TileInputKeys, 'custom'>,
        PartialCommonRasterTileServerConfigFields
    >(
        fieldName === 'custom' ? 'bing' : fieldName,
        setFieldValue,
        {},
    );

    const setCustomRasterTileServerFieldValue = useFormObject<
        'custom',
        PartialCustomRasterTileServerConfigFields
    >(
        'custom',
        setFieldValue,
        {},
    );

    const setZoomRangeFieldValue = fieldName === 'custom'
        ? setCustomRasterTileServerFieldValue
        : setCommonRasterTileServerFieldValue;

    const { raster: rasterTileServers } = useContext(TileServerContext);

    const tileServerMapping = useMemo(() => (
        listToMap(rasterTileServers, ({ type }) => type)
    ), [rasterTileServers]);

    const handleImageryServerChange = useCallback((newValue: RasterTileServerNameEnum) => {
        setFieldValue(newValue, 'name');

        if (newValue === RasterTileServerNameEnum.Custom) {
            setFieldValue(
                (oldValue: PartialCustomRasterTileServerConfigFields | undefined) => (
                    oldValue ?? defaultCustomRasterTileServerValue
                ),
                'custom',
            );
        } else {
            const tileServer = tileServerMapping[newValue];
            setFieldValue(
                {
                    credits: tileServer?.credits,
                    minZoom: tileServer?.minZoom ?? undefined,
                    maxZoom: tileServer?.maxZoom ?? undefined,
                },
                rasterTileServerNameToTileInputKey[newValue],
            );
        }
    }, [setFieldValue, tileServerMapping]);

    return (
        <Container
            heading={label}
            headingLevel={containerHeadingLevel}
            withBackground={withContainerBackground}
            withPadding={withContainerPadding}
            spacing={containerSpacing}
            headerActions={headerActions}
        >
            <ListLayout
                layout={withoutPreview ? 'block' : 'grid'}
            >
                <ListLayout layout="block">
                    <RadioInput
                        label="Imagery server"
                        name="name"
                        options={workingRasterTileServerNameOptions}
                        value={value?.name}
                        onChange={handleImageryServerChange}
                        keySelector={imageryKeySelector}
                        labelSelector={imageryLabelSelector}
                        error={error?.name}
                        disabled={disabled}
                        radioListLayout="block"
                        hint="Select the tile server providing satellite imagery tiles for your project. Make sure you have permission if using custom imagery."
                    />
                    {isDefined(value)
                        && isDefined(value.name)
                        && value.name !== RasterTileServerNameEnum.Custom
                        && (
                            <TextInput
                                name="credits"
                                label="Imagery credits"
                                value={value[fieldName]?.credits}
                                error={getErrorObject(error?.[fieldName])?.credits}
                                onChange={setCommonRasterTileServerFieldValue}
                                disabled={disabled}
                            />
                        )}
                    {isDefined(value)
                        && isDefined(value.name)
                        && value.name === RasterTileServerNameEnum.Custom
                        && (
                            <>
                                <TextInput
                                    name="url"
                                    label="Custom Imagery Server URL"
                                    hint="Make sure you have permission. Add a custom tile server URL that uses {x}, {y} (or {-y}) & {z} or {quad_key} as placeholders and that already includes the api key."
                                    value={value.custom?.url}
                                    error={getErrorObject(error?.custom)?.url}
                                    warning={urlWarning}
                                    onChange={setCustomRasterTileServerFieldValue}
                                    disabled={disabled}
                                />
                                <TextInput
                                    name="credits"
                                    label="Imagery Credits"
                                    hint="Insert appropriate imagery credits if you are using a custom tile server."
                                    value={value.custom?.credits}
                                    error={getErrorObject(error?.custom)?.credits}
                                    onChange={setCustomRasterTileServerFieldValue}
                                    disabled={disabled}
                                />
                            </>
                        )}
                    {showZoomRange
                        && isDefined(value)
                        && isDefined(value.name)
                        && (
                            <ListLayout layout="grid">
                                <NumberInput
                                    name="minZoom"
                                    label="Min zoom"
                                    value={value[fieldName]?.minZoom}
                                    onChange={setZoomRangeFieldValue}
                                    disabled={disabled}
                                    error={getErrorObject(error?.[fieldName])?.minZoom}
                                    hint="Minimum zoom level supported by the imagery server. Leave empty to use the map library default."
                                />
                                <NumberInput
                                    name="maxZoom"
                                    label="Max zoom"
                                    value={value[fieldName]?.maxZoom}
                                    onChange={setZoomRangeFieldValue}
                                    disabled={disabled}
                                    error={getErrorObject(error?.[fieldName])?.maxZoom}
                                    hint="Maximum zoom level supported by the imagery server. Leave empty to use the map library default."
                                />
                            </ListLayout>
                        )}
                </ListLayout>
                {!withoutPreview && isDefined(aoiGeoJsonAssetId) && (
                    <ListLayout layout="block">
                        <BaseMap
                            baseTileServer={value}
                            // NOTE: See RASTER_TILE_SIZE for why Validate differs
                            tileSize={showZoomRange ? RASTER_TILE_SIZE : undefined}
                            withSavedZoomRange={showZoomRange}
                        >
                            {showZoomRange ? (
                                <MapZoomControl>
                                    <DefaultMapContainer compact />
                                </MapZoomControl>
                            ) : <DefaultMapContainer compact />}
                            <GeoJsonAssetMapSource
                                geoJsonAssetId={aoiGeoJsonAssetId}
                                zoomLevel={zoomView === 'zoomLevel' ? previewZoomLevel : undefined}
                                withPadding={zoomView === 'aoiBounds'}
                            />
                            {value?.name === RasterTileServerNameEnum.Custom && (
                                <TileCorsErrorWatcher
                                    sourceId="base-tile-source"
                                    tileUrl={value.custom?.url}
                                    onChange={setTileServerWarning}
                                />
                            )}
                        </BaseMap>
                        {isDefined(previewZoomLevel) && (
                            <InlineLayout withCenteredContent>
                                <MapZoomViewSelectInput
                                    value={zoomView}
                                    onChange={setZoomView}
                                />
                            </InlineLayout>
                        )}
                    </ListLayout>
                )}
            </ListLayout>
        </Container>
    );
}

export default RasterTileServerInput;
