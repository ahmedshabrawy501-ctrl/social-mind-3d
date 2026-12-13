/* ==========================================================================
 * ساعة الحديقة: اليوم بيتعد، والوقت بيمشي، والليل والنهار بيتوالوا
 * ==========================================================================
 * time: 0 = نص الليل، 0.25 = الشروق، 0.5 = الضهر، 0.75 = الغروب
 * يوم كامل = DAY.secondsPerDay ثانية حقيقية.
 * اليوم والتوقيت بيتحفظوا، ولو قفلت الصفحة ورجعت بيكمّل من حيث ما وقف.
 * ========================================================================== */

export const DAY = {
    secondsPerDay: 300,
    startTime: 0.33,        /* 08:00 */
    storeKey: 'sm-zoo-clock-v1',
    maxCatchUpDays: 30,
};

export function createDayClock() {
    const state = { day: 1, time: DAY.startTime, savedAt: Date.now() };

    try {
        const raw = localStorage.getItem(DAY.storeKey);
        if (raw) {
            const saved = JSON.parse(raw);
            if (saved && Number.isFinite(saved.day) && Number.isFinite(saved.time)) {
                state.day = Math.max(1, Math.round(saved.day));
                state.time = saved.time;
                /* كم يوم عدّى والصفحة مقفولة */
                if (Number.isFinite(saved.savedAt)) {
                    const away = (Date.now() - saved.savedAt) / 1000;
                    if (away > 0) {
                        const advanced = away / DAY.secondsPerDay;
                        const days = Math.min(DAY.maxCatchUpDays, Math.floor(advanced));
                        state.day += days;
                        state.time = (state.time + (advanced - Math.floor(advanced))) % 1;
                    }
                }
            }
        }
    } catch (err) {
        /* مفيش تخزين — بنبدأ من يوم 1 */
    }

    let sinceSave = 0;

    function save() {
        try {
            localStorage.setItem(DAY.storeKey, JSON.stringify({
                day: state.day,
                time: state.time,
                savedAt: Date.now(),
            }));
        } catch (err) { /* التخزين مقفول */ }
    }

    function update(dt) {
        state.time += dt / DAY.secondsPerDay;
        while (state.time >= 1) {
            state.time -= 1;
            state.day += 1;
        }
        sinceSave += dt;
        if (sinceSave > 4) {
            sinceSave = 0;
            save();
        }
    }

    /* 0..1 -> "14:35" */
    function clockText() {
        const total = state.time * 24 * 60;
        const h = Math.floor(total / 60) % 24;
        const m = Math.floor(total % 60);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    function phase() {
        const t = state.time;
        if (t < 0.22 || t > 0.80) return 'night';
        if (t < 0.30 || t > 0.72) return 'dawn';
        return 'day';
    }

    function phaseAr() {
        const p = phase();
        if (p === 'night') return 'ليل';
        if (p === 'dawn') return state.time < 0.5 ? 'شروق' : 'غروب';
        return 'نهار';
    }

    window.addEventListener('visibilitychange', () => {
        if (document.hidden) save();
    });
    window.addEventListener('beforeunload', save);

    function setTime(t) {
        state.time = ((t % 1) + 1) % 1;
        save();
    }

    return {
        update,
        save,
        setTime,
        clockText,
        phase,
        phaseAr,
        get time() { return state.time; },
        get day() { return state.day; },
        dayKey: () => `day-${state.day}`,
        dayLabel: () => `يوم ${state.day}`,
    };
}
