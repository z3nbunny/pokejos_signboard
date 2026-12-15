import {
    isAppUpdateWindow
} from '../utils/appUpdatePolicy.js';

import {
    reloadDisplayOnce
} from './appReload.js';

const UPDATE_CHECK_MS = 5 * 60 * 1000;
const WINDOW_CHECK_MS = 60 * 1000;

// Optional inputs allow automated browser and clock tests.
export function startOvernightAppUpdates({
    isDevelopment = import.meta.env.DEV,
    baseUrl = import.meta.env.BASE_URL,
    browserWindow = window,
    workerContainer = navigator.serviceWorker,
    now = Date.now
} = {}) {
    if (
        isDevelopment
        || !browserWindow.fully
        || !workerContainer
    ) {
        return () => {};
    }

    let stopped = false;
    let checking = false;
    let lastCheck = -Infinity;
    let requestedWorker = null;

    const canUpdate = () =>
        !stopped
        && Boolean(browserWindow.fully)
        && browserWindow.location.hash !== '#admin';

    const reloadIfUpdated = () => {
        if (
            requestedWorker
            && workerContainer.controller === requestedWorker
            && canUpdate()
            && isAppUpdateWindow(now())
        ) {
            requestedWorker = null;
            reloadDisplayOnce(browserWindow);
            return true;
        }

        return false;
    };

    const checkForUpdates = async () => {
        if (!canUpdate() || reloadIfUpdated()) {
            return;
        }

        try {
            const scope = new URL(
                baseUrl,
                browserWindow.location.href
            ).href;

            const registration =
                await workerContainer.getRegistration(scope);

            if (
                !canUpdate()
                || !registration
                || registration.scope !== scope
            ) {
                return;
            }

            if (
                registration.waiting
                && isAppUpdateWindow(now())
            ) {
                requestedWorker = registration.waiting;

                requestedWorker.postMessage({
                    type: 'SKIP_WAITING'
                });

                return;
            }

            const checkedAt = now();

            if (
                checking
                || checkedAt - lastCheck < UPDATE_CHECK_MS
            ) {
                return;
            }

            checking = true;
            lastCheck = checkedAt;

            try {
                await registration.update();
            } finally {
                checking = false;
            }
        } catch (error) {
            if (!stopped) {
                console.warn(
                    'TV app update check failed:',
                    error
                );
            }
        }
    };

    workerContainer.addEventListener(
        'controllerchange',
        reloadIfUpdated
    );

    browserWindow.addEventListener(
        'online',
        checkForUpdates
    );

    const timer = browserWindow.setInterval(
        checkForUpdates,
        WINDOW_CHECK_MS
    );

    void checkForUpdates();

    return () => {
        stopped = true;

        browserWindow.clearInterval(timer);

        browserWindow.removeEventListener(
            'online',
            checkForUpdates
        );

        workerContainer.removeEventListener(
            'controllerchange',
            reloadIfUpdated
        );
    };
}