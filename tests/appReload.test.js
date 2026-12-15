import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';

import { reloadWithAppUpdate } from '../src/services/appReload.js';
import { startOvernightAppUpdates } from '../src/services/appUpdates.js';

function createDisplay({ autoActivate = true } = {}) {
    const calls = {
        updates: 0,
        messages: [],
        reloads: 0
    };

    const workerContainer = new EventTarget();
    const browserWindow = new EventTarget();

    let registration;

    const worker = {
        postMessage(message) {
            calls.messages.push(message);

            if (autoActivate) {
                activate();
            }
        }
    };

    function activate() {
        registration.waiting = null;
        workerContainer.controller = worker;

        workerContainer.dispatchEvent(
            new Event('controllerchange')
        );
    }

    registration = {
        scope: 'https://example.test/pokejos_signboard/',
        waiting: worker,
        async update() {
            calls.updates += 1;
        }
    };

    Object.assign(workerContainer, {
        controller: {},
        async getRegistration() {
            return registration;
        }
    });

    Object.assign(browserWindow, {
        fully: {},
        location: {
            href: registration.scope,
            hash: '',
            reload() {
                calls.reloads += 1;
            }
        },
        setTimeout,
        setInterval,
        clearInterval
    });

    const options = {
        isDevelopment: false,
        baseUrl: '/pokejos_signboard/',
        browserWindow,
        workerContainer,
        timeoutMs: 1000
    };

    return {
        calls,
        worker,
        activate,
        registration,
        browserWindow,
        workerContainer,
        options
    };
}

test('intentional Reload activates a cached update during daytime', async () => {
    const tv = createDisplay();

    assert.equal(await reloadWithAppUpdate(tv.options), true);
    assert.equal(tv.calls.updates, 1);

    assert.deepEqual(tv.calls.messages, [
        { type: 'SKIP_WAITING' }
    ]);

    assert.equal(tv.calls.reloads, 1);
});

test('Reload still refreshes when no newer build exists', async () => {
    const tv = createDisplay();
    tv.registration.waiting = null;

    assert.equal(await reloadWithAppUpdate(tv.options), true);
    assert.equal(tv.calls.reloads, 1);
    assert.deepEqual(tv.calls.messages, []);
});

test('a cached update remains usable when the network check fails', async (t) => {
    t.mock.method(console, 'warn', () => {});

    const tv = createDisplay();

    tv.registration.update = async () => {
        throw new Error('offline');
    };

    assert.equal(await reloadWithAppUpdate(tv.options), true);
    assert.equal(tv.calls.reloads, 1);
});

test('Reload waits for the new worker to finish installation', async () => {
    const tv = createDisplay();

    tv.registration.waiting = null;
    tv.registration.installing = {};

    const pending = reloadWithAppUpdate(tv.options);

    await settle();

    assert.equal(tv.calls.reloads, 0);

    tv.registration.waiting = tv.worker;
    tv.registration.installing = null;

    assert.equal(await pending, true);
    assert.equal(tv.calls.reloads, 1);
});

test('admin navigation or an unmounted display cancels a pending Reload', async () => {
    for (const reason of ['admin', 'unmounted']) {
        const tv = createDisplay();

        let release;
        let active = true;

        tv.registration.update = () =>
            new Promise((resolve) => {
                release = resolve;
            });

        const pending = reloadWithAppUpdate({
            ...tv.options,
            canReload: () => active
        });

        await settle();

        if (reason === 'admin') {
            tv.browserWindow.location.hash = '#admin';
        } else {
            active = false;
        }

        release();

        assert.equal(await pending, false);
        assert.equal(tv.calls.reloads, 0);
        assert.deepEqual(tv.calls.messages, []);
    }
});

test('unsupported browsers retain ordinary Reload behavior', async () => {
    const tv = createDisplay();

    assert.equal(
        await reloadWithAppUpdate({
            ...tv.options,
            workerContainer: null
        }),
        true
    );

    assert.equal(tv.calls.reloads, 1);
});

test('Reload does not activate a worker belonging to another scope', async () => {
    const tv = createDisplay();

    tv.registration.scope = 'https://example.test/';

    assert.equal(await reloadWithAppUpdate(tv.options), true);
    assert.deepEqual(tv.calls.messages, []);
});

test('failed activation leaves the existing display running', async (t) => {
    t.mock.method(console, 'warn', () => {});

    const tv = createDisplay({ autoActivate: false });

    assert.equal(
        await reloadWithAppUpdate({
            ...tv.options,
            timeoutMs: 30
        }),
        false
    );

    assert.equal(tv.calls.reloads, 0);
});

test('a slow network check cannot block an already cached update indefinitely', async () => {
    const tv = createDisplay();

    tv.registration.update = () => new Promise(() => {});

    assert.equal(
        await reloadWithAppUpdate({
            ...tv.options,
            timeoutMs: 30
        }),
        true
    );

    assert.equal(tv.calls.reloads, 1);
});

test('automatic and manual activation share one page reload', async (t) => {
    const tv = createDisplay({ autoActivate: false });

    const stop = startOvernightAppUpdates({
        ...tv.options,
        now: () => Date.parse('2026-12-15T09:00:00Z')
    });

    t.after(stop);

    await settle();

    const pending = reloadWithAppUpdate(tv.options);
    const deadline = performance.now() + 2000;

    while (
        tv.calls.messages.length < 2
        && performance.now() < deadline
    ) {
        await new Promise((resolve) => {
            setTimeout(resolve, 10);
        });
    }

    assert.equal(tv.calls.messages.length, 2);

    tv.activate();

    await pending;

    assert.equal(tv.calls.reloads, 1);
});