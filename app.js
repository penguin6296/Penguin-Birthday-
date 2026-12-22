'use strict';

(() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const ICON_PATHS = {
        music: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z',
        play: 'M8 5v14l11-7z',
        pause: 'M6 5h4v14H6zm8 0h4v14h-4z',
    };

    const BALLOON_GRADIENTS = [
        ['#ff2d55', '#800020'],
        ['#74b9ff', '#0984e3'],
        ['#55efc4', '#00b894'],
        ['#ffeaa7', '#fdcb6e'],
        ['#a29bfe', '#6c5ce7'],
        ['#ff9ff3', '#f368e0'],
    ];

    // --- State & Timer Tracking ---
    let heartInterval = null;
    let galleryBalloonInterval = null;
    let gallerySparkleInterval = null;
    let curtainTimer = null;
    let statusTimer = null;
    let celebStep = 1;
    let currentMusic = 'birthday';
    let isMusicPlaying = false;
    let activePageId = 'hero-page';

    const activeBalloonIntervals = new Set();
    const activeNodeTimeouts = new Set();

    function createIconSvg(name) {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'ui-icon');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', ICON_PATHS[name] || ICON_PATHS.music);
        svg.appendChild(path);
        return svg;
    }

    function setButtonContent(button, iconName, text) {
        if (!button) return;
        button.replaceChildren();
        if (iconName) {
            button.appendChild(createIconSvg(iconName));
        }
        if (text) {
            const label = document.createElement('span');
            label.textContent = text;
            button.appendChild(label);
        }
    }

    function setEmojiButtonContent(button, emoji, text) {
        if (!button) return;
        button.replaceChildren();
        const iconSpan = document.createElement('span');
        iconSpan.setAttribute('aria-hidden', 'true');
        iconSpan.textContent = emoji;
        const label = document.createElement('span');
        label.textContent = text;
        button.appendChild(iconSpan);
        button.appendChild(label);
    }

    function scheduleTimeout(fn, delay) {
        const id = window.setTimeout(() => {
            activeNodeTimeouts.delete(id);
            fn();
        }, delay);
        activeNodeTimeouts.add(id);
        return id;
    }

    function clearBalloonIntervals() {
        activeBalloonIntervals.forEach(id => window.clearInterval(id));
        activeBalloonIntervals.clear();
    }

    function removeBalloons(container) {
        if (!container) return;
        container.querySelectorAll('.balloon').forEach(node => node.remove());
    }

    function stopGalleryEffects() {
        if (galleryBalloonInterval !== null) {
            window.clearInterval(galleryBalloonInterval);
            galleryBalloonInterval = null;
        }
        if (gallerySparkleInterval !== null) {
            window.clearInterval(gallerySparkleInterval);
            gallerySparkleInterval = null;
        }
        clearBalloonIntervals();
        removeBalloons(document.getElementById('gallery-bg-elements'));
    }

    function updateHeartParticles(pageId) {
        if (heartInterval !== null) {
            window.clearInterval(heartInterval);
            heartInterval = null;
        }

        if (pageId === 'hero-page') {
            heartInterval = window.setInterval(() => createHeart('particle-container'), 300);
        } else if (pageId === 'message-slider-page') {
            heartInterval = window.setInterval(() => createHeart('slider-particles'), 400);
        }
    }

    function showAudioStatus(message) {
        const el = document.getElementById('audio-status');
        if (!el) return;
        el.textContent = message;
        el.classList.add('visible');
        if (statusTimer !== null) {
            window.clearTimeout(statusTimer);
        }
        statusTimer = window.setTimeout(() => {
            el.classList.remove('visible');
            statusTimer = null;
        }, 4500);
    }

    function hideAudioStatus() {
        const el = document.getElementById('audio-status');
        if (!el) return;
        el.classList.remove('visible');
        if (statusTimer !== null) {
            window.clearTimeout(statusTimer);
            statusTimer = null;
        }
    }

    let galleryImagesHydrated = false;

    function hydrateGalleryImages() {
        if (galleryImagesHydrated) return;
        galleryImagesHydrated = true;
        document.querySelectorAll('#gallery-page img[data-src]').forEach(img => {
            const dataSrc = img.getAttribute('data-src');
            if (dataSrc && !img.getAttribute('src')) {
                img.setAttribute('src', dataSrc);
                img.removeAttribute('data-src');
            }
        });
    }

    function resetDocumentScroll() {
        try {
            window.scrollTo(0, 0);
        } catch {
            // Ignore scroll errors in restricted environments
        }
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
    }

    // --- Navigation ---
    function transitionTo(pageId) {
        const target = document.getElementById(pageId);
        if (!target || pageId === activePageId) return;

        const previousPageId = activePageId;
        activePageId = pageId;

        if (curtainTimer !== null) {
            window.clearTimeout(curtainTimer);
            curtainTimer = null;
        }

        if (previousPageId === 'celebration-page') {
            clearBalloonIntervals();
            removeBalloons(document.getElementById('celebration-page'));
        }
        if (previousPageId === 'curtain-page') {
            const stage = document.getElementById('stage');
            if (stage) stage.classList.remove('open');
        }
        if (pageId !== 'gallery-page') {
            stopGalleryEffects();
        }

        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        target.classList.add('active');
        resetDocumentScroll();
        updateHeartParticles(pageId);

        if (pageId === 'curtain-page') {
            hydrateGalleryImages();
            const messageCardInner = document.getElementById('message-card-inner');
            if (messageCardInner) messageCardInner.scrollTop = 0;
            const stage = document.getElementById('stage');
            if (stage) {
                stage.classList.remove('open');
                curtainTimer = window.setTimeout(() => {
                    curtainTimer = null;
                    if (activePageId === 'curtain-page') {
                        stage.classList.add('open');
                    }
                }, 1000);
            }
        } else if (pageId === 'gallery-page') {
            hydrateGalleryImages();
            target.scrollTop = 0;
            startGalleryEffects();
        }
    }

    // --- Heart Particles ---
    function createHeart(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const heart = document.createElement('div');
        heart.className = 'heart-particle';
        heart.setAttribute('aria-hidden', 'true');
        heart.textContent = '❤️';
        heart.style.left = `${Math.random() * 94}%`;
        heart.style.fontSize = `${Math.random() * 20 + 10}px`;
        heart.style.animation = `floatHeart ${Math.random() * 3 + 3}s linear forwards`;
        container.appendChild(heart);
        scheduleTimeout(() => heart.remove(), 6000);
    }

    // --- Slider ---
    function nextStep(step) {
        const targetStep = document.getElementById(`step-${step}`);
        const targetDot = document.getElementById(`dot-${step}`);
        if (!targetStep || !targetDot) return;

        document.querySelectorAll('.step-content').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.dot').forEach(d => d.classList.remove('active'));
        targetStep.classList.add('active');
        targetDot.classList.add('active');

        const dots = document.querySelector('.slider-dots');
        if (dots) {
            dots.setAttribute('aria-label', `Step ${step} of 3`);
        }
    }

    // --- Audio Controls ---
    function getAudioElement(track) {
        return document.getElementById(track === 'birthday' ? 'birthday-audio' : 'alt-audio');
    }

    function updateMusicUI() {
        const toggleBtn = document.getElementById('music-toggle-btn');
        const playPauseBtn = document.getElementById('music-play-pause-btn');

        const switchLabel = currentMusic === 'birthday' ? 'Switch to Alt' : 'Switch to Birthday';
        setButtonContent(toggleBtn, 'music', switchLabel);
        if (toggleBtn) {
            toggleBtn.setAttribute('aria-label', switchLabel);
        }

        if (playPauseBtn) {
            setButtonContent(playPauseBtn, isMusicPlaying ? 'pause' : 'play', '');
            playPauseBtn.setAttribute('aria-label', isMusicPlaying ? 'Pause music' : 'Play music');
            playPauseBtn.setAttribute('aria-pressed', String(!isMusicPlaying));
            playPauseBtn.title = isMusicPlaying ? 'Pause music' : 'Play music';
        }
    }

    function attemptPlay(track, { reset = false } = {}) {
        const targetAudio = getAudioElement(track);
        const otherAudio = getAudioElement(track === 'birthday' ? 'alt' : 'birthday');

        if (otherAudio) otherAudio.pause();
        if (!targetAudio) {
            isMusicPlaying = false;
            updateMusicUI();
            showAudioStatus('Audio player is unavailable.');
            return Promise.resolve(false);
        }

        if (reset || targetAudio.ended) {
            try {
                targetAudio.currentTime = 0;
            } catch {
                // Ignore if metadata is not yet loaded
            }
        }

        let playPromise;
        try {
            playPromise = targetAudio.play();
        } catch {
            isMusicPlaying = false;
            updateMusicUI();
            showAudioStatus('Unable to start audio. Tap Play to try again.');
            return Promise.resolve(false);
        }

        if (!playPromise || typeof playPromise.then !== 'function') {
            isMusicPlaying = !targetAudio.paused;
            hideAudioStatus();
            updateMusicUI();
            return Promise.resolve(isMusicPlaying);
        }

        return playPromise
            .then(() => {
                isMusicPlaying = true;
                hideAudioStatus();
                updateMusicUI();
                return true;
            })
            .catch(() => {
                isMusicPlaying = false;
                updateMusicUI();
                showAudioStatus('Audio could not play automatically. Tap Play to retry.');
                return false;
            });
    }

    function togglePlayPause() {
        const audio = getAudioElement(currentMusic);
        if (!audio) return;

        if (!audio.paused) {
            audio.pause();
            isMusicPlaying = false;
            updateMusicUI();
        } else {
            attemptPlay(currentMusic, { reset: false });
        }
    }

    function toggleMusicTrack() {
        const nextTrack = currentMusic === 'birthday' ? 'alt' : 'birthday';
        currentMusic = nextTrack;
        attemptPlay(nextTrack, { reset: false });
    }

    function initAudioErrorHandlers() {
        ['birthday-audio', 'alt-audio'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('error', () => {
                const track = id === 'birthday-audio' ? 'birthday' : 'alt';
                if (currentMusic === track) {
                    isMusicPlaying = false;
                    updateMusicUI();
                    showAudioStatus('This audio track could not be loaded.');
                }
            });
            el.addEventListener('pause', () => {
                const activeEl = getAudioElement(currentMusic);
                if (el === activeEl) {
                    isMusicPlaying = false;
                    updateMusicUI();
                }
            });
            el.addEventListener('play', () => {
                const activeEl = getAudioElement(currentMusic);
                if (el === activeEl) {
                    isMusicPlaying = true;
                    updateMusicUI();
                }
            });
        });
    }

    // --- Celebration Flow ---
    function celebFlow() {
        const btn = document.getElementById('celeb-master-btn');
        const hint = document.getElementById('celeb-hint');
        const page = document.getElementById('celebration-page');
        const controls = document.getElementById('music-controls');
        if (!btn || !hint || !page) return;

        if (celebStep === 1) {
            page.classList.add('bright');
            hint.textContent = 'Music makes it better...';
            setButtonContent(btn, 'music', 'Play Music');
            celebStep = 2;
        } else if (celebStep === 2) {
            if (controls) controls.classList.add('visible');
            attemptPlay(currentMusic, { reset: false });
            hint.textContent = 'Let the colors fly!';
            setEmojiButtonContent(btn, '🎈', 'Fly Balloons');
            celebStep = 3;
        } else if (celebStep === 3) {
            spawnBalloons(page);
            hint.textContent = 'Almost there...';
            setEmojiButtonContent(btn, '✨', 'Show The Message');
            celebStep = 4;
        } else {
            transitionTo('curtain-page');
        }
    }

    // --- Balloons ---
    function spawnBalloons(targetContainer) {
        if (!targetContainer) return;

        const createOneBalloon = () => {
            if (!targetContainer.isConnected) return false;
            const balloon = document.createElement('div');
            const shine = document.createElement('div');
            balloon.className = 'balloon';
            balloon.setAttribute('aria-hidden', 'true');
            shine.className = 'balloon-shine';
            const gradient = BALLOON_GRADIENTS[Math.floor(Math.random() * BALLOON_GRADIENTS.length)];
            balloon.style.left = `${Math.random() * 90}%`;
            balloon.style.background = `radial-gradient(circle at 70% 30%, ${gradient[0]}, ${gradient[1]})`;
            balloon.style.boxShadow = 'inset -10px -10px 20px rgba(0,0,0,0.3), 0 10px 30px rgba(0,0,0,0.2)';
            balloon.appendChild(shine);
            targetContainer.appendChild(balloon);
            scheduleTimeout(() => balloon.remove(), 8000);
            return true;
        };

        // Spawn first balloon immediately for instant visual feedback
        createOneBalloon();

        const intervalId = window.setInterval(() => {
            if (!createOneBalloon()) {
                window.clearInterval(intervalId);
                activeBalloonIntervals.delete(intervalId);
            }
        }, 400);

        activeBalloonIntervals.add(intervalId);
        scheduleTimeout(() => {
            window.clearInterval(intervalId);
            activeBalloonIntervals.delete(intervalId);
        }, 6000);
    }

    // --- Gallery Effects ---
    function startGalleryEffects() {
        stopGalleryEffects();

        const container = document.getElementById('gallery-bg-elements');
        const galleryPage = document.getElementById('gallery-page');
        if (!container || !galleryPage) return;

        galleryBalloonInterval = window.setInterval(() => {
            if (galleryPage.classList.contains('active')) {
                spawnBalloons(container);
            }
        }, 8000);

        gallerySparkleInterval = window.setInterval(() => {
            if (galleryPage.classList.contains('active')) {
                const sparkle = document.createElement('div');
                sparkle.className = 'gallery-sparkle';
                sparkle.setAttribute('aria-hidden', 'true');
                const size = `${Math.random() * 6 + 2}px`;
                sparkle.style.width = size;
                sparkle.style.height = size;
                sparkle.style.top = `${Math.random() * 100}%`;
                sparkle.style.left = `${Math.random() * 100}%`;
                container.appendChild(sparkle);
                scheduleTimeout(() => sparkle.remove(), 2000);
            }
        }, 200);
    }

    // --- Memory Cards Accordion ---
    function initMemoryCards() {
        const cards = document.querySelectorAll('.memory-card');

        const setCardOpen = (card, open) => {
            card.classList.toggle('is-revealed', open);
            card.setAttribute('aria-expanded', String(open));
            const overlay = card.querySelector('.memory-hover-overlay');
            if (overlay) {
                overlay.setAttribute('aria-hidden', String(!open));
            }
        };

        const closeAll = (exceptCard = null) => {
            cards.forEach(card => {
                if (card !== exceptCard) {
                    setCardOpen(card, false);
                }
            });
        };

        const toggleCard = card => {
            const willReveal = !card.classList.contains('is-revealed');
            closeAll(willReveal ? card : null);
            setCardOpen(card, willReveal);
        };

        cards.forEach(card => {
            setCardOpen(card, false);
            card.addEventListener('click', event => {
                event.stopPropagation();
                const selection = typeof window.getSelection === 'function' ? window.getSelection() : null;
                if (selection && selection.toString().trim().length > 0 && card.contains(selection.anchorNode)) {
                    return;
                }
                toggleCard(card);
            });
            card.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleCard(card);
                } else if (event.key === 'Escape') {
                    closeAll();
                }
            });
        });

        const galleryPage = document.getElementById('gallery-page');
        if (galleryPage) {
            galleryPage.addEventListener('click', () => closeAll());
        }
    }

    // --- Fairy Lights (Idempotent + Hidden-SVG Fallback) ---
    function initFairyLights() {
        const container = document.getElementById('fairy-lights-container');
        const path = document.getElementById('wire-path');
        if (!container || !path) return;

        container.querySelectorAll('.bulb-teardrop').forEach(node => node.remove());

        const viewportWidth = window.innerWidth || 1280;
        const bulbCount = Math.max(10, Math.min(25, Math.floor(viewportWidth / 46)));
        let pathLength = 0;
        try {
            if (typeof path.getTotalLength === 'function') {
                pathLength = path.getTotalLength();
            }
        } catch {
            pathLength = 0;
        }

        for (let i = 0; i <= bulbCount; i++) {
            const t = 0.03 + (i / bulbCount) * 0.94;
            let xPercent = t * 100;
            let yPx = 20 + Math.abs(Math.sin(t * Math.PI * 5)) * 20;

            if (pathLength > 0 && typeof path.getPointAtLength === 'function') {
                const point = path.getPointAtLength(t * pathLength);
                xPercent = (point.x / 1000) * 100;
                yPx = point.y;
            }

            const bulb = document.createElement('div');
            bulb.className = 'bulb-teardrop';
            bulb.setAttribute('aria-hidden', 'true');
            bulb.style.left = `${xPercent}%`;
            bulb.style.top = `${yPx}px`;
            bulb.style.setProperty('--d', `${(0.5 + Math.random() * 2).toFixed(2)}s`);
            container.appendChild(bulb);
        }
    }

    // --- Event Wiring ---
    function bindControls() {
        const openGiftBtn = document.getElementById('open-gift-btn');
        if (openGiftBtn) {
            openGiftBtn.addEventListener('click', () => transitionTo('message-slider-page'));
        }

        document.querySelectorAll('[data-next-step]').forEach(btn => {
            btn.addEventListener('click', () => {
                const step = Number(btn.getAttribute('data-next-step'));
                if (Number.isInteger(step)) nextStep(step);
            });
        });

        const sliderFinishBtn = document.getElementById('slider-finish-btn');
        if (sliderFinishBtn) {
            sliderFinishBtn.addEventListener('click', () => transitionTo('celebration-page'));
        }

        const celebMasterBtn = document.getElementById('celeb-master-btn');
        if (celebMasterBtn) {
            celebMasterBtn.addEventListener('click', celebFlow);
        }

        const playPauseBtn = document.getElementById('music-play-pause-btn');
        if (playPauseBtn) {
            playPauseBtn.addEventListener('click', togglePlayPause);
        }

        const musicToggleBtn = document.getElementById('music-toggle-btn');
        if (musicToggleBtn) {
            musicToggleBtn.addEventListener('click', toggleMusicTrack);
        }

        const openGalleryBtn = document.getElementById('open-gallery-btn');
        if (openGalleryBtn) {
            openGalleryBtn.addEventListener('click', () => transitionTo('gallery-page'));
        }

        const replayBtn = document.getElementById('replay-btn');
        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                resetDocumentScroll();
                window.location.reload();
            });
        }

        let resizeTimer = null;
        let lastBulbCount = null;
        window.addEventListener('resize', () => {
            if (resizeTimer !== null) window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                resizeTimer = null;
                const count = Math.max(10, Math.min(25, Math.floor((window.innerWidth || 1280) / 46)));
                if (count !== lastBulbCount) {
                    lastBulbCount = count;
                    initFairyLights();
                }
            }, 150);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        try {
            if ('scrollRestoration' in window.history) {
                window.history.scrollRestoration = 'manual';
            }
        } catch {
            // Ignore in restricted environments
        }
        resetDocumentScroll();
        initFairyLights();
        initMemoryCards();
        initAudioErrorHandlers();
        bindControls();
        updateMusicUI();
        updateHeartParticles('hero-page');
    });
})();
