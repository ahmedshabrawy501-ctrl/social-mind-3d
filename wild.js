import * as THREE from 'three';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { clone as cloneSkinned } from './addons/SkeletonUtils.js';

/* ==========================================================================
 * الحياة الحرة بره السور: أيل وثعالب وسناجب بتلف في الحشيش حوالين الحديقة
 * ==========================================================================
 * مش في أقفاص ومش بتعدّ في التذاكر. بتلف في بقعة ليها، بترعى وتمشي،
 * وبتبص على الكاميرا لو قربت. الموديلات نفس مصادر الحديقة (CC BY 4.0).
 * ========================================================================== */

const MODEL_DIR = './models/';

const SPECIES = {
    DEER: { file: 'deer', size: 16 },
    FOX: { file: 'fox', size: 8 },
    SQUIRREL: { file: 'squirrel', size: 6 },
};

/* كل مجموعة: النوع، العدد، مركز البقعة، ونص قطرها */
const HERDS = [
    { key: 'DEER', n: 3, cx: 190, cz: 1045, r: 78 },
    { key: 'DEER', n: 2, cx: -250, cz: 1075, r: 62 },
    { key: 'DEER', n: 3, cx: 1075, cz: 320, r: 85 },
    { key: 'FOX', n: 2, cx: 1015, cz: -430, r: 70 },
    { key: 'SQUIRREL', n: 3, cx: -1030, cz: 640, r: 45 },
];

const WALL = 945;            /* بره السور بالمسافة دي على الأقل */
const ACTIVE_RADIUS = 620;   /* بعيد عن الكاميرا: من غير حسابات */

export function createWild({ scene }) {
    const group = new THREE.Group();
    group.name = 'wild';
    scene.add(group);

    const models = new Map();
    const animals = [];
    let ready = false;

    function loadOne(key) {
        const spec = SPECIES[key];
        return new Promise((resolve) => {
            new GLTFLoader().load(
                `${MODEL_DIR}${spec.file}.glb`,
                (gltf) => {
                    const box = new THREE.Box3().setFromObject(gltf.scene);
                    const size = box.getSize(new THREE.Vector3());
                    const ref = Math.max(size.y, size.x, size.z, 0.0001);
                    gltf.scene.traverse((o) => {
                        if (o.isMesh || o.isSkinnedMesh) {
                            o.castShadow = true;
                            o.receiveShadow = true;
                        }
                    });
                    models.set(key, {
                        scene: gltf.scene,
                        clips: gltf.animations || [],
                        scale: (spec.size * 1.3) / ref,
                    });
                    resolve(true);
                },
                undefined,
                () => resolve(false),
            );
        });
    }

    function spawnAll() {
        HERDS.forEach((herd) => {
            const model = models.get(herd.key);
            if (!model) return;
            for (let i = 0; i < herd.n; i += 1) {
                const obj = cloneSkinned(model.scene);
                const k = 0.7 + Math.random() * 0.5;
                obj.scale.setScalar(model.scale * k);
                const a = Math.random() * Math.PI * 2;
                const d = Math.random() * herd.r;
                const x = herd.cx + Math.cos(a) * d;
                const z = herd.cz + Math.sin(a) * d;
                obj.position.set(x, 0.1, z);
                obj.rotation.y = Math.random() * Math.PI * 2;
                group.add(obj);

                const mixer = new THREE.AnimationMixer(obj);
                const actions = {};
                model.clips.forEach((clip) => {
                    const name = (clip.name || '').toLowerCase();
                    actions[name] = mixer.clipAction(clip);
                });
                const idle = actions.idle || Object.values(actions)[0];
                const walk = actions.walk || idle;
                if (idle) { idle.play(); idle.setEffectiveWeight(1); }
                if (walk && walk !== idle) { walk.play(); walk.setEffectiveWeight(0); }

                animals.push({
                    obj, mixer, idle, walk,
                    herd,
                    speed: (herd.key === 'SQUIRREL' ? 9 : 7) * k,
                    target: new THREE.Vector3(x, 0.1, z),
                    state: 'idle',
                    timer: Math.random() * 5,
                    walkWeight: 0,
                    yaw: obj.rotation.y,
                });
            }
        });
    }

    function pickTarget(a) {
        const herd = a.herd;
        const ang = Math.random() * Math.PI * 2;
        const d = 20 + Math.random() * herd.r;
        let x = herd.cx + Math.cos(ang) * d;
        let z = herd.cz + Math.sin(ang) * d;
        /* عمرها ما تعدّي السور جوه الحديقة */
        if (Math.abs(x) < WALL && Math.abs(z) < WALL) {
            if (Math.abs(x) > Math.abs(z)) x = Math.sign(x || 1) * WALL;
            else z = Math.sign(z || 1) * WALL;
        }
        a.target.set(x, 0.1, z);
        a.state = 'walk';
        a.timer = 4 + Math.random() * 6;
    }

    const _v = new THREE.Vector3();

    function angleLerp(a, b, t) {
        let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        return a + diff * t;
    }

    function update(dt, focus) {
        if (!ready) return;
        animals.forEach((a) => {
            const d = focus ? a.obj.position.distanceTo(focus) : 0;
            if (d > ACTIVE_RADIUS) {
                if (a.mixer) a.mixer.timeScale = 0;
                return;
            }
            if (a.mixer) a.mixer.timeScale = 1;

            a.timer -= dt;
            if (a.timer <= 0) {
                if (a.state === 'idle') pickTarget(a);
                else { a.state = 'idle'; a.timer = 3 + Math.random() * 6; }
            }
            if (a.state === 'walk') {
                _v.subVectors(a.target, a.obj.position);
                _v.y = 0;
                const len = _v.length();
                if (len < 3) {
                    a.state = 'idle';
                    a.timer = 3 + Math.random() * 6;
                } else {
                    _v.divideScalar(len);
                    a.obj.position.addScaledVector(_v, a.speed * dt);
                    const ang = Math.atan2(_v.x, _v.z);
                    a.yaw = angleLerp(a.yaw, ang, Math.min(1, dt * 2.6));
                    a.obj.rotation.y = a.yaw;
                }
            }
            a.walkWeight += ((a.state === 'walk' ? 1 : 0) - a.walkWeight) * Math.min(1, dt * 4);
            if (a.idle) a.idle.setEffectiveWeight(1 - a.walkWeight);
            if (a.walk && a.walk !== a.idle) a.walk.setEffectiveWeight(a.walkWeight);
            a.mixer.update(dt);
        });
    }

    async function finish() {
        const keys = [...new Set(HERDS.map((h) => h.key))];
        await Promise.all(keys.map((k) => loadOne(k)));
        spawnAll();
        ready = true;
        return { species: models.size, animals: animals.length };
    }

    return { group, finish, update, count: () => animals.length };
}
