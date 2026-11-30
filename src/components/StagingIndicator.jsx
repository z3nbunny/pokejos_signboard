
/**
 * STAGING_ENVIRONMENT_INDICATOR
 *
 * Displays a persistent warning in staging.
 * Production builds never render this component.
 */
export default function StagingIndicator() {
    if (import.meta.env.VITE_APP_ENV !== 'staging') {
        return null;
    }

    return (
        <div
            role="status"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-[10000] pointer-events-none rounded-xl border-2 border-amber-400 bg-amber-950/95 px-4 py-2 text-amber-100 shadow-xl text-center"


        >
            <div className="text-xs font-black uppercase tracking-widest">
                STAGING ENVIRONMENT
            </div>

            <div className="mt-1 text-[10px] font-medium text-amber-200">
                Test system — not production
            </div>
        </div>
    );
}
