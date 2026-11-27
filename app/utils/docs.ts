import { ProjectTypeEnum } from '#generated/types/graphql';

const DOCS_URL = 'https://docs.mapswipe.org';
const SAMPLE_DATA_URL = `${DOCS_URL}/assets/project_sample_data`;

export const TUTORIAL_DOCS_URL = `${DOCS_URL}/docs/for_project_managers/tutorials/`;
// NOTE: Lists the scripts that generate a COCO file from Google Drive or Dropbox
export const EXAMPLE_SCRIPTS_DOCS_URL = `${DOCS_URL}/examples/`;
export const COCO_SAMPLE_URL = `${SAMPLE_DATA_URL}/assess_images/coco_sample.json`;

interface SampleFile {
    label: string;
    url: string;
}

export const tutorialScenarioSampleFiles: Partial<Record<ProjectTypeEnum, SampleFile[]>> = {
    [ProjectTypeEnum.Find]: [
        { label: 'sample file', url: `${SAMPLE_DATA_URL}/find_features/tutorial.geojson` },
    ],
    [ProjectTypeEnum.Validate]: [
        { label: 'sample file', url: `${SAMPLE_DATA_URL}/validate_footprints/tutorial.geojson` },
    ],
    [ProjectTypeEnum.Compare]: [
        { label: 'sample file', url: `${SAMPLE_DATA_URL}/compare_dates/tutorial.geojson` },
    ],
    [ProjectTypeEnum.Completeness]: [
        { label: 'vector overlay sample', url: `${SAMPLE_DATA_URL}/check_completeness/vector/tutorial.geojson` },
        { label: 'raster overlay sample', url: `${SAMPLE_DATA_URL}/check_completeness/raster/tutorial.geojson` },
    ],
    [ProjectTypeEnum.Street]: [
        { label: 'sample file', url: `${SAMPLE_DATA_URL}/view_streets/tutorial.geojson` },
    ],
    [ProjectTypeEnum.ValidateImage]: [
        { label: 'sample COCO file', url: COCO_SAMPLE_URL },
    ],
};
