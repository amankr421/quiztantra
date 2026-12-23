// Set before first paint, including when local storage is disabled.
let preference
try { preference = localStorage.getItem('qt-theme') } catch { /* use device */ }
document.documentElement.dataset.theme = preference === 'dark' || preference === 'light' ? preference : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
