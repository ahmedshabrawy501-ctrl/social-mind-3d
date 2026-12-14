import * as THREE from 'three';

/* ==========================================================================
 * الغفير: ناس شغالة في الحديقة طول الوقت (نهار وليل)
 * بيمشوا على الشريان اللي جنب الأقفاص، بيقفوا عند كل قفص ينضفوا،
 * وفي ميعاد محدد في اليوم بيعملوا دورة تغذية بيحطوا فيها أكل في الأقفاص.
 * وبالليل بيعملوا دورة تنضيف عند المدخل قبل ما اليوم الجديد يفتح.
 * ========================================================================== */

const UNIFORM = '#3f6b4a';
const UNIFORM_DARK = '#2f5238';
const PANTS = '#33403a';
const CAP = '#233428';
const SKIN = ['#c98d63', '#8d5a3b', '#e0b48a', '#6b4326'];

const FEED_FROM = 9;          /* الساعة اللي دورة التغذية بتبدأ فيها */
const FEED_TO = 10.5;
const RESET_FROM = 23;        /* دورة التنضيف قبل يوم جديد */

const _matCache = new Map();
function mat(color) {
    let m = _matCache.get(color);
    if (!m) {
        m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02 });
        _matCache.set(color, m);
    }
    return m;
}

const legGeo = new THREE.BoxGeometry(1.5, 4.7, 1.5);
const armGeo = new THREE.BoxGeometry(1.15, 4.1, 1.15);
const torsoGeo = new THREE.BoxGeometry(3.5, 4.5, 1.9);
const hipGeo = new THREE.BoxGeometry(2.9, 1.2, 1.8);
const headGeo = new THREE.SphereGeometry(1.3, 14, 11);
const capGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.5, 14);
const brimGeo = new THREE.BoxGeometry(2.4, 0.35, 1.5);
const broomHandleGeo = new THREE.CylinderGeometry(0.28, 0.28, 9, 8);
const broomHeadGeo = new THREE.BoxGeometry(2.2, 0.7, 1.1);
const bucketGeo = new THREE.CylinderGeometry(1.3, 1.0, 2.2, 12);
const hayGeo = new THREE.CylinderGeometry(9, 10, 1.4, 14);

function makeKeeper(skinColor) {
    const g = new THREE.Group();
    const skin = mat(skinColor);
    const shirt = mat(UNIFORM);
    const pants = mat(PANTS);
    const cap = mat(CAP);

    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(-0.95, 4.9, 0);
    legR.position.set(0.95, 4.9, 0);
    const lm1 = new THREE.Mesh(legGeo, pants);
    const lm2 = new THREE.Mesh(legGeo, pants);
    lm1.position.y = -2.35;
    lm2.position.y = -2.35;
    legL.add(lm1);
    legR.add(lm2);

    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-2.15, 8.9, 0);
    armR.position.set(2.15, 8.9, 0);
    const am1 = new THREE.Mesh(armGeo, shirt);
    const am2 = new THREE.Mesh(armGeo, shirt);
    am1.position.y = -2.05;
    am2.position.y = -2.05;
    armL.add(am1);
    armR.add(am2);

    const torso = new THREE.Mesh(torsoGeo, shirt);
    torso.position.y = 7.1;
    const hip = new THREE.Mesh(hipGeo, mat(UNIFORM_DARK));
    hip.position.y = 4.7;
    const head = new THREE.Mesh(headGeo, skin);
    head.position.y = 10.6;
    const hat = new THREE.Mesh(capGeo, cap);
    hat.position.y = 11.9;
    const brim = new THREE.Mesh(brimGeo, cap);
    brim.position.set(0, 11.75, 1.1);

    /* المقشة */
    const broom = new THREE.Group();
    const handle = new THREE.Mesh(broomHandleGeo, mat('#8a6a44'));
    handle.position.y = -4.2;
    const headM = new THREE.Mesh(broomHeadGeo, mat('#c9a227'));
    headM.position.y = -8.6;
    broom.add(handle, headM);
    broom.position.set(0, -3.4, 0.5);
    broom.rotation.x = 0.35;
    armR.add(broom);

    /* الدلو (بيبان وقت التغذية بس) */
    const bucket = new THREE.Mesh(bucketGeo, mat('#b9c2c9'));
    bucket.position.set(0, -5.2, 0.4);
    bucket.visible = false;
    armL.add(bucket);

    [lm1, lm2, am1, am2, torso, hip, head, hat, brim, handle, headM, bucket].forEach((m) => {
        m.castShadow = false;
        m.receiveShadow = false;
    });
    torso.castShadow = true;
    head.castShadow = true;

    g.add(legL, legR, armL, armR, torso, hip, head, hat, brim);
    return { group: g, legL, legR, armL, armR, head, torso, broom, bucket };
}

export function createKeepers({ scene, routes, dayClock }) {
    const group = new THREE.Group();
    group.name = 'keepers';
    scene.add(group);

    const hayGroup = new THREE.Group();
    hayGroup.name = 'feed';
    scene.add(hayGroup);

    const keepers = [];
    const hay = new Map();
    const WALK = 12;

    const beats = [
        { ax: -580, dir: -1 },
        { ax: 290, dir: 1 },
        { ax: -857, dir: 1 },
    ];

    const rows = routes.rows.slice();
    const cols = routes.cols.slice();

    const penFor = (ax, z) => {
        let best = cols[0];
        cols.forEach((c) => { if (Math.abs(c - ax) < Math.abs(best - ax)) best = c; });
        return { x: best, z };
    };

    function makeOne(beat, i) {
        const parts = makeKeeper(SKIN[i % SKIN.length]);
        const order = beat.dir > 0 ? rows : rows.slice().reverse();
        const k = {
            ...parts,
            ax: beat.ax,
            order,
            idx: 0,
            x: beat.ax,
            z: rows[Math.floor(rows.length / 2)],
            plan: [],
            state: 'walk',
            timer: 0,
            phase: i * 1.7,
            work: 0,
            mode: 'beat',
            feeding: false,
            stop: null,
        };
        k.group.position.set(k.x, 0, k.z);
        k.group.rotation.y = Math.PI * (beat.dir > 0 ? 0 : 1);
        group.add(k.group);
        keepers.push(k);
        return k;
    }

    beats.forEach((b, i) => makeOne(b, i));

    /* ------------------------------ الأكل ------------------------------ */

    function dropHay(pen) {
        const key = `${pen.x},${pen.z}`;
        if (hay.has(key)) return;
        const m = new THREE.Mesh(hayGeo, mat('#c9a227'));
        m.position.set(pen.x + (Math.random() - 0.5) * 24, 0.9, pen.z + (Math.random() - 0.5) * 24);
        m.castShadow = false;
        m.receiveShadow = true;
        hayGroup.add(m);
        hay.set(key, m);
    }

    function clearHay() {
        hay.forEach((m) => hayGroup.remove(m));
        hay.clear();
    }

    /* ------------------------------ الحركة ------------------------------ */

    function nextStop(k) {
        if (k.mode === 'reset') {
            k.stop = null;
            k.state = 'walk';
            return;
        }
        k.idx = (k.idx + 1) % k.order.length;
        k.stop = k.order[k.idx];
        k.plan = [{ x: k.ax, z: k.stop }];
        k.state = 'walk';
    }

    function goReset(k) {
        k.mode = 'reset';
        k.plan = [
            { x: k.ax, z: 750 },
            { x: 0, z: 750 },
            { x: 0, z: routes.plazaZ + 30 },
        ];
        k.state = 'walk';
        k.stop = null;
    }

    function backToBeat(k) {
        k.mode = 'beat';
        k.plan = [
            { x: 0, z: 750 },
            { x: k.ax, z: 750 },
            { x: k.ax, z: k.order[k.idx] },
        ];
        k.state = 'walk';
        k.stop = k.order[k.idx];
    }

    function walkStep(k, dt) {
        const wp = k.plan[0];
        if (!wp) return false;
        const dx = wp.x - k.x;
        const dz = wp.z - k.z;
        const d = Math.hypot(dx, dz);
        const stepLen = WALK * dt;
        if (d <= stepLen || d < 0.6) {
            k.x = wp.x;
            k.z = wp.z;
            k.plan.shift();
            if (!k.plan.length) {
                k.state = 'work';
                k.work = 0;
                k.timer = k.mode === 'reset' ? 999 : (k.feeding ? 3.5 + Math.random() * 2 : 6 + Math.random() * 6);
                if (k.mode === 'beat' && k.feeding && k.stop !== null) dropHay(penFor(k.ax, k.stop));
            }
            return true;
        }
        k.x += (dx / d) * stepLen;
        k.z += (dz / d) * stepLen;
        const want = Math.atan2(dx, dz);
        let diff = want - k.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        k.group.rotation.y += diff * Math.min(1, dt * 7);

        k.phase += dt * 6.5;
        const swing = Math.sin(k.phase) * 0.55;
        k.legL.rotation.x = swing;
        k.legR.rotation.x = -swing;
        k.armL.rotation.x = -swing * 0.5;
        k.armR.rotation.x = -0.5 + swing * 0.2;
        k.group.position.y = Math.abs(Math.sin(k.phase)) * 0.2;
        return true;
    }

    let lastDay = -1;
    let feedDone = false;

    function update(dt) {
        const t = dayClock ? dayClock.time : 0.5;
        const day = dayClock ? dayClock.day : 1;
        const hour = t * 24;

        /* يوم جديد: الأكل القديم بيتشال والحديقة تبقى نضيفة */
        if (day !== lastDay) {
            lastDay = day;
            feedDone = false;
            clearHay();
        }

        const feedNow = !feedDone && hour >= FEED_FROM && hour < FEED_TO;
        const resetNow = hour >= RESET_FROM || hour < 0.5;

        keepers.forEach((k) => {
            /* تبديل المهام */
            if (feedNow !== k.feeding) {
                k.feeding = feedNow;
                k.bucket.visible = feedNow;
                k.broom.visible = !feedNow;
            }
            if (resetNow && k.mode !== 'reset' && k.state !== 'work') goReset(k);
            if (!resetNow && k.mode === 'reset' && k.state === 'work') backToBeat(k);

            if (k.state === 'walk') {
                if (!k.plan.length) {
                    if (k.mode === 'reset') k.state = 'work';
                    else nextStop(k);
                }
                walkStep(k, dt);
            } else {
                /* شغل */
                k.work += dt;
                if (k.mode === 'reset') {
                    /* تنضيف واسع بالساحة قبل الفجر */
                    k.armR.rotation.x = -0.9 + Math.sin(k.work * 4.4) * 0.45;
                    k.armR.rotation.z = Math.sin(k.work * 2.2) * 0.2;
                    k.group.rotation.y = Math.PI + Math.sin(k.work * 0.6) * 0.7;
                } else if (k.feeding) {
                    /* نثر الأكل */
                    k.armL.rotation.x = -1.1 + Math.sin(k.work * 6) * 0.55;
                    k.armR.rotation.x = -0.4;
                } else {
                    const sweep = Math.sin(k.work * 5.2) * 0.5;
                    k.armR.rotation.x = -0.9 + sweep;
                    k.armR.rotation.z = Math.sin(k.work * 2.6) * 0.18;
                }
                k.legL.rotation.x *= 0.85;
                k.legR.rotation.x *= 0.85;
                k.group.position.y *= 0.85;
                k.head.rotation.y = Math.sin(k.work * 0.8) * 0.3;

                if (k.mode !== 'reset') {
                    k.timer -= dt;
                    if (k.timer <= 0) {
                        k.head.rotation.y = 0;
                        k.armR.rotation.z = 0;
                        nextStop(k);
                    }
                }
            }
            k.group.position.x = k.x;
            k.group.position.z = k.z;
        });

        if (!feedDone && hour >= FEED_TO) {
            feedDone = true;
            keepers.forEach((k) => { k.feeding = false; k.bucket.visible = false; k.broom.visible = true; });
        }
    }

    return { group, update, count: () => keepers.length, hayCount: () => hay.size };
}
