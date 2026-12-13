// Set the UTC date (YYYY-MM-DD) only after verifying the frozen system_stats collection.
// A future service for joint matches must be enabled separately. No writer ships here.
window.countingPolicy = Object.freeze({
    historicalAsOf: '2026-12-13',
    submissionsEnabled: false
});
