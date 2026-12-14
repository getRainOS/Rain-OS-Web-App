import { lazy } from 'react';

const FLAG = 'rain-chunk-reloaded';

// After a new deploy, a browser that still has the old page asks for a code
// file that no longer exists. Reload once to pick up the new version. The flag
// stops a reload loop if the file is really missing. It is cleared after any
// successful load, so a later deploy can still trigger a reload.
export function lazyWithRetry(load) {
  return lazy(() =>
    load()
      .then(module => {
        try { sessionStorage.removeItem(FLAG); } catch { /* storage blocked */ }
        return module;
      })
      .catch(err => {
        let reloaded = false;
        try {
          reloaded = sessionStorage.getItem(FLAG) === '1';
          if (!reloaded) sessionStorage.setItem(FLAG, '1');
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
