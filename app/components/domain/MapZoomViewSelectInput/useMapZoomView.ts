import {
    useCallback,
    useState,
} from 'react';

import type { MapZoomViewType } from './index';

export interface MapZoomViewState {
    // The view last applied to the map
    zoomView: MapZoomViewType;
    // The view shown as selected, cleared once the map is zoomed by hand
    selectedZoomView: MapZoomViewType | undefined;
    // Changes on every view selection, so selecting the same view applies it again
    fitKey: number;
    setZoomView: (zoomView: MapZoomViewType) => void;
    clearZoomViewSelection: () => void;
}

function useMapZoomView(): MapZoomViewState {
    const [state, setState] = useState({
        zoomView: 'aoiBounds' as MapZoomViewType,
        selected: true,
        fitKey: 0,
    });

    const setZoomView = useCallback((zoomView: MapZoomViewType) => {
        setState((prevState) => ({
            zoomView,
            selected: true,
            fitKey: prevState.fitKey + 1,
        }));
    }, []);

    const clearZoomViewSelection = useCallback(() => {
        setState((prevState) => (
            prevState.selected ? { ...prevState, selected: false } : prevState
        ));
    }, []);

    return {
        zoomView: state.zoomView,
        selectedZoomView: state.selected ? state.zoomView : undefined,
        fitKey: state.fitKey,
        setZoomView,
        clearZoomViewSelection,
    };
}

export default useMapZoomView;
