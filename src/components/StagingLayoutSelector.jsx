
/**
 * STAGING_LAYOUT_SELECTOR
 *
 * Staging-only navigation for testing actual SignBoard
 * layouts. Does not modify Firestore or saved settings.
 */

const LAYOUT_OPTIONS = [
    { value: 'auto', label: 'Saved / Scheduled' },
    { value: 'default', label: 'Default Lobby' },
    { value: 'feature', label: 'Feature Lobby' },
    { value: 'event', label: 'Event Mode' },
    { value: 'meat', label: 'Meat Menu' },
    { value: 'sides', label: 'Sides Menu' }
];

export default function StagingLayoutSelector({
    activeLocation,
    selectedLayout = 'auto'
}) {
    if (import.meta.env.VITE_APP_ENV !== 'staging') {
        return null;
    }

    // STAGING_LAYOUT_NAVIGATION
    const changeLayout = (layout) => {
        const url = new URL(window.location.href);

        url.searchParams.set(
            'location',
            activeLocation
        );

        // Remove physical device and menu preview parameters.
        url.searchParams.delete('screen');
        url.searchParams.delete('device');
        url.searchParams.delete('preview');

        if (layout === 'auto') {
            url.searchParams.delete('testLayout');
        } else {
            url.searchParams.set('testLayout', layout);
        }

        url.hash = '';

        window.location.assign(url.toString());
    };

    // STAGING_RETURN_TO_ADMIN
    const returnToDashboard = () => {
        const url = new URL(window.location.href);

        url.searchParams.set('location', activeLocation);
        url.searchParams.delete('testLayout');
        url.searchParams.delete('screen');
        url.searchParams.delete('device');
        url.searchParams.delete('preview');

        url.hash = '#admin';

        window.location.assign(url.toString());
    };

    return (
        <div className="fixed bottom-3 left-3 z-[10001] w-56 rounded-xl border border-amber-400/60 bg-zinc-950/95 p-3 text-white shadow-2xl">
            <div className="mb-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-amber-300">
                    Layout Testing
                </h3>

                <p className="mt-1 text-[10px] uppercase tracking-wide text-white/50">
                    {activeLocation.replaceAll('_', ' ')}
                </p>
            </div>

            <label
                htmlFor="staging-layout-selector"
                className="block text-[10px] font-bold uppercase text-white/70 mb-1"
            >
                Display mode
            </label>

            <select
                id="staging-layout-selector"
                value={selectedLayout}
                onChange={(event) =>
                    changeLayout(event.target.value)
                }
                className="w-full rounded-lg border border-white/20 bg-zinc-800 px-3 py-2 text-xs font-semibold text-white"
            >
                {LAYOUT_OPTIONS.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

            <button
                type="button"
                onClick={returnToDashboard}
                className="mt-3 w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
            >
                Back to Dashboard
            </button>
        </div>
    );
}
