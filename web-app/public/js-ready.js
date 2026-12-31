// Runs before the page is drawn. Hides the ready-made text while the app starts,
// so visitors don't see it swap. If the app never starts, the text comes back.
document.documentElement.classList.add('js');
setTimeout(function () { document.documentElement.classList.remove('js'); }, 10000);
