// --- WAKE LOCK ---
export async function requestWakeLock() {
    try { 
        if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); 
    } catch (err) { console.log("Wake Lock error:", err); }
}

// --- VOICE ---
export function speak(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-GB';
        utterance.rate = 1.1;
        window.speechSynthesis.speak(utterance);
    }
}

// --- BUZZER ---
export function playBuzzer() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sawtooth';
    osc.frequency.value = 150; 
    gain.gain.value = 0.1;

    osc.start();
    setTimeout(() => {
        osc.stop();
        ctx.close();
    }, 1000);
}

// --- TIMER HELPER ---
export class Timer {
    constructor(seconds, onTick, onEnd) {
        this.totalSeconds = seconds;
        this.remaining = seconds;
        this.onTick = onTick;
        this.onEnd = onEnd;
        this.interval = null;
    }

    start() {
        this.stop();
        this.interval = setInterval(() => {
            this.remaining--;
            if (this.onTick) this.onTick(this.format(this.remaining));
            
            if (this.remaining <= 0) {
                this.stop();
                if (this.onEnd) this.onEnd();
            }
        }, 1000);
    }

    stop() {
        if (this.interval) clearInterval(this.interval);
    }

    format(s) {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${m}:${sec < 10 ? '0' : ''}${sec}`;
    }
}