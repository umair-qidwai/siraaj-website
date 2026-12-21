// Keep bookmarks from the single-page site working.
const moved = {
    '#study': '/academics/',
    '#learning-pathway': '/academics/#learning-pathway',
    '#catalog': '/academics/#catalog',
    '#catalog-heading': '/academics/#catalog',
    '#instructors': '/about/#instructors',
    '#gallery': '/about/#gallery'
};
function followBookmark() {
    if (location.hash === '#volunteer') {
        location.replace('/contact/#contribute');
    } else if (document.querySelector('#siraaj-hero') && moved[location.hash]) {
        location.replace(moved[location.hash]);
    }
}
followBookmark();
window.addEventListener('hashchange', followBookmark);

const header = document.querySelector('.masthead');
const toggle = header.querySelector('.toggle');
const academics = header.querySelector('.academic-menu button');
const links = document.querySelector('#academic-links');

function submenu(open) {
    links.hidden = !open;
    academics.setAttribute('aria-expanded', String(open));
}
function menu(open) {
    submenu(false);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
}
toggle.addEventListener('click', () => menu(toggle.getAttribute('aria-expanded') !== 'true'));
academics.addEventListener('click', () => submenu(links.hidden));
document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) menu(false);
});
document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) menu(false);
    else if (!event.target.closest('.academic-menu')) submenu(false);
});
header.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!links.hidden) {
        submenu(false);
        academics.focus();
    } else if (toggle.getAttribute('aria-expanded') === 'true') {
        menu(false);
        toggle.focus();
    }
});
matchMedia('(max-width: 900px)').addEventListener('change', () => menu(false));

const gallery = document.querySelector('#gallery');
if (gallery) {
    const stage = gallery.querySelector('.photos');
    const slides = [...stage.querySelectorAll('img')];
    const counter = gallery.querySelector('.gallery-bar span');
    const playback = gallery.querySelector('.gallery-bar button');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let paused = motion.matches;
    let visible = false;
    let hovering = false;
    let keyboard = false;
    let touch = null;
    let timer;
    let index = 0;
    let active = slides[0];

    function schedule() {
        clearTimeout(timer);
        const running = visible && !document.hidden && !paused && !hovering && !keyboard && !touch;
        counter.setAttribute('aria-live', running ? 'off' : 'polite');
        if (running) timer = setTimeout(() => move(1), 5000);
    }

    function setPaused(value) {
        paused = value;
        playback.classList.toggle('paused', paused);
        playback.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
        schedule();
    }

    function preload() {
        slides[(index + 1) % slides.length].loading = 'eager';
    }

    async function move(direction) {
        index = (index + direction + slides.length) % slides.length;
        const next = slides[index];
        schedule();
        next.loading = 'eager';
        // Keep the last photo visible during slow loads or rapid navigation.
        try {
            await next.decode();
        } catch {
            if (next === slides[index]) index = slides.indexOf(active);
            return;
        }
        if (next !== slides[index] || next === active) return;
        const previous = active;
        previous.classList.remove('active');
        next.hidden = false;
        next.classList.add('active');
        active = next;
        counter.textContent = (index + 1) + ' / ' + slides.length;
        preload();
        // Leave the previous image behind the incoming one during the fade.
        await Promise.allSettled(next.getAnimations().map(animation => animation.finished));
        if (previous !== active) previous.hidden = true;
    }

    gallery.querySelector('.next').onclick = () => move(1);
    gallery.querySelector('.previous').onclick = () => move(-1);
    playback.onclick = () => {
        keyboard = false;
        setPaused(!paused);
    };
    gallery.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            keyboard = true;
            move(event.key === 'ArrowLeft' ? -1 : 1);
        }
    });
    gallery.addEventListener('focusin', event => {
        keyboard = event.target.matches(':focus-visible');
        schedule();
    });
    gallery.addEventListener('focusout', () => { keyboard = false; schedule(); });
    gallery.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') { hovering = true; schedule(); }
    });
    gallery.addEventListener('pointerleave', () => { hovering = false; schedule(); });
    stage.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('button')) return;
        touch = event;
        stage.setPointerCapture(event.pointerId);
        schedule();
    });
    stage.addEventListener('pointerup', event => {
        if (!touch || touch.pointerId !== event.pointerId) return;
        const dx = event.clientX - touch.clientX;
        const dy = event.clientY - touch.clientY;
        touch = null;
        if (Math.abs(dx) > Math.max(36, Math.abs(dy))) move(dx < 0 ? 1 : -1);
        else schedule();
    });
    stage.addEventListener('pointercancel', () => { touch = null; schedule(); });
    motion.addEventListener('change', () => { if (motion.matches) setPaused(true); });
    document.addEventListener('visibilitychange', schedule);
    setPaused(paused);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) preload();
        schedule();
    }).observe(stage);
}
