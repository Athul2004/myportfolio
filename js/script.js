/*======================== toggle icon navbar =======================*/
const menuIcon = document.querySelector('#menu-icon');
const navbar = document.querySelector('.navbar');

if (menuIcon && navbar) {
    menuIcon.onclick = () => {
        menuIcon.classList.toggle('bx-x');
        navbar.classList.toggle('active');
    };
}

/*======================== scroll section active link =======================*/
const sections = document.querySelectorAll('section');
const navLinks = document.querySelectorAll('header nav a');
const header = document.querySelector('header');

window.addEventListener(
    'scroll',
    () => {
        const top = window.scrollY;

        sections.forEach((sec) => {
            const offset = sec.offsetTop - 150;
            const height = sec.offsetHeight;
            const id = sec.getAttribute('id');
            if (!id) return;

            if (top >= offset && top < offset + height) {
                const targetLink = document.querySelector(`header nav a[href="#${id}"]`);
                if (targetLink) {
                    navLinks.forEach((link) => link.classList.remove('active'));
                    targetLink.classList.add('active');
                }
            }
        });

        /*======================== sticky navbar =======================*/
        if (header) {
            header.classList.toggle('sticky', window.scrollY > 100);
        }

        /*======================== remove toggle icon navbar when scrolling =======================*/
        if (menuIcon && navbar) {
            menuIcon.classList.remove('bx-x');
            navbar.classList.remove('active');
        }
    },
    { passive: true }
);

/*======================== scroll reveal =======================*/
if (typeof ScrollReveal === 'function') {
    ScrollReveal({
        reset: false,
        distance: '14px',
        duration: 700,
        delay: 40,
        viewFactor: 0.05,
    });

    ScrollReveal().reveal('.education .timeline-item, .experience .timeline-item', {
        origin: 'bottom',
        interval: 80,
    });

    ScrollReveal().reveal('.services-box, .portfolio-box, .contact form', {
        origin: 'bottom',
    });
}

/*======================== typed js =======================*/
if (typeof Typed === 'function' && document.querySelector('.multiple-text')) {
    new Typed('.multiple-text', {
        strings: ['Embedded Software Engineer', 'Embedded Hardware Engineer'],
        typeSpeed: 50,
        backSpeed: 50,
        backDelay: 1000,
        loop: true,
    });
}

/*======================== timeline scroll interconnect line =======================*/
(function initTimelineConnectors() {
    const timelines = Array.from(document.querySelectorAll('.timeline'));
    if (timelines.length === 0) return;

    const entries = timelines
        .map((timeline) => {
            const items = Array.from(timeline.querySelectorAll('.timeline-item'));
            const icons = items
                .map((item) => ({
                    item,
                    icon: item.querySelector('.timeline-icon'),
                }))
                .filter((pair) => pair.icon);

            if (icons.length < 2) return null;

            const track = document.createElement('span');
            track.className = 'timeline-track';
            track.setAttribute('aria-hidden', 'true');

            const fill = document.createElement('span');
            fill.className = 'timeline-track-fill';
            track.appendChild(fill);
            timeline.appendChild(track);

            return { timeline, icons, track, fill, topOffset: 0, span: 1, iconOffsets: [] };
        })
        .filter(Boolean);

    if (entries.length === 0) return;

    function measureTracks() {
        entries.forEach((entry) => {
            const offsets = entry.icons.map(({ item, icon }) => ({
                icon,
                y: item.offsetTop + icon.offsetTop + icon.offsetHeight * 0.5,
                x: item.offsetLeft + icon.offsetLeft + icon.offsetWidth * 0.5,
            }));

            const first = offsets[0];
            const last = offsets[offsets.length - 1];
            const span = Math.max(1, last.y - first.y);

            entry.topOffset = first.y;
            entry.span = span;
            entry.iconOffsets = offsets;

            entry.track.style.left = `${Math.round(first.x) - 1}px`;
            entry.track.style.top = `${first.y}px`;
            entry.track.style.height = `${span}px`;
        });
    }

    function updateTracks() {
        const triggerY = window.innerHeight * 0.62;

        entries.forEach((entry) => {
            const tlRect = entry.timeline.getBoundingClientRect();
            const progressPx = triggerY - (tlRect.top + entry.topOffset);
            const ratio = Math.max(0, Math.min(1, progressPx / entry.span));

            entry.fill.style.transform = `scaleY(${ratio.toFixed(4)})`;

            const activeThresholdY = entry.topOffset + ratio * entry.span;
            entry.iconOffsets.forEach(({ icon, y }, idx) => {
                const reached = idx === 0 ? ratio > 0.01 : activeThresholdY >= y - 6;
                icon.classList.toggle('is-active', reached);
            });
        });
    }

    let rafPending = false;
    function scheduleUpdate() {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            updateTracks();
        });
    }

    measureTracks();
    updateTracks();

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', () => {
        measureTracks();
        scheduleUpdate();
    });
    window.addEventListener('load', () => {
        measureTracks();
        updateTracks();
    });

    if (typeof ResizeObserver === 'function') {
        const tlObserver = new ResizeObserver(() => {
            measureTracks();
            scheduleUpdate();
        });
        entries.forEach((entry) => tlObserver.observe(entry.timeline));
    }
})();

/*======================== background music controller =======================*/
(function initBackgroundAudio() {
    const audio = document.getElementById('bg-music');
    if (!audio) return;

    const BG_VOLUME = 0.14;
    const AUDIO_URL = 'audio/back-in-black.mp3';
    const unlockEvents = [
        'pointerdown',
        'pointerup',
        'mousedown',
        'mouseup',
        'click',
        'touchstart',
        'touchend',
        'keydown',
    ];

    let unlocked = false;
    let blobFallbackTried = false;

    audio.volume = BG_VOLUME;
    audio.loop = true;

    function unbindUnlock() {
        unlockEvents.forEach((ev) => document.removeEventListener(ev, onUserActivation, true));
    }

    function loadBlobFallback(shouldPlay) {
        if (blobFallbackTried) return;
        blobFallbackTried = true;
        fetch(AUDIO_URL)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
            .then((buf) => {
                audio.src = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
                if (shouldPlay) {
                    attemptUnmutedPlay().catch(() => primeMutedPlayback());
                }
            })
            .catch(() => {});
    }

    function attemptUnmutedPlay() {
        audio.muted = false;
        audio.volume = BG_VOLUME;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
            return p.then(() => {
                unlocked = true;
                unbindUnlock();
                return true;
            }).catch((err) => {
                if (err && err.name === 'NotSupportedError') {
                    loadBlobFallback(true);
                }
                throw err;
            });
        }
        unlocked = true;
        unbindUnlock();
        return Promise.resolve(true);
    }

    function primeMutedPlayback() {
        if (!audio.paused || unlocked) return;
        audio.muted = true;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
            p.catch((err) => {
                if (err && err.name === 'NotSupportedError') {
                    loadBlobFallback(true);
                }
            });
        }
    }

    function onUserActivation() {
        if (unlocked) return;
        attemptUnmutedPlay().catch(() => {});
    }

    unlockEvents.forEach((ev) =>
        document.addEventListener(ev, onUserActivation, { capture: true, passive: true })
    );

    audio.addEventListener('error', () => loadBlobFallback(true));

    function initAutoplay() {
        attemptUnmutedPlay().catch(() => {
            // Browser blocked unmuted autoplay until interaction; warm-start muted loop for instant unmute
            primeMutedPlayback();
        });
    }

    audio.addEventListener('canplaythrough', () => {
        if (!unlocked) initAutoplay();
    }, { once: true });

    setTimeout(() => {
        if (!unlocked && audio.paused && audio.networkState === 3) {
            loadBlobFallback(true);
        }
    }, 1500);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAutoplay, { once: true });
    } else {
        initAutoplay();
    }
    window.addEventListener('load', initAutoplay, { once: true });
})();
