import * as THREE from 'three';

/* ==========================================================================
 * الغفير: ناس شغالة في الحديقة طول الوقت (نهار وليل)
 * بيمشوا على الشريان اللي جنب الأقفاص، بيقفوا عند كل قفص ينضفوا ويحطوا أكل،
 * وبعدين يكملوا للقفص اللي بعده. البهدلة والشغل بيبان في حركة الإيد.
 * ========================================================================== */

const UNIFORM = '#3f6b4a';
const UNIFORM_DARK = '#2f5238';
const PANTS = '#33403a';
const CAP = '#233428';
const SKIN = ['#c98d63', '#8d5a3b', '#e0b48a', '#6b4326'];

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

    /* المقشة في الإيد اليمين */
    const broom = new THREE.Group();
    const handle = new THREE.Mesh(broomHandleGeo, mat('#8a6a44'));
    handle.position.y = -4.2;
    const headM = new THREE.Mesh(broomHeadGeo, mat('#c9a227'));
    headM.position.y = -8.6;
    broom.add(handle, headM);
    broom.position.set(0, -3.4, 0.5);
    broom.rotation.x = 0.35;
    armR.add(broom);

    [lm1, lm2, am1, am2, torso, hip, head, hat, brim, handle, headM].forEach((m) => {
        m.castShadow = false;
        m.receiveShadow = false;
    });
    torso.castShadow = true;
    head.castShadow = true;

    g.add(legL, legR, armL, armR, torso, hip, head, hat, brim);
    return { group: g, legL, legR, armL, armR, head, torso, broom };
}

export function createKeepers({ scene, routes }) {
    const group = new THREE.Group();
    group.name = 'keepers';
    scene.add(group);

    const keepers = [];
    const WALK = 12;

    /* كل غفير بياخد شريان، وبيلف على الأقفاص اللي عليه */
    const beats = [
        { ax: -580, rows: [660, 380, 100, -180, -460, -740], dir: -1 },
        { ax: 290, rows: [660, 380, 100, -180, -460, -740], dir: 1 },
        { ax: -857, rows: [660, 380, 100, -180, -460, -740], dir: 1 },
    ];

    function makeOne(beat, i) {
        const parts = makeKeeper(SKIN[i % SKIN.length]);
        const k = {
            ...parts,
            ax: beat.ax,
            order: beat.dir > 0 ? beat.rows : beat.rows.slice().reverse(),
            idx: 0,
            x: beat.ax,
            z: beat.rows[Math.floor(beat.rows.length / 2)],
            state: 'walk',
            timer: 0,
            phase: i * 1.7,
            work: 0,
        };
        k.group.position.set(k.x, 0, k.z);
        k.group.rotation.y = Math.PI * (beat.dir > 0 ? 0 : 1);
        group.add(k.group);
        keepers.push(k);
        return k;
    }

    beats.forEach((b, i) => makeOne(b, i));

    function nextStop(k) {
        k.idx = (k.idx + 1) % k.order.length;
        k.target = k.order[k.idx];
        k.state = 'walk';
    }

    function update(dt) {
        keepers.forEach((k) => {
            if (k.state === 'walk') {
                if (k.target === undefined) {
                    k.target = k.order[k.idx];
                }
                const dz = k.target - k.z;
                const stepLen = WALK * dt;
                if (Math.abs(dz) <= stepLen) {
                    k.z = k.target;
                    k.state = 'work';
                    k.timer = 7 + Math.random() * 8;
                    k.work = 0;
                } else {
                    k.z += Math.sign(dz) * stepLen;
                    k.group.rotation.y = dz > 0 ? 0 : Math.PI;
                    k.phase += dt * 6.5;
                    const swing = Math.sin(k.phase) * 0.55;
                    k.legL.rotation.x = swing;
                    k.legR.rotation.x = -swing;
                    k.armL.rotation.x = -swing * 0.5;
                    k.armR.rotation.x = -0.5 + swing * 0.2;
                    k.group.position.y = Math.abs(Math.sin(k.phase)) * 0.2;
                }
            } else {
                /* شغل: بيمسح الأرض بالمقشة ويبص على القفص */
                k.work += dt;
                const sweep = Math.sin(k.work * 5.2) * 0.5;
                k.armR.rotation.x = -0.9 + sweep;
                k.armR.rotation.z = Math.sin(k.work * 2.6) * 0.18;
                k.armL.rotation.x *= 0.85;
                k.legL.rotation.x *= 0.85;
                k.legR.rotation.x *= 0.85;
                k.group.position.y *= 0.85;
                k.head.rotation.y = Math.sin(k.work * 0.8) * 0.35;
                k.timer -= dt;
                if (k.timer <= 0) {
                    k.head.rotation.y = 0;
                    k.armR.rotation.z = 0;
                    nextStop(k);
                }
            }
            k.group.position.x = k.x;
            k.group.position.z = k.z;
        });
    }

    return { group, update, count: () => keepers.length };
}
