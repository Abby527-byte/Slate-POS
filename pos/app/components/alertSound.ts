// Helper untuk sistem alert: settings + sound (file .wav, loop sampai order selesai)

// File .wav served dari folder public/sound (Next.js static file)
export const ALERT_SOUND_SRC = '/sound/mixkit-double-beep-tone-alert-2868.wav';

export interface AlertSettings {
    enabled: boolean;
    interval: number; // menit
}

export const ALERT_SETTINGS_KEY = 'alertSettings';

export const getAlertSettings = (): AlertSettings => {
    const defaults = { enabled: true, interval: 15 };
    try {
        const raw = localStorage.getItem(ALERT_SETTINGS_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
            enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
            interval: typeof parsed.interval === 'number' && parsed.interval > 0 ? parsed.interval : defaults.interval,
        };
    } catch {
        return defaults;
    }
};

export const saveAlertSettings = (enabled: boolean, intervalMinutes: number) => {
    localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify({
        enabled,
        interval: intervalMinutes,
    }));
};

let alertAudio: HTMLAudioElement | null = null;

const getAlertAudio = (): HTMLAudioElement | null => {
    if (typeof window === 'undefined') return null;
    if (!alertAudio) {
        alertAudio = new Audio(ALERT_SOUND_SRC);
        alertAudio.loop = true;
    }
    return alertAudio;
};

// Play + pause cepat pakai gesture user (klik tombol) biar browser izin autoplay selanjutnya
export const unlockAlertAudio = () => {
    const audio = getAlertAudio();
    if (!audio) return;
    audio.volume = 0;
    const p = audio.play();
    if (p) {
        p.then(() => {
            audio.pause();
            audio.currentTime = 0;
            audio.volume = 1;
        }).catch(() => {
            audio.volume = 1;
        });
    }
};

// Play sound alert 1x sebagai test/feedback (ga nge-loop)
export const testAlertSound = () => {
    const audio = getAlertAudio();
    if (!audio) return;
    stopAlertSoundLoop();
    audio.loop = false;
    const p = audio.play();
    if (p) p.catch(() => { });
};

// Mulai loop sound alert (bunyi berulang selama masih ada order overdue)
export const startAlertSoundLoop = () => {
    const audio = getAlertAudio();
    if (!audio) return;
    audio.loop = true;
    if (!audio.paused) return;
    audio.currentTime = 0;
    const p = audio.play();
    // Kalau autoplay masih keblokir, coba lagi di tick berikutnya
    if (p) p.catch(() => { });
};

// Stop loop sound alert (order selesai / terhapus / alert dimatikan)
export const stopAlertSoundLoop = () => {
    if (!alertAudio) return;
    alertAudio.pause();
    alertAudio.currentTime = 0;
};

// Hitung order yang melewati batas waktu (diproses & belum selesai)
export const getOverdueOrderIds = (
    orders: Array<{ id: number; status: string; created_at: string }>,
    settings: AlertSettings
): number[] => {
    if (!settings.enabled || settings.interval <= 0) return [];
    const intervalMs = settings.interval * 60 * 1000;
    const now = Date.now();
    return orders
        .filter(o => o.status === 'diproses' && now - new Date(o.created_at).getTime() >= intervalMs)
        .map(o => o.id);
};
