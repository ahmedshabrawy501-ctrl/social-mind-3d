import * as THREE from 'three';

/* شخصية بشرية كاملة (رأس، جذع، دراعات بمرفق، رجلين بركبة، جزمة) مع وضع قاعد وواقف. */

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.03, ...opts });

function capsule(radius, length, color, opts) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 16), mat(color, opts));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}

function ball(radius, color, opts) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 16), mat(color, opts));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}

function block(w, h, d, color, opts) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}

export function createHuman({
    skin = '#d9a882',
    hair = '#241c16',
    shirt = '#4f8d80',
    trouser = '#3a4149',
    shoe = '#232020',
    hairStyle = 'bun',
    pose = 'stand',
} = {}) {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const skinMat = { roughness: 0.62, metalness: 0.02 };
    const clothMat = { roughness: 0.85, metalness: 0.01 };
    const shirtSleeve = new THREE.Color(shirt).multiplyScalar(0.9).getStyle();

    /* ---------------- الحوض ---------------- */
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 16), mat(trouser, clothMat));
    pelvis.scale.set(1.02, 0.74, 0.8);
    pelvis.position.y = 0.035;
    pelvis.castShadow = true;
    pelvis.receiveShadow = true;
    body.add(pelvis);

    /* ---------------- الرجلين ---------------- */
    const legs = {};
    [['left', -0.085], ['right', 0.085]].forEach(([side, x]) => {
        const hip = new THREE.Group();
        hip.position.set(x, -0.06, 0);
        body.add(hip);

        const thigh = capsule(0.075, 0.3, trouser, clothMat);
        thigh.position.y = -0.21;
        hip.add(thigh);

        const knee = new THREE.Group();
        knee.position.y = -0.42;
        hip.add(knee);

        const shin = capsule(0.062, 0.3, trouser, clothMat);
        shin.position.y = -0.2;
        knee.add(shin);

        const foot = block(0.1, 0.07, 0.24, shoe, { roughness: 0.6 });
        foot.position.set(0, -0.39, 0.05);
        knee.add(foot);

        legs[side] = { hip, knee };
    });

    /* ---------------- الجذع ---------------- */
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.174, 0.152, 0.46, 24), mat(shirt, clothMat));
    torso.position.y = 0.33;
    torso.scale.set(1, 1, 0.72);
    torso.castShadow = true;
    torso.receiveShadow = true;
    body.add(torso);

    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.158, 22, 16), mat(shirt, clothMat));
    shoulders.position.y = 0.55;
    shoulders.scale.set(0.96, 0.42, 0.62);
    shoulders.castShadow = true;
    body.add(shoulders);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 8, 22), mat(shirt, { roughness: 0.7 }));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.607;
    body.add(collar);

    const badge = block(0.05, 0.068, 0.006, '#f4f2ec', { roughness: 0.5 });
    badge.position.set(0.055, 0.4, 0.116);
    body.add(badge);
    const badgeStripe = block(0.05, 0.011, 0.007, '#4f8d80', { roughness: 0.5 });
    badgeStripe.position.set(0.055, 0.43, 0.117);
    body.add(badgeStripe);

    /* ---------------- الدراعات ---------------- */
    const arms = {};
    [['left', -0.175], ['right', 0.175]].forEach(([side, x]) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(x, 0.55, 0);
        body.add(shoulder);

        const upper = capsule(0.05, 0.2, shirtSleeve, clothMat);
        upper.position.y = -0.14;
        shoulder.add(upper);

        const elbow = new THREE.Group();
        elbow.position.y = -0.29;
        shoulder.add(elbow);

        const fore = capsule(0.043, 0.19, shirtSleeve, clothMat);
        fore.position.y = -0.13;
        elbow.add(fore);

        const hand = ball(0.052, skin, skinMat);
        hand.scale.set(1, 1.15, 0.7);
        hand.position.y = -0.28;
        elbow.add(hand);

        arms[side] = { shoulder, elbow };
    });

    /* ---------------- الرقبة والراس ---------------- */
    const neck = capsule(0.05, 0.06, skin, skinMat);
    neck.position.y = 0.638;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = 0.798;
    body.add(head);

    const skull = ball(0.124, skin, skinMat);
    skull.scale.set(0.92, 1.06, 0.95);
    head.add(skull);

    const jaw = ball(0.095, skin, skinMat);
    jaw.scale.set(0.92, 0.8, 0.92);
    jaw.position.set(0, -0.055, 0.012);
    head.add(jaw);

    const nose = ball(0.021, skin, skinMat);
    nose.position.set(0, -0.012, 0.108);
    head.add(nose);

    [-0.045, 0.045].forEach((ex) => {
        const eye = ball(0.013, '#241f1c', { roughness: 0.3 });
        eye.position.set(ex, 0.012, 0.1);
        head.add(eye);
        const brow = block(0.036, 0.008, 0.01, hair, { roughness: 0.9 });
        brow.position.set(ex, 0.042, 0.102);
        head.add(brow);
    });

    const mouth = block(0.036, 0.008, 0.008, '#9d5f52', { roughness: 0.6 });
    mouth.position.set(0, -0.052, 0.104);
    head.add(mouth);

    [-0.108, 0.108].forEach((ex) => {
        const ear = ball(0.026, skin, skinMat);
        ear.scale.set(0.5, 1, 0.8);
        ear.position.set(ex, -0.005, 0);
        head.add(ear);
    });

    if (hairStyle === 'bun') {
        const cap = ball(0.131, hair, { roughness: 0.92 });
        cap.scale.set(0.96, 0.98, 0.98);
        cap.position.set(0, 0.026, -0.012);
        head.add(cap);
        const fringe = ball(0.123, hair, { roughness: 0.92 });
        fringe.scale.set(0.98, 0.42, 0.72);
        fringe.position.set(0, 0.062, 0.045);
        head.add(fringe);
        const bun = ball(0.062, hair, { roughness: 0.92 });
        bun.position.set(0, 0.03, -0.135);
        head.add(bun);
        const hairBack = ball(0.1, hair, { roughness: 0.92 });
        hairBack.scale.set(0.95, 1.05, 0.7);
        hairBack.position.set(0, -0.02, -0.05);
        head.add(hairBack);
    } else {
        const cap = ball(0.129, hair, { roughness: 0.92 });
        cap.scale.set(0.96, 0.86, 1.0);
        cap.position.set(0, 0.036, -0.008);
        head.add(cap);
        const sides = ball(0.113, hair, { roughness: 0.92 });
        sides.scale.set(1.0, 0.9, 0.9);
        sides.position.set(0, 0.005, -0.02);
        head.add(sides);
    }

    /* ---------------- الأوضاع (بتتحرك بسلاسة بين قاعد وواقف) ---------------- */
    const joints = {
        hipL: legs.left.hip, hipR: legs.right.hip,
        kneeL: legs.left.knee, kneeR: legs.right.knee,
        shoulderL: arms.left.shoulder, shoulderR: arms.right.shoulder,
        elbowL: arms.left.elbow, elbowR: arms.right.elbow,
    };
    const want = {};
    let walkWeight = 0;
    let phase = Math.random() * Math.PI * 2;
    let walking = false;
    let seated = pose === 'sit';

    function aim(next) {
        const sit = next === 'sit';
        want.hipX = sit ? -Math.PI / 2 : 0;
        want.hipZ = sit ? 0.05 : 0.03;
        want.kneeX = sit ? Math.PI / 2 : 0;
        want.shoulderX = sit ? -0.62 : 0;
        want.shoulderZ = sit ? 0.1 : 0.12;
        want.elbowX = sit ? -0.85 : -0.12;
        want.rootY = sit ? 0.47 : 0.88;
    }

    function setPose(next) {
        pose = next;
        seated = next === 'sit';
        aim(next);
    }
    aim(pose);
    root.position.y = want.rootY;


    /* ---------------- حركة خفيفة + مشي ---------------- */
    let t = Math.random() * 10;

    const lerp = (cur, target, k) => cur + (target - cur) * k;

    function update(dt, opts = {}) {
        if (typeof opts === 'boolean') opts = { seated: opts };
        walking = Boolean(opts.walking);
        const speed = opts.speed || 1;
        t += dt;

        // انتقال ناعم بين القاعد والواقف
        const k = Math.min(1, dt * 5.5);
        walkWeight = lerp(walkWeight, walking ? 1 : 0, Math.min(1, dt * 3.2));
        const w = walkWeight;
        if (walking) phase += dt * 6.2 * Math.min(1.4, 0.5 + speed * 0.55);

        const swing = Math.sin(phase) * 0.5 * w;
        const lift = Math.max(0, -Math.sin(phase - 0.5)) * 0.85 * w;
        const lift2 = Math.max(0, -Math.sin(phase + Math.PI - 0.5)) * 0.85 * w;
        const armSwing = Math.sin(phase) * 0.42 * w;

        joints.hipL.rotation.x = lerp(joints.hipL.rotation.x, want.hipX + swing, k);
        joints.hipR.rotation.x = lerp(joints.hipR.rotation.x, want.hipX - swing, k);
        joints.hipL.rotation.z = lerp(joints.hipL.rotation.z, want.hipZ, k);
        joints.hipR.rotation.z = lerp(joints.hipR.rotation.z, -want.hipZ, k);
        joints.kneeL.rotation.x = lerp(joints.kneeL.rotation.x, want.kneeX - lift, k);
        joints.kneeR.rotation.x = lerp(joints.kneeR.rotation.x, want.kneeX - lift2, k);

        const typing = (1 - w) * (seated ? Math.sin(t * 3.4) * 0.06 : 0);
        joints.shoulderL.rotation.x = lerp(joints.shoulderL.rotation.x, want.shoulderX - armSwing, k);
        joints.shoulderR.rotation.x = lerp(joints.shoulderR.rotation.x, want.shoulderX + armSwing, k);
        joints.shoulderL.rotation.z = lerp(joints.shoulderL.rotation.z, want.shoulderZ, k);
        joints.shoulderR.rotation.z = lerp(joints.shoulderR.rotation.z, -want.shoulderZ, k);
        joints.elbowL.rotation.x = lerp(joints.elbowL.rotation.x, want.elbowX + typing, k);
        joints.elbowR.rotation.x = lerp(joints.elbowR.rotation.x, want.elbowX - typing, k);

        root.position.y = lerp(root.position.y, want.rootY, k);
        const bob = w > 0.2 ? Math.abs(Math.sin(phase)) * 0.022 : 0;
        body.position.y = Math.sin(t * 1.5) * 0.006 + bob;
        head.rotation.y = Math.sin(t * 0.55) * 0.2;
        head.rotation.x = Math.sin(t * 0.9) * 0.04;
    }

    return { group: root, setPose, update, get pose() { return pose; } };
}

/* كرسي مكتب بارتفاع قعدة 0.45 */
export function createChair({ seat = '#3f474f', frame = '#2c2a27' } = {}) {
    const g = new THREE.Group();

    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.075, 26), mat(seat, { roughness: 0.88 }));
    cushion.scale.set(1, 1, 0.9);
    cushion.position.y = 0.45;
    cushion.castShadow = true;
    g.add(cushion);

    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.235, 0.46, 26, 1, false, Math.PI * 0.12, Math.PI * 1.76), mat(seat, { roughness: 0.88 }));
    back.position.set(0, 0.74, -0.14);
    back.rotation.set(-0.06, Math.PI, 0);
    back.scale.set(1, 1, 0.42);
    back.castShadow = true;
    g.add(back);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 14), mat(frame, { metalness: 0.55, roughness: 0.4 }));
    post.position.y = 0.25;
    post.castShadow = true;
    g.add(post);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), mat(frame, { metalness: 0.55, roughness: 0.4 }));
    hub.position.y = 0.07;
    g.add(hub);

    for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const leg = block(0.05, 0.03, 0.26, frame, { metalness: 0.5, roughness: 0.45 });
        leg.position.set(Math.sin(a) * 0.13, 0.05, Math.cos(a) * 0.13);
        leg.rotation.y = a;
        g.add(leg);
        const wheel = ball(0.028, '#1c1a18', { roughness: 0.6 });
        wheel.position.set(Math.sin(a) * 0.25, 0.028, Math.cos(a) * 0.25);
        g.add(wheel);
    }

    return g;
}
