import {
    useContext,
    useEffect,
    useState,
} from 'react';
import { PiWarningFill } from 'react-icons/pi';
import {
    isDefined,
    isNotDefined,
} from '@togglecorp/fujs';
import { MapChildContext } from '@togglecorp/re-map';

import Description from '#components/Description';
import Heading from '#components/Heading';
import InlineLayout from '#components/InlineLayout';
import ListLayout from '#components/ListLayout';

import styles from './styles.module.css';

// Returns true if the browser gets a response for the tile, false if the request fails
async function canLoadTile(tileUrl: string, options: RequestInit) {
    try {
        await fetch(tileUrl, options);
        return true;
    } catch {
        return false;
    }
}

// NOTE: When maplibre can't load a tile it reports status 0. The browser
// gives the same status 0 for two different problems:
// - the tile server can't be reached (wrong URL, server down)
// - the tile server is reachable but doesn't allow this website (CORS)
// To tell them apart we fetch the failed tile again:
// 1. With `no-cors`, the browser skips the CORS check, so this only fails
//    when the server can't be reached. Then it is not a CORS problem.
// 2. If the server is reachable, a normal fetch tells us if CORS is allowed.
//    This also avoids a wrong warning when maplibre's request failed only
//    for a moment on a server that does allow CORS.
async function isTileBlockedByCors(tileUrl: string) {
    const isServerReachable = await canLoadTile(
        tileUrl,
        { mode: 'no-cors', cache: 'no-store' },
    );
    if (!isServerReachable) {
        return false;
    }

    const isCorsAllowed = await canLoadTile(tileUrl, { cache: 'no-store' });
    return !isCorsAllowed;
}

interface Props {
    // Id of the map source whose tile errors should be checked
    sourceId: string;
    // NOTE: Only used to run the check again when the url changes
    tileUrl?: string;
}

// Shows a warning on the map when the tiles of a source are blocked by CORS
function TileCorsErrorWatcher(props: Props) {
    const {
        sourceId,
        tileUrl,
    } = props;

    const { map } = useContext(MapChildContext);
    const [isBlockedByCors, setIsBlockedByCors] = useState(false);

    useEffect(() => {
        if (isNotDefined(map)) {
            return undefined;
        }

        // NOTE: When the server is blocked every tile fails, so zooming or
        // panning fires many errors at once. To avoid sending many requests:
        // - `isCheckInProgress` makes sure we check only one tile at a time
        // - `isCheckFinished` stops all checks after the first answer
        // So at most two extra requests are sent per map.
        let isCheckInProgress = false;
        let isCheckFinished = false;

        const handleMapError = async (
            event: maplibregl.ErrorEvent & { sourceId?: string },
        ) => {
            const {
                status,
                url: failedTileUrl,
            } = (event.error ?? {}) as { status?: number, url?: string };

            const shouldCheck = !isCheckFinished
                && !isCheckInProgress
                && event.sourceId === sourceId
                && status === 0
                && isDefined(failedTileUrl);

            if (!shouldCheck) {
                return;
            }

            isCheckInProgress = true;
            const isBlocked = await isTileBlockedByCors(failedTileUrl);
            isCheckInProgress = false;

            // NOTE: The map may have been removed while we were checking
            if (isCheckFinished) {
                return;
            }
            isCheckFinished = true;
            setIsBlockedByCors(isBlocked);
        };

        map.on('error', handleMapError);

        return () => {
            isCheckFinished = true;
            map.off('error', handleMapError);
            setIsBlockedByCors(false);
        };
    }, [map, sourceId, tileUrl]);

    if (!isBlockedByCors) {
        return null;
    }

    return (
        <InlineLayout
            className={styles.tileCorsWarning}
            start={<PiWarningFill className={styles.icon} />}
            spacing="sm"
        >
            <ListLayout
                layout="block"
                spacing="2xs"
            >
                <Heading level={6}>
                    Imagery can’t be shown in the preview
                </Heading>
                <Description compact>
                    The imagery server doesn’t allow this website to load its images.
                    It may still work in the MapSwipe app.
                </Description>
            </ListLayout>
        </InlineLayout>
    );
}

export default TileCorsErrorWatcher;
