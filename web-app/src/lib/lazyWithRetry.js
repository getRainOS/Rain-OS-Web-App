import { lazy } from 'react';

// After a new deploy, a browser that still has the old page asks for a code
// file that no longer exists. Reload once to pick up the new version. The
// flag stops a loop if the file is really missing.
export function lazyWithRetry(load) {
  return lazy(() =>
    load().catch(err => {
      let reloaded = false;
      try {
        reloaded = sessionStorage.getItem('rain-chunk-reloaded') === '1';
        if (!reloaded) sessionStorage.setItem('rain-chunk-reloaded', '1');
      } catch {
        // Storage can be blocked; fall through and show the error.
      }
      if (!reloaded) {
        window.location.reload();
        return new Promise(() => {}); // wait for the reload
      }
      throw err;
    })
  );
}
