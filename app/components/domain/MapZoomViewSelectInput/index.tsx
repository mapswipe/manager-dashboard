import { useMemo } from 'react';

import SegmentInput from '#components/SegmentInput';
import {
    keySelector,
    labelSelector,
} from '#utils/common';

export type MapZoomViewType = 'zoomLevel' | 'aoiBounds';

type MapZoomViewOption = {
    key: MapZoomViewType ;
    label: string;
};

interface Props {
    value: MapZoomViewType | undefined;
    onChange: (value: MapZoomViewType) => void;
    zoomLevelLabel?: string;
}

function MapZoomViewSelectInput(props: Props) {
    const {
        value,
        onChange,
        zoomLevelLabel = 'Zoom level',
    } = props;

    const options = useMemo((): MapZoomViewOption[] => [
        {
            key: 'zoomLevel',
            label: zoomLevelLabel,
        },
        {
            key: 'aoiBounds',
            label: 'AOI bounds',
        },
    ], [zoomLevelLabel]);

    return (
        <SegmentInput
            name={undefined}
            value={value}
            onChange={onChange}
            options={options}
            keySelector={keySelector}
            labelSelector={labelSelector}
        />
    );
}

export default MapZoomViewSelectInput;
