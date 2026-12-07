import { _cs } from '@togglecorp/fujs';
import { MapContainer } from '@togglecorp/re-map';

import styles from './styles.module.css';

interface Props {
    className?: string,
    compact?: boolean;
    children?: React.ReactNode;
}

function DefaultMapContainer(props: Props) {
    const {
        className,
        compact = false,
        children,
    } = props;

    const mapContainer = (
        <MapContainer
            className={_cs(
                styles.defaultMapContainer,
                compact && styles.compact,
                className,
            )}
        />
    );

    if (!children) {
        return mapContainer;
    }

    return (
        <div className={styles.mapOverlayContainer}>
            {mapContainer}
            {children}
        </div>
    );
}

export default DefaultMapContainer;
