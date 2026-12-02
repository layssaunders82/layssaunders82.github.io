const CHARACTER_DELAY = 50;
const LINE_DELAY = 1000;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Load Adobe Fonts
const fontKit = document.createElement('script');
fontKit.src = 'https://use.typekit.net/evl8xxy.js';
fontKit.async = true;
fontKit.onload = () => window.Typekit?.load({ async: true });
document.head.append(fontKit);

function waitUntilVisible() {
    if (!document.hidden) return Promise.resolve();

    return new Promise(resolve => {
        function onVisibilityChange() {
            if (document.hidden) return;

            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange
            );

            resolve();
        }

        document.addEventListener(
            'visibilitychange',
            onVisibilityChange
        );
    });
}

// Dialogue and typewriter animation
async function startDialogue(scene) {
    const box = scene.querySelector('.dialogue-box');
    if (!box) return;

    const lines = [...box.querySelectorAll('.typewriter')];
    const next = scene.querySelector('.next-button');
    const reducedMotion = matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    const texts = lines.map(line => {
        const text = line.textContent.trim();
        line.textContent = '';
        line.hidden = true;
        return text;
    });

    await waitUntilVisible();
    box.hidden = false;

    let skipTyping = false;

    // Click dialogue box to skip typing
    box.addEventListener('click', () => {
        skipTyping = true;
    }, { once: true });

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        await waitUntilVisible();
        line.hidden = false;

        if (reducedMotion || skipTyping) {
            line.textContent = texts[i];
        } else {
            line.classList.add('typing');

            const textNode = document.createTextNode('');
            line.append(textNode);

            for (const character of texts[i]) {
                if (skipTyping) {
                    textNode.textContent = texts[i];
                    break;
                }

                if (document.hidden) {
                    await waitUntilVisible();
                }

                textNode.appendData(character);
                box.scrollTop = box.scrollHeight;

                await sleep(CHARACTER_DELAY);
            }

            line.classList.remove('typing');
        }

        if (
            i < lines.length - 1 &&
            !reducedMotion &&
            !skipTyping
        ) {
            await sleep(LINE_DELAY);
        }
    }

    if (next) next.hidden = false;

    const choices = scene.querySelector('.choice-panel');

    if (choices) choices.hidden = false;
    if (!lines.length) box.hidden = true;
}

// Scene initialization
async function initializeScene() {
    const intro = document.querySelector('#intro');
    const video = document.querySelector('#intro-video');

    // Introduction video
    async function playIntro() {
        if (intro && video) {
            intro.hidden = false;

            await new Promise(resolve => {
                let finished = false;

                function finishIntro() {
                    if (finished) return;

                    finished = true;
                    video.pause();
                    intro.remove();
                    startBackgroundMusic();
                    resolve();
                }

                video.addEventListener(
                    'ended',
                    finishIntro,
                    { once: true }
                );

                video.addEventListener(
                    'error',
                    finishIntro,
                    { once: true }
                );

                document.querySelector('#skip')
                    ?.addEventListener('click', finishIntro);

                const sound = document.querySelector('#sound');

                sound?.addEventListener('click', () => {
                    video.muted = !video.muted;

                    sound.textContent = video.muted
                        ? 'Enable Sound'
                        : 'Mute Sound';
                });

                if (video.ended || video.error) {
                    finishIntro();
                } else {
                    video.play().catch(() => {
                        video.controls = true;
                    });
                }
            });

        } else if (intro) {
            intro.remove();
        }
    }

    const steps = [...document.querySelectorAll('.scene-step')];

    if (!steps.length) {
        return startDialogue(document);
    }

    // Display current scene
    async function showStep(index) {
        steps.forEach((step, i) => {
            step.hidden = i !== index;
        });

        const step = steps[index];

        if (!step) return;

        // Automatically play video
        if (step.hasAttribute('data-play-intro')) {
            await playIntro();
            return showStep(index + 1);
        }

        // Yellow arrow navigation
        const advance = step.querySelector('[data-advance]');

        advance?.addEventListener('click', event => {
            event.preventDefault();
            showStep(index + 1);
        }, { once: true });

        await startDialogue(step);
    }

    await showStep(0);
}

initializeScene();


// BACKGROUND MUSIC
const backgroundMusic = new Audio('media/horror 123.mp3');

backgroundMusic.loop = true;
backgroundMusic.volume = 0.25;

// Restore previous playback position
backgroundMusic.addEventListener('loadedmetadata', () => {
    const savedTime = Number(
        sessionStorage.getItem('musicTime') || 0
    );

    if (Number.isFinite(backgroundMusic.duration)) {
        backgroundMusic.currentTime =
            savedTime % backgroundMusic.duration;
    }
}, { once: true });

// Start music after player interaction
function startBackgroundMusic() {
    const intro = document.querySelector('#intro');

    // Do not play music during the announcement video
    if (intro && !intro.hidden) return;

    backgroundMusic.play().catch(() => {});
}

document.addEventListener('click', startBackgroundMusic);
document.addEventListener('keydown', startBackgroundMusic);

startBackgroundMusic();

window.addEventListener('pagehide', () => {
    sessionStorage.setItem(
        'musicTime',
        backgroundMusic.currentTime
    );
});