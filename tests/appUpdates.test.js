import test from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { setImmediate as settle } from 'node:timers/promises';

import {
    startOvernightAppUpdates
} from '../src/services/appUpdates.js';

function createTv({
    time = '2026-12-15T18:00:00Z',
    fully = true,
    isDevelopment = false,
    hash = '',
    scope = 'https://example.test/pokejos_signboard/',
    supported = true
} = {}) {
    let currentTime = Date.parse(time);
    let interval;

    const calls = {
        checks: 0,
        messages: [],
        reloads: 0
    };

    const browserWindow = new EventTarget();
    const workerContainer = new EventTarget();

    const waitingWorker = {
        postMessage(message) {
            calls.messages.push(message);
        }
    };

    const registration = {
        scope,
        waiting: waitingWorker,
        async update() {
            calls.checks += 1;
        }
    };

    Object.assign(browserWindow, {
        fully: fully ? {} : undefined,
        location: {
            href: 'https://example.test/pokejos_signboard/',
            hash,
            reload() {
                calls.reloads += 1;
            }
        },
        setInterval(callback) {
            interval = callback;
            return 1;
        },
        clearInterval() {
            interval = undefined;
        }
    });

    Object.assign(workerContainer, {
        controller: {},
        async getRegistration() {
            return registration;
        }
    });

    const stop = startOvernightAppUpdates({
        isDevelopment,
        baseUrl: '/pokejos_signboard/',
        browserWindow,
        workerContainer: supported ? workerContainer : null,
        now: () => currentTime
    });

    return {
        calls,
        browserWindow,
        workerContainer,
        registration,
        stop,
        setTime(value) {
            currentTime = Date.parse(value);
        },
        activate() {
            registration.waiting = null;
            workerContainer.controller = waitingWorker;
            workerContainer.dispatchEvent(
                new Event('controllerchange')
            );
        },
        async tick() {
            await interval?.();
            await settle();
        }
    };
}

test('daytime checks leave waiting builds inactive', async (t) => {
    const tv = createTv();
    t.after(tv.stop);
    await settle();

    assert.equal(tv.calls.checks, 1);
    assert.deepEqual(tv.calls.messages, []);
    assert.equal(tv.calls.reloads, 0);

    await tv.tick();
    assert.equal(tv.calls.checks, 1);

    tv.setTime('2026-12-15T18:05:00Z');
    await tv.tick();
    assert.equal(tv.calls.checks, 2);
});

test('overnight activation waits for control and reloads once', async (t) => {
    const tv = createTv({
        time: '2026-12-15T09:00:00Z'
    });
    t.after(tv.stop);
    await settle();

    assert.deepEqual(tv.calls.messages, [
        { type: 'SKIP_WAITING' }
    ]);
    assert.equal(tv.calls.reloads, 0);

    tv.activate();
    assert.equal(tv.calls.reloads, 1);

    tv.activate();
    assert.equal(tv.calls.reloads, 1);
});

test('development, browsers, admin views and unsupported devices are excluded', async (t) => {
    for (const options of [
        { isDevelopment: true },
        { fully: false },
        { hash: '#admin' },
        { supported: false }
    ]) {
        const tv = createTv({
            time: '2026-12-15T09:00:00Z',
            ...options
        });
        t.after(tv.stop);
        await settle();

        assert.equal(tv.calls.checks, 0);
        assert.deepEqual(tv.calls.messages, []);
        assert.equal(tv.calls.reloads, 0);
    }
});

test('another service worker scope is left alone', async (t) => {
    const tv = createTv({
        time: '2026-12-15T09:00:00Z',
        scope: 'https://example.test/'
    });
    t.after(tv.stop);
    await settle();

    assert.equal(tv.calls.checks, 0);
    assert.deepEqual(tv.calls.messages, []);
});

test('switching to admin prevents a pending reload', async (t) => {
    const tv = createTv({
        time: '2026-12-15T09:00:00Z'
    });
    t.after(tv.stop);
    await settle();

    tv.browserWindow.location.hash = '#admin';
    tv.activate();

    assert.equal(tv.calls.reloads, 0);
});

test('late activation waits for the next overnight window', async (t) => {
    const tv = createTv({
        time: '2026-12-15T09:59:59Z'
    });
    t.after(tv.stop);
    await settle();

    tv.setTime('2026-12-15T10:00:00Z');
    tv.activate();
    assert.equal(tv.calls.reloads, 0);

    tv.setTime('2026-12-16T09:00:00Z');
    await tv.tick();
    assert.equal(tv.calls.reloads, 1);
});

test('cleanup removes listeners and stops pending reloads', async () => {
    const tv = createTv({
        time: '2026-12-15T09:00:00Z'
    });
    await settle();
    tv.stop();

    assert.equal(
        getEventListeners(tv.browserWindow, 'online').length,
        0
    );

    assert.equal(
        getEventListeners(
            tv.workerContainer,
            'controllerchange'
        ).length,
        0
    );

    tv.activate();
    await tv.tick();
    assert.equal(tv.calls.reloads, 0);
});