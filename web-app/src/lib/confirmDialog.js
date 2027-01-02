// The app's own "are you sure?" box, in place of the browser's grey pop-up.
// Resolves true when confirmed; Escape, Cancel or a click outside mean no.
export function confirmDialog({ title, body, action = 'Delete' }) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'confirmDialog';
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      n.className = cls;
      n.textContent = text;
      return n;
    };
    const heading = el('h2', 'confirmTitle', title);
    heading.id = 'confirm-title';
    dialog.setAttribute('aria-labelledby', heading.id);
    const cancel = el('button', 'btn btn-ghost', 'Cancel');
    const ok = el('button', 'btn btn-danger', action);
    const row = el('div', 'confirmActions', '');
    row.append(cancel, ok);
    dialog.append(heading, el('p', 'confirmBody', body), row);

    let answer = false;
    cancel.onclick = () => dialog.close();
    ok.onclick = () => { answer = true; dialog.close(); };
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onclose = () => { dialog.remove(); resolve(answer); };
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  });
}
