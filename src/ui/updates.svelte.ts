// Shared with the home screen: set once a new version is installed and waiting.
export const updates = $state<{ apply: (() => void) | null }>({ apply: null });
