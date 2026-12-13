/* ==========================================================================
 * شباك التذاكر — سعر التذكرة والعملة من مكان واحد، والسجل بيتحفظ في المتصفح
 * ==========================================================================
 * عايز تغيّر سعر التذكرة؟ غيّر TICKETS.price هنا وبس.
 * ========================================================================== */

export const TICKETS = {
    price: 25,
    currency: 'ج.م',
    timeZone: 'Africa/Cairo',
    storeKey: 'sm-zoo-ledger-v1',
    keepDays: 120,
};

/* مفتاح اليوم بتوقيت القاهرة: 2026-12-13 */
export function dayKey(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: TICKETS.timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(date);
}

const emptyDay = () => ({ in: 0, out: 0, revenue: 0 });

function read() {
    try {
        const raw = localStorage.getItem(TICKETS.storeKey);
        if (!raw) return { days: {} };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.days) return { days: {} };
        return parsed;
    } catch (err) {
        return { days: {} };
    }
}

function write(state) {
    try {
        localStorage.setItem(TICKETS.storeKey, JSON.stringify(state));
    } catch (err) {
        /* التخزين ممكن يكون مقفول في المتصفح — الحساب بيفضل شغال في الصفحة */
    }
}

export function createLedger(options = {}) {
    /* مفتاح اليوم: يوم الحديقة، ولو مش متحدد بنستخدم تاريخ القاهرة */
    const keyOf = typeof options.keyProvider === 'function' ? options.keyProvider : dayKey;
    const state = read();
    const subs = [];

    function prune() {
        const keys = Object.keys(state.days).sort();
        while (keys.length > TICKETS.keepDays) delete state.days[keys.shift()];
    }

    function day(key = keyOf()) {
        if (!state.days[key]) state.days[key] = emptyDay();
        return state.days[key];
    }

    function listDays() {
        return Object.keys(state.days)
            .sort()
            .reverse()
            .map((key) => ({ key, ...state.days[key] }));
    }

    function snapshot() {
        const d = day();
        return {
            price: TICKETS.price,
            currency: TICKETS.currency,
            key: keyOf(),
            today: { ...d },
            inside: Math.max(0, d.in - d.out),
            days: listDays(),
        };
    }

    function notify() {
        const s = snapshot();
        subs.forEach((fn) => fn(s));
        return s;
    }

    /* تذكرة داخل: بتزيد الداخل والتحصيل */
    function enter(count = 1) {
        const d = day();
        d.in += count;
        d.revenue += count * TICKETS.price;
        prune();
        write(state);
        return notify();
    }

    /* خروج: مابيعديش عدد الداخل */
    function leave(count = 1) {
        const d = day();
        d.out = Math.min(d.in, d.out + count);
        write(state);
        return notify();
    }

    function subscribe(fn) {
        subs.push(fn);
        fn(snapshot());
        return () => {
            const i = subs.indexOf(fn);
            if (i >= 0) subs.splice(i, 1);
        };
    }

    return { enter, leave, snapshot, subscribe };
}
