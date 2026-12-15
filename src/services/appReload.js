const reloadingWindows = new WeakSet();

export function reloadDisplayOnce(browserWindow = window) {
    if (reloadingWindows.has(browserWindow)) {
        return false;
    }

    reloadingWindows.add(browserWindow);
    browserWindow.location.reload();
    return true;
}

async function waitFor(
    check,
    canContinue,
    browserWindow,
    timeoutMs
) {
    const deadline = performance.now() + timeoutMs;

    while (canContinue()) {
        if (check()) {
            return true;
        }

        if (performance.now() >= deadline) {
            return false;
        }

        await new Promise((resolve) => {
            browserWindow.setTimeout(resolve, 100);
        });
    }

    return false;
}

// Call only for an intentional Reload on a paired display.
export async function reloadWithAppUpdate({
    isDevelopment = import.meta.env.DEV,
    baseUrl = import.meta.env.BASE_URL,
    browserWindow = window,
    workerContainer = navigator.serviceWorker,
    canReload = () => true,
    timeoutMs = 15000
} = {}) {
    const mayReload = () =>
        canReload()
        && browserWindow.location.hash !== '#admin';

    const reloadCurrent = () =>
        mayReload() && reloadDisplayOnce(browserWindow);

    if (!mayReload()) {
        return false;
    }

    if (isDevelopment || !workerContainer) {
        return reloadCurrent();
    }

    try {
        const scope = new URL(
            baseUrl,
            browserWindow.location.href
        ).href;

        const registration =
            await workerContainer.getRegistration(scope);

        if (!registration || registration.scope !== scope) {
            return reloadCurrent();
        }

        let checkFinished = false;

        void Promise.resolve()
            .then(() => registration.update())
            .catch((error) => {
                console.warn(
                    'TV update download check failed:',
                    error
                );
            })
            .finally(() => {
                checkFinished = true;
            });

        await waitFor(
            () => checkFinished && !registration.installing,
            mayReload,
            browserWindow,
            timeoutMs
        );

        if (!mayReload()) {
            return false;
        }

        const waitingWorker = registration.waiting;

        if (!waitingWorker) {
            return reloadCurrent();
        }

        waitingWorker.postMessage({
            type: 'SKIP_WAITING'
        });

        const activated = await waitFor(
            () => workerContainer.controller === waitingWorker,
            mayReload,
            browserWindow,
            timeoutMs
        );

        if (!activated) {
            console.warn(
                'TV app update activation did not finish.'
            );
            return false;
        }

        return reloadCurrent();
    } catch (error) {
        console.warn(
            'Unable to prepare TV app update:',
            error
        );

        return reloadCurrent();
    }
}