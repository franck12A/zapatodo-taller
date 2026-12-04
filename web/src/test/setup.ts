import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom no implementa scrollTo y la app lo usa al cambiar de vista.
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
});
