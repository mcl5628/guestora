import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/base.css';
import './styles/customer.css';
import './styles/staff.css';

// Automatic theme rotation. The rest of the app is not remounted.
const THEMES = ['sunset-orange', 'coral-peach', 'fresh-lime'];
const THEME_DURATION = 5 * 60 * 1000; // Five minutes per theme
const root = document.documentElement;
const startedAt = Date.now();
let activeIndex = 0;
let transitionTimer;
root.dataset.theme = THEMES[activeIndex];

function updateTheme() {
    // Use elapsed time, so returning from a background tab catches up.
    const nextIndex = Math.floor(Math.max(0, Date.now() - startedAt) / THEME_DURATION) % THEMES.length;
    if (nextIndex === activeIndex) return;
    activeIndex = nextIndex;
    root.classList.add('theme-changing');
    root.dataset.theme = THEMES[activeIndex];
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => root.classList.remove('theme-changing'), 800);
}

// A single interval is enough; visibility changes handle sleeping tabs.
const themeTimer = setInterval(updateTheme, 1000);
document.addEventListener('visibilitychange', updateTheme);
window.addEventListener('pageshow', updateTheme);

// Prevent duplicate timers if Vite hot-reloads this module.
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        clearInterval(themeTimer);
        clearTimeout(transitionTimer);
        document.removeEventListener('visibilitychange', updateTheme);
        window.removeEventListener('pageshow', updateTheme);
        root.classList.remove('theme-changing');
    });
}

createRoot(document.getElementById('root')).render(<App />);
