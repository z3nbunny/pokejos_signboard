import test from 'node:test';
import assert from 'node:assert/strict';

import {
    isAppUpdateWindow
} from '../src/utils/appUpdatePolicy.js';

test('update window respects Central time in winter and summer', () => {
    const cases = [
        ['2026-12-15T08:59:59Z', false],
        ['2026-12-15T09:00:00Z', true],
        ['2026-12-15T09:59:59Z', true],
        ['2026-12-15T10:00:00Z', false],

        ['2026-07-15T07:59:59Z', false],
        ['2026-07-15T08:00:00Z', true],
        ['2026-07-15T08:59:59Z', true],
        ['2026-07-15T09:00:00Z', false]
    ];

    for (const [timestamp, expected] of cases) {
        assert.equal(
            isAppUpdateWindow(Date.parse(timestamp)),
            expected,
            timestamp
        );
    }
});

test('invalid timestamps do not permit automatic updates', () => {
    for (const timestamp of [
        NaN,
        Infinity,
        1e20,
        null,
        'invalid'
    ]) {
        assert.equal(
            isAppUpdateWindow(timestamp),
            false
        );
    }
});