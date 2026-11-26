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

const options: MapZoomViewOption[] = [
    {
        key: 'zoomLevel',
        label: 'Zoom level',
    },
    {
        key: 'aoiBounds',
        label: 'AOI bounds',
    },
];

interface Props {
    value: MapZoomViewType | undefined;
    onChange: (value: MapZoomViewType) => void;
}

function MapZoomViewSelectInput(props: Props) {
    const {
        value,
        onChange,
    } = props;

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
