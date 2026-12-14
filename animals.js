import * as THREE from 'three';
import { GLTFLoader } from './addons/GLTFLoader.js';
import { clone as cloneSkinned } from './addons/SkeletonUtils.js';

/* ==========================================================================
 * سكان الأقفاص: موديلات حقيقية مجهزة بهيكل عظمي وحركة (CC0 — gobkit.com)
 * ==========================================================================
 * كل قفص فيه أسرة: ذكر وأنثى وشبل وطفل، بنفس الموديل بمقاسات مختلفة.
 * الأداء: الحركة (mixer) بتشتغل للحيوانات القريبة من الكاميرا بس،
 * والبعيدة بتفضل واقفة من غير حسابات.
 * ========================================================================== */

const MODEL_DIR = './models/';

/* ارتفاع كل نوع بالوحدات (القفص 180) — بيتحسب منه مقاس الموديل */
const SIZE = {
    GIRAFFE: 26, ZEBRA: 18, RHINO: 20, HIPPO: 18, GAZELLE: 14, IMPALA: 14,
    WILDEBEEST: 18, WARTHOG: 12, MOOSE: 22, TAPIR: 15, HORSE: 20, DEER: 16,
    COW: 17, SHEEP: 12, PIG: 11, CAPYBARA: 9, SQUIRREL: 6, OSTRICH: 20,
    LION: 14, CHEETAH: 12, LEOPARD: 12, JAGUAR: 12, HYENA: 12, LYNX: 9,
    FOX: 8, WOLF: 12, BEAR: 17, ANACONDA: 7, LIZARD: 5, KESTREL: 6,
    HAMMERHEAD: 9, DUGONG: 12, LIONFISH: 6, PARROTFISH: 7, CLOWNFISH: 4,
    BUTTERFLYFISH: 4,
};

const ACTIVE_RADIUS = 340;   /* جوه الدايرة دي الحيوان بيتحرك ويتنفّس */
const REACT_RADIUS = 52;     /* قرب كده بيبص على الزائر */

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export function createFarm() {
    const pens = [];
    const models = new Map();
    const animals = [];
    let group = null;
    let clock = 0;

    /* ------------------------------ تحميل ------------------------------ */

    function loadOne(key, file) {
        return new Promise((resolve) => {
            new GLTFLoader().load(
                `${MODEL_DIR}${file}.glb`,
                (gltf) => {
                    const box = new THREE.Box3().setFromObject(gltf.scene);
                    const size = box.getSize(new THREE.Vector3());
                    const ref = Math.max(size.y, size.x, size.z, 0.0001);
                    gltf.scene.traverse((o) => {
                        if (o.isMesh || o.isSkinnedMesh) {
                            o.castShadow = true;
                            o.receiveShadow = true;
                            o.frustumCulled = true;
                        }
                    });
                    models.set(key, {
                        scene: gltf.scene,
                        clips: gltf.animations || [],
                        scale: ((SIZE[key] || 12) * 1.3) / ref,
                    });
                    resolve(true);
                },
                undefined,
                () => resolve(false),
            );
        });
    }

    /* ------------------------------ الأسر ------------------------------ */

    function family(cx, cz, zone, species) {
        pens.push({ cx, cz, zone, species });
    }

    function buildAnimals() {
        pens.forEach((pen) => {
            const model = models.get(pen.species.en);
            if (!model) return;
            const marine = pen.zone === 'marine';
            const baseY = marine ? 2.2 : 0.1;
            const half = 62;

            /* الأسرة بتتجمع حوالين نقطة واحدة جوه القفص */
            const fx = pen.cx + (Math.random() - 0.5) * 40;
            const fz = pen.cz + (Math.random() - 0.5) * 40;
            /* كل فرد بيفضل مختلف شوية في المقاس والوقفة، عشان الأسرة
               تبان أسرة مش أربع نسخ من نفس الحيوان */
            const members = [
                { k: 1, dx: -22, dz: -8 },
                { k: 0.86, dx: 22, dz: 6 },
                { k: 0.55, dx: -6, dz: 24 },
                { k: 0.34, dx: 20, dz: -22 },
            ].map((m) => ({
                k: m.k * (0.93 + Math.random() * 0.14),
                dx: m.dx + (Math.random() - 0.5) * 18,
                dz: m.dz + (Math.random() - 0.5) * 18,
            }));

            members.forEach((m) => {
                const obj = cloneSkinned(model.scene);
                obj.scale.setScalar(model.scale * m.k);
                const x = Math.min(pen.cx + half, Math.max(pen.cx - half, fx + m.dx));
                const z = Math.min(pen.cz + half, Math.max(pen.cz - half, fz + m.dz));
                obj.position.set(x, baseY, z);
                obj.rotation.y = Math.random() * Math.PI * 2;
                group.add(obj);

                const mixer = new THREE.AnimationMixer(obj);
                const actions = {};
                model.clips.forEach((clip) => {
                    const name = (clip.name || '').toLowerCase();
                    const action = mixer.clipAction(clip);
                    action.enabled = true;
                    actions[name] = action;
                });
                const idle = actions.idle || Object.values(actions)[0];
                const walk = actions.walk || idle;
                if (idle) {
                    idle.play();
                    idle.setEffectiveWeight(1);
                }
                if (walk && walk !== idle) {
                    walk.play();
                    walk.setEffectiveWeight(0);
                }

                animals.push({
                    obj,
                    mixer,
                    idle,
                    walk,
                    baseY,
                    pen,
                    speed: (marine ? 3.5 : 5) * m.k,
                    home: new THREE.Vector3(x, baseY, z),
                    target: new THREE.Vector3(x, baseY, z),
                    state: 'idle',
                    timer: Math.random() * 4,
                    walkWeight: 0,
                    yaw: obj.rotation.y,
                });
            });
        });
    }

    /* ------------------------------ السلوك ------------------------------ */

    function pickTarget(a) {
        const half = 58;
        a.target.set(
            a.pen.cx + (Math.random() - 0.5) * half * 2,
            a.baseY,
            a.pen.cz + (Math.random() - 0.5) * half * 2,
        );
        a.state = 'walk';
        a.timer = 3 + Math.random() * 4;
    }

    function update(dt, focus) {
        clock += dt;
        animals.forEach((a) => {
            const d = a.obj.position.distanceTo(focus);

            /* البعيد: مفيش حسابات */
            if (d > ACTIVE_RADIUS) {
                if (a.mixer) a.mixer.timeScale = 0;
                return;
            }
            if (a.mixer) a.mixer.timeScale = 1;

            /* قرب الزائر: يبص عليه ويقف */
            if (d < REACT_RADIUS) {
                const ang = Math.atan2(focus.x - a.obj.position.x, focus.z - a.obj.position.z);
                a.yaw = angleLerp(a.yaw, ang, Math.min(1, dt * 2.4));
                a.obj.rotation.y = a.yaw;
                a.state = 'idle';
                a.timer = 2.5;
                a.walkWeight += (0 - a.walkWeight) * Math.min(1, dt * 5);
            } else {
                a.timer -= dt;
                if (a.timer <= 0) {
                    if (a.state === 'idle') pickTarget(a);
                    else {
                        a.state = 'idle';
                        a.timer = 2 + Math.random() * 5;
                    }
                }
                if (a.state === 'walk') {
                    _v.subVectors(a.target, a.obj.position);
                    _v.y = 0;
                    const len = _v.length();
                    if (len < 3) {
                        a.state = 'idle';
                        a.timer = 2 + Math.random() * 4;
                    } else {
                        _v.divideScalar(len);
                        a.obj.position.addScaledVector(_v, a.speed * dt);
                        const ang = Math.atan2(_v.x, _v.z);
                        a.yaw = angleLerp(a.yaw, ang, Math.min(1, dt * 3));
                        a.obj.rotation.y = a.yaw;
                    }
                }
                a.walkWeight += ((a.state === 'walk' ? 1 : 0) - a.walkWeight) * Math.min(1, dt * 5);
            }

            /* تبديل ناعم بين الوقوف والمشي */
            if (a.idle) a.idle.setEffectiveWeight(1 - a.walkWeight);
            if (a.walk && a.walk !== a.idle) a.walk.setEffectiveWeight(a.walkWeight);

            a.mixer.update(dt);
        });
    }

    function angleLerp(a, b, t) {
        let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        return a + diff * t;
    }

    /* ------------------------------ التشغيل ------------------------------ */

    async function finish(parent) {
        group = new THREE.Group();
        group.name = 'animals';
        parent.add(group);

        const keys = [...new Set(pens.map((p) => p.species.en))];
        await Promise.all(keys.map((key) => {
            const pen = pens.find((p) => p.species.en === key);
            return loadOne(key, pen.species.file);
        }));
        buildAnimals();
        return { loaded: models.size, species: keys.length, animals: animals.length };
    }

    return { family, finish, update, count: () => animals.length };
}
