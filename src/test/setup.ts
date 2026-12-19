import { cleanup } from '@solidjs/testing-library';
import { afterEach } from 'vitest';

// jsdom does not implement window.scrollTo, which the TanStack window
// virtualizer calls on mount to sync to the current scroll offset.
Object.defineProperty(window, 'scrollTo', { value: () => {}, writable: true });

afterEach(() => {
  cleanup();
});
