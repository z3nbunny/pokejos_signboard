import { centralParts } from './menuSpotlightSchedule.js';

export const APP_UPDATE_START_MINUTE = 3 * 60;
export const APP_UPDATE_END_MINUTE = 4 * 60;

export function isAppUpdateWindow(
    timestamp = Date.now()
) {
    if (
        !Number.isFinite(timestamp)
        || !Number.isFinite(
            new Date(timestamp).getTime()
        )
    ) {
        return false;
    }

    const { minutes } = centralParts(timestamp);

    return (
        minutes >= APP_UPDATE_START_MINUTE
        && minutes < APP_UPDATE_END_MINUTE
    );
}