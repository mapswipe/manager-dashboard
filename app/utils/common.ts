import { MarkdownViewProps } from 'react-showdown';
import {
    isDefined,
    isFalsyString,
    isNotDefined,
    isTruthyString,
} from '@togglecorp/fujs';

import {
    ProjectsListQuery,
    ProjectTypeEnum,
    ProjectTypeSpecificInput,
    SubGridSizeEnum,
} from '#generated/types/graphql';
import { removeFromStorage } from '#utils/storage';

export const DEFAULT_ALERT_DISMISS_DURATION = 4500;
export const DEFAULT_PAGE_SIZE = 5;
export const DEFAULT_PAGE = 1;

export const MAPSWIPE_WEBSITE_URL = 'https://mapswipe.org';
const MAPSWIPE_DATA_DOCUMENTATION_URL = 'https://docs.mapswipe.org/docs/about_data';

export const OPACITY_TILE_SELECTED = 0.2;

export const COLOR_TILE_OPTION_NO = '';
export const COLOR_TILE_OPTION_YES = 'green';
export const COLOR_TILE_OPTION_MAYBE = 'orange';
export const COLOR_TILE_OPTION_BAD_IMAGERY = 'red';

export const VALUE_TILE_OPTION_NO = 0;
export const VALUE_TILE_OPTION_YES = 1;
export const VALUE_TILE_OPTION_MAYBE = 2;
export const VALUE_TILE_OPTION_BAD_IMAGERY = 3;

const BANNER_STORAGE_KEY_PREFIX = 'dismissed-banner:';

export interface TileSelectOption {
    value: number,
    label: string;
    color: string;
}

export const defaultTileOptions: TileSelectOption[] = [
    {
        value: VALUE_TILE_OPTION_NO,
        label: 'No',
        color: COLOR_TILE_OPTION_NO,
    },
    {
        value: VALUE_TILE_OPTION_YES,
        label: 'Yes',
        color: COLOR_TILE_OPTION_YES,
    },
    {
        value: VALUE_TILE_OPTION_MAYBE,
        label: 'Maybe',
        color: COLOR_TILE_OPTION_MAYBE,
    },
    {
        value: VALUE_TILE_OPTION_BAD_IMAGERY,
        label: 'Bad Imagery',
        color: COLOR_TILE_OPTION_BAD_IMAGERY,
    },
];

export const defaultMarkdownPreviewOptions: MarkdownViewProps['options'] = {
    simpleLineBreaks: true,
    headerLevelStart: 3,
    simplifiedAutoLink: true,
    openLinksInNewWindow: true,
    backslashEscapesHTMLTags: true,
    literalMidWordUnderscores: true,
    strikethrough: true,
    tables: true,
    tasklists: true,
};

export function valueSelector<T>(item: { value: T }) {
    return item.value;
}

export function labelSelector<T>(item: { label: T }) {
    return item.label;
}

export function keySelector<T>(item: { key: T }) {
    return item.key;
}

export function idSelector<T>(item: { id: T }) {
    return item.id;
}

export function nameSelector<T>(item: { name: T }) {
    return item.name;
}

export function getNoMoreThanNCharacterCondition(maxCharacters: number) {
    return (value: string | undefined) => {
        if (!isDefined(value) || value.length <= maxCharacters) {
            return undefined;
        }

        return `Max ${maxCharacters} characters allowed`;
    };
}

// NOTE: We have a similar function in firebase function utils
// firebase/functions/src/utils/index.ts
export const formatProjectTopic = (projectTopic: string) => {
    // Note: this will remove start and end space
    const projectWithoutStartAndEndSpace = projectTopic.trim();

    // Note: this will change multi space to single space
    const removeMultiSpaceToSingle = projectWithoutStartAndEndSpace.replace(/\s+/g, ' ');
    const newProjectTopic = removeMultiSpaceToSingle.toLowerCase();

    return newProjectTopic;
};

export function ymdToDateString(year: number, month: number, day: number) {
    const ys = String(year).padStart(4, '0');
    const ms = String(month + 1).padStart(2, '0');
    const ds = String(day).padStart(2, '0');

    return `${ys}-${ms}-${ds}`;
}

export function dateStringToDate(value: string) {
    return new Date(`${value}T00:00`);
}

export const defaultPagePerItemOptions = [
    // { value: 2, label: '2 items/page' },
    { value: 5, label: '5 items/page' },
    { value: 10, label: '10 items/page' },
    { value: 20, label: '20 items/page' },
];

export function imageryUrlCondition(value: string | null | undefined) {
    if (!value) {
        return undefined;
    }

    if (value.includes('{quad_key}')) {
        return undefined;
    }

    if (
        value.includes('{z}')
        && value.includes('{x}')
        && (value.includes('{y}') || value.includes('{-y}'))
    ) {
        return undefined;
    }
    return 'Imagery url must contain {x}, {y} (or {-y}) & {z} placeholders or {quad_key} placeholder.';
}

// NOTE: IPv6 and non-ASCII hosts are rejected, so IDNs must be entered in punycode
const URL_RE = /^https?:\/\/(?<authority>[^/?#]*)(?<rest>[\s\S]*)$/;
const HOST_PORT_RE = new RegExp(
    '^(?:'
    + '(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)'
    + '|(?![\\d.]+(?::|$))[a-z\\d](?:[a-z\\d-]{0,61}[a-z\\d])?(?:\\.[a-z\\d](?:[a-z\\d-]{0,61}[a-z\\d])?)*'
    + ')(?::(?<port>[1-9]\\d{0,4}))?$',
    'i',
);

export function domainUrlCondition(value: string | null | undefined) {
    if (!value) {
        return undefined;
    }

    if (value !== value.trim()) {
        return 'Url must not have leading or trailing whitespace.';
    }
    // NOTE: API paths are appended to the url as entered, so only the scheme and host are accepted
    const urlMatch = URL_RE.exec(value);
    if (!urlMatch?.groups) {
        return 'Url must start with http:// or https://.';
    }
    const { authority, rest } = urlMatch.groups;
    if (rest !== '' && rest !== '/') {
        return 'Url must not have a path, query or fragment.';
    }
    if (authority.includes('@')) {
        return 'Url must not have credentials.';
    }
    const hostPortMatch = HOST_PORT_RE.exec(authority);
    if (!hostPortMatch?.groups || Number(hostPortMatch.groups.port ?? 0) > 65535) {
        return 'Url must have a valid hostname or IPv4 address and an optional port.';
    }
    return undefined;
}

export const projectTypeToKeyMap: Record<ProjectTypeEnum, keyof(ProjectTypeSpecificInput)> = {
    [ProjectTypeEnum.Find]: 'find',
    [ProjectTypeEnum.Compare]: 'compare',
    [ProjectTypeEnum.Completeness]: 'completeness',
    [ProjectTypeEnum.Validate]: 'validate',
    [ProjectTypeEnum.ValidateImage]: 'validateImage',
    [ProjectTypeEnum.Street]: 'street',
    [ProjectTypeEnum.Locate]: 'locate',
};

interface NumericValueOption {
    value: number;
    label: string;
}

export interface StringValueOption {
    value: string;
    label: string;
}

export const colorOptions: StringValueOption[] = [
    {
        label: 'Red',
        value: '#f44336',
    },
    {
        label: 'Pink',
        value: '#e91e63',
    },
    {
        label: 'Purple',
        value: '#9c27b0',
    },
    {
        label: 'Deep Purple',
        value: '#673ab7',
    },
    {
        label: 'Indigo',
        value: '#3f51b5',
    },
    {
        label: 'Blue',
        value: '#2196f3',
    },
    {
        label: 'Light Blue',
        value: '#03a9f4',
    },
    {
        label: 'Cyan',
        value: '#00bcd4',
    },
    {
        label: 'Teal',
        value: '#009688',
    },
    {
        label: 'Green',
        value: '#4caf50',
    },
    {
        label: 'Light Green',
        value: '#8bc34a',
    },
    {
        label: 'Lime',
        value: '#cddc39',
    },
    {
        label: 'Yellow',
        value: '#ffeb3b',
    },
    {
        label: 'Amber',
        value: '#ffc107',
    },
    {
        label: 'Orange',
        value: '#ff9800',
    },
    {
        label: 'Deep Orange',
        value: '#ff5722',
    },
    {
        label: 'Brown',
        value: '#795548',
    },
    {
        label: 'Grey',
        value: '#9e9e9e',
    },
    {
        label: 'Blue Grey',
        value: '#607d8b',
    },
    {
        label: 'Black',
        value: '#000000',
    },
    {
        label: 'White',
        value: '#ffffff',
    },
];

export const opacityOptions: NumericValueOption[] = [
    {
        value: 0,
        label: '0%',
    },
    {
        value: 0.1,
        label: '10%',
    },
    {
        value: 0.2,
        label: '20%',
    },
    {
        value: 0.3,
        label: '30%',
    },
    {
        value: 0.4,
        label: '40%',
    },
    {
        value: 0.5,
        label: '50%',
    },
    {
        value: 0.6,
        label: '60%',
    },
    {
        value: 0.7,
        label: '70%',
    },
    {
        value: 0.8,
        label: '80%',
    },
    {
        value: 0.9,
        label: '90%',
    },
    {
        value: 1,
        label: '100%',
    },
];

export const lineWidthOptions: NumericValueOption[] = [
    {
        value: 1,
        label: '1',
    },
    {
        value: 2,
        label: '2',
    },
    {
        value: 3,
        label: '3',
    },
    {
        value: 4,
        label: '4',
    },
    {
        value: 5,
        label: '5',
    },
];

export function readFileAsText(inputFile: File): Promise<string> {
    const temporaryFileReader = new FileReader();

    return new Promise((resolve, reject) => {
        temporaryFileReader.onerror = () => {
            temporaryFileReader.abort();
            reject(new DOMException('Problem parsing input file.'));
        };

        temporaryFileReader.onload = () => {
            if (typeof temporaryFileReader.result === 'string') {
                resolve(temporaryFileReader.result);
            } else {
                reject(new DOMException('Problem parsing input file as string.'));
            }
        };

        temporaryFileReader.readAsText(inputFile);
    });
}

function getMaximumFractionDigits(value: number) {
    if (value < 1000) {
        return 2;
    }

    const formatter = new Intl.NumberFormat('default', { notation: 'compact' });
    const formattedParts = formatter.formatToParts(value);
    const fraction = formattedParts.find(({ type }) => type === 'fraction');

    if (isNotDefined(fraction) || isFalsyString(fraction.value)) {
        return 0;
    }

    if (Number(fraction.value) > 0.1) {
        return 1;
    }

    return 0;
}

export interface FormatNumberOptions {
    currency?: boolean;
    unit?: Intl.NumberFormatOptions['unit'];
    maximumFractionDigits?: Intl.NumberFormatOptions['maximumFractionDigits'];
    compact?: boolean;
    separatorHidden?: boolean,
    language?: string,
    prefix?: string,
    suffix?: string,
}

export function formatNumber(
    value: null | undefined,
    options?: FormatNumberOptions,
): undefined
export function formatNumber(
    value: number | null | undefined,
    options?: FormatNumberOptions,
): undefined
export function formatNumber(
    value: number,
    options?: FormatNumberOptions,
): string
export function formatNumber(
    value: number | null | undefined,
    options?: FormatNumberOptions,
) {
    if (isNotDefined(value)) {
        return undefined;
    }

    const formattingOptions: Intl.NumberFormatOptions = {};

    if (isNotDefined(options)) {
        formattingOptions.maximumFractionDigits = getMaximumFractionDigits(value);
        return new Intl.NumberFormat('default', formattingOptions).format(value);
    }

    const {
        currency,
        unit,
        maximumFractionDigits,
        compact,
        separatorHidden,
        language,
        suffix,
        prefix,
    } = options;

    if (isTruthyString(unit)) {
        if (Intl.supportedValuesOf('unit').includes(unit)) {
            formattingOptions.unit = unit;
            formattingOptions.unitDisplay = 'short';
            formattingOptions.style = 'unit';
        } else {
            // eslint-disable-next-line no-console
            console.error('Unsupported unit', unit);
        }
    }
    if (currency) {
        formattingOptions.currencyDisplay = 'narrowSymbol';
        formattingOptions.style = 'currency';
    }
    if (compact) {
        formattingOptions.notation = 'compact';
        formattingOptions.compactDisplay = 'short';
    }

    formattingOptions.useGrouping = !separatorHidden;

    if (isDefined(maximumFractionDigits)) {
        formattingOptions.maximumFractionDigits = maximumFractionDigits;
    } else {
        formattingOptions.maximumFractionDigits = getMaximumFractionDigits(value);
    }

    const newValue = new Intl.NumberFormat(language, formattingOptions)
        .format(value);

    return [
        prefix,
        newValue,
        suffix,
    ].filter(isDefined).join('');
}

export type ZoomLeveOption = {
    value: number;
    label: string;
    description: string;
    // Meter per pixel
    scale: number;
    // Single tile sqkm
    area: number;
};

// TODO: verify scale and area
export const zoomLevelOptions: ZoomLeveOption[] = [
    {
        value: 14, label: 'Sub-Street View', description: 'Individual buildings', scale: 9.5, area: 5,
    },
    {
        value: 15, label: 'Block View', description: 'Detailed house blocks, parking lots', scale: 4.8, area: 1.5,
    },
    {
        value: 16, label: 'Building View', description: 'Houses, small buildings', scale: 2.4, area: 0.4,
    },
    {
        value: 17, label: 'Property View', description: 'Property boundaries, driveways, fences', scale: 1.2, area: 0.1,
    },
    {
        value: 18, label: 'Pedestrian View', description: 'Sidewalks, individual trees, cars', scale: 0.6, area: 0.025,
    },
    {
        value: 19, label: 'Front Door View', description: 'Doors, benches, small features', scale: 0.3, area: 0.0064,
    },
    {
        value: 20, label: 'Close-up View', description: 'People, signs, textures', scale: 0.15, area: 0.0016,
    },
    {
        value: 21, label: 'Detailed Ground View', description: 'Pavement cracks, survey markers', scale: 0.075, area: 0.0004,
    },
    {
        value: 22, label: 'Surveying View', description: 'Ultra-fine — blueprints, floorplans', scale: 0.037, area: 0.0001,
    },
];

export function hasSomeDefinedValue(item: unknown) {
    if (isNotDefined(item)) {
        return false;
    }

    if (typeof item === 'boolean') {
        return true;
    }

    if (typeof item === 'number') {
        return !Number.isNaN(item);
    }

    if (typeof item === 'string') {
        return isTruthyString(item.trim());
    }

    if (Array.isArray(item)) {
        if (item.length === 0) {
            return false;
        }

        return item.some(hasSomeDefinedValue);
    }

    if (typeof item === 'object') {
        if (!item) {
            return false;
        }

        return Object.values(item).some(hasSomeDefinedValue);
    }

    return false;
}

export function removeEmptyList<T>(list: T[] | undefined | null) {
    if (isDefined(list) && list.length === 0) {
        return undefined;
    }
    return list;
}

export function getInstruction(
    instruction: string | null | undefined,
    lookFor: string | null | undefined,
    projectType: ProjectTypeEnum | null | undefined,
) {
    if (isNotDefined(instruction) && isNotDefined(lookFor)) {
        return '??';
    }

    if (isDefined(instruction)) {
        return instruction;
    }

    const fallbackInstruction = (projectType === ProjectTypeEnum.Validate
        || projectType === ProjectTypeEnum.ValidateImage)
        ? `Does the shape outline ${lookFor}?`
        : `You are looking for ${lookFor}`;

    return fallbackInstruction;
}

export function stringifyId(value: undefined): undefined
export function stringifyId(value: number): string
export function stringifyId(value: number | undefined): string | undefined
export function stringifyId(value: number | undefined) {
    if (isNotDefined(value)) {
        return value;
    }
    return String(value);
}

export function resolveUrl(from: string, to: string) {
    const resolvedUrl = new URL(to, new URL(from, 'resolve://'));
    if (resolvedUrl.protocol === 'resolve:') {
        const { pathname, search, hash } = resolvedUrl;
        return pathname + search + hash;
    }
    return resolvedUrl.toString();
}

export const DEFAULT_MAX_FILE_SIZE = 1024 * 1024;

export function formatFileSize(fileSize: number) {
    const order = Math.log10(fileSize) / Math.log10(1000);

    return formatNumber(fileSize * (1000 ** order / 1024 ** order), {
        compact: true,
        suffix: 'b',
    });
}

export function formatArea(area: number) {
    return formatNumber(
        area > 1000000 ? area / 1000000 : area,
        {
            prefix: '~',
            suffix: area > 1000000 ? 'km²' : 'm²',
        },
    );
}

export const subgridSizeToValueMap: Record<SubGridSizeEnum, 1 | 2 | 3> = {
    [SubGridSizeEnum.Size_2X2]: 1,
    [SubGridSizeEnum.Size_4X4]: 2,
    [SubGridSizeEnum.Size_8X8]: 3,
};

export function getBannerStorageKey(key: string) {
    return `${BANNER_STORAGE_KEY_PREFIX}${key}`;
}

export function resetDismissedBanners() {
    Object.keys(localStorage)
        .filter((key) => key.startsWith(BANNER_STORAGE_KEY_PREFIX))
        .forEach(removeFromStorage);
}

export type ProjectListItem = ProjectsListQuery['projects']['results'][number];

type ExportKey = 'exportAggregatedResults'
    | 'exportAggregatedResultsWithGeometry'
    | 'exportAreaOfInterest'
    | 'exportGroups'
    | 'exportHistory'
    | 'exportResults'
    | 'exportTasks'
    | 'exportUsers'
    | 'exportHotTaskingManagerGeometries'
    | 'exportModerateToHighAgreementYesMaybeGeometries';

export type ProjectExports = Pick<ProjectListItem, ExportKey>;

const exportOptions: {
    key: ExportKey;
    label: string;
    documentationUrl?: string;
}[] = [
    {
        key: 'exportAggregatedResults',
        label: 'Aggregated results',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/aggregated_results/`,
    },
    {
        key:
        'exportAggregatedResultsWithGeometry',
        label: 'Aggregated results (with geometry)',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/aggregated_results_with_geometry/`,
    },
    {
        key:
        'exportAreaOfInterest',
        label: 'Area of interest',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/area_of_interest/`,
    },
    {
        key:
         'exportGroups',
        label: 'Groups',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/groups/`,
    },
    {
        key:
        'exportHistory',
        label: 'History',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/history/`,
    },
    {
        key:
        'exportResults',
        label: 'Results',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/results/`,
    },
    {
        key:
        'exportTasks',
        label: 'Tasks',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/tasks/`,
    },
    {
        key:
         'exportUsers',
        label: 'Users',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/users/`,
    },
    {
        key:
        'exportHotTaskingManagerGeometries',
        label: 'HOT Tasking Manager geometries',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/hot_tm/`,
    },
    {
        key:
        'exportModerateToHighAgreementYesMaybeGeometries',
        label: 'Moderate to high agreement (yes/maybe) geometries',
        documentationUrl: `${MAPSWIPE_DATA_DOCUMENTATION_URL}/yes_maybe/`,
    },
];

export function getAvailableExports(project: ProjectExports) {
    return exportOptions
        .map(({ key, label, documentationUrl }) => {
            const asset = project[key];
            if (isNotDefined(asset?.file)) {
                return undefined;
            }
            return {
                key,
                label,
                documentationUrl,
                url: asset.file.url,
                name: asset.file.name,
                fileSize: asset.fileSize,
                mimetype: asset.mimetype,
            };
        })
        .filter(isDefined);
}
