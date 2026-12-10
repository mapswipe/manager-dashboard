import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    BoundingBox,
    getFitBbox,
    getRasterMaxViewZoom,
    getRasterSourceMinZoom,
    getRasterTileZoom,
    getTileZoomLabel,
} from './geo';

describe('getFitBbox', () => {
    it('grows a point to 20 m around it', () => {
        const [minLon, minLat, maxLon, maxLat] = getFitBbox([85.3, 27.7, 85.3, 27.7]);

        const heightInMeters = (maxLat - minLat) * 111_320;
        const widthInMeters = (maxLon - minLon) * 111_320 * Math.cos((27.7 * Math.PI) / 180);

        expect(heightInMeters).toBeCloseTo(20);
        expect(widthInMeters).toBeCloseTo(20);
        expect((minLon + maxLon) / 2).toBeCloseTo(85.3);
        expect((minLat + maxLat) / 2).toBeCloseTo(27.7);
    });

    it('keeps a bbox larger than 20 m', () => {
        const bbox: BoundingBox = [85.3, 27.7, 85.31, 27.71];

        expect(getFitBbox(bbox)).toEqual(bbox);
    });

    it('grows only the dimension below 20 m', () => {
        const [minLon, minLat, maxLon, maxLat] = getFitBbox([85.3, 27.7, 85.31, 27.7]);

        expect(minLon).toBe(85.3);
        expect(maxLon).toBe(85.31);
        expect((maxLat - minLat) * 111_320).toBeCloseTo(20);
    });
});

describe('getRasterTileZoom', () => {
    it('fetches 256 px tiles one zoom above the map zoom', () => {
        expect(getRasterTileZoom(16, 256, 22)).toBe(17);
    });

    it('fetches 512 px tiles at the map zoom', () => {
        expect(getRasterTileZoom(16, 512, 22)).toBe(16);
    });

    it('rounds a fractional map zoom', () => {
        expect(getRasterTileZoom(16.4, 256, 22)).toBe(17);
        expect(getRasterTileZoom(16.6, 256, 22)).toBe(18);
    });

    it('caps at the max zoom', () => {
        expect(getRasterTileZoom(21, 256, 19)).toBe(19);
    });

    it('does not go below zoom 0', () => {
        expect(getRasterTileZoom(0, 1024, 22)).toBe(0);
    });
});

describe('getRasterSourceMinZoom', () => {
    it('keeps a min zoom within the max zoom', () => {
        expect(getRasterSourceMinZoom(14, 19)).toBe(14);
    });

    it('caps at the saved max zoom', () => {
        expect(getRasterSourceMinZoom(20, 19)).toBe(19);
    });

    it('caps at 22 without a saved max zoom', () => {
        expect(getRasterSourceMinZoom(23, undefined)).toBe(22);
    });
});

describe('getRasterMaxViewZoom', () => {
    it('is one zoom below the max zoom for 256 px tiles', () => {
        expect(getRasterMaxViewZoom(256, 19)).toBe(18);
    });

    it('is the max zoom for 512 px tiles', () => {
        expect(getRasterMaxViewZoom(512, 19)).toBe(19);
    });

    it('uses zoom 22 without a max zoom', () => {
        expect(getRasterMaxViewZoom(256, undefined)).toBe(21);
    });
});

describe('getTileZoomLabel', () => {
    const tileZoomRange = { min: 14, max: 19 };

    it('marks a zoom below the specified lowest zoom', () => {
        expect(getTileZoomLabel(13, tileZoomRange).label)
            .toBe('z=13 (below your specified lowest zoom)');
    });

    it('marks the specified lowest zoom', () => {
        expect(getTileZoomLabel(14, tileZoomRange).label)
            .toBe('z=14 (at your specified lowest zoom)');
    });

    it('marks the specified highest zoom', () => {
        expect(getTileZoomLabel(19, tileZoomRange).label)
            .toBe('z=19 (at your specified highest zoom)');
    });

    it('shows the tile zoom in between', () => {
        expect(getTileZoomLabel(17, tileZoomRange).label).toBe('z=17');
    });

    it('marks the highest zoom when it equals the lowest zoom', () => {
        expect(getTileZoomLabel(18, { min: 18, max: 18 }).label)
            .toBe('z=18 (at your specified highest zoom)');
    });

    it('marks only the specified limits', () => {
        expect(getTileZoomLabel(22, { min: 14 }).label).toBe('z=22');
        expect(getTileZoomLabel(0, { max: 19 }).label).toBe('z=0');
    });

    it('shows only the tile zoom without a zoom range', () => {
        expect(getTileZoomLabel(22).label).toBe('z=22');
    });
});
