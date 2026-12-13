import * as THREE from 'three';

/* ==========================================================================
 * سكان الأقفاص: كل قفص فيه أسرة كاملة — أب وأم وشبل وطفل صغير
 * ==========================================================================
 * كل الحيوانات بتترسم من نفس الأشكال الأساسية (مكعب، كورة، مخروط) وبتتحط
 * في InstancedMesh واحد لكل نوع قطعة، فالـ100 حيوان بيكلفوا كام draw call.
 * ========================================================================== */

/* مقاسات وألوان كل نوع. القياسات بالوحدات اللي القفص 150 منها. */
const SPECIES = {
    /* ------------------------------ عادية ------------------------------ */
    GIRAFFE: { len: 9, hgt: 5.5, wid: 4.4, legH: 8, neck: 9, neckTilt: 0.28, head: 2.6, body: '#c9a05a', belly: '#e2c68e', leg: '#b08a4c', horn: true },
    ZEBRA: { len: 9, hgt: 5, wid: 4.2, legH: 4.6, neck: 3.4, neckTilt: 0.5, head: 2.4, body: '#e9e5dc', belly: '#f6f3ec', leg: '#3a3a3a', mane: true },
    ELEPHANT: { len: 12, hgt: 7, wid: 6.4, legH: 4.6, neck: 1.6, neckTilt: 0.2, head: 4, body: '#8a8f96', belly: '#9aa0a7', leg: '#7d828a', trunk: true, earBig: true },
    GAZELLE: { len: 7, hgt: 3.6, wid: 3.2, legH: 4.4, neck: 2.6, neckTilt: 0.55, head: 1.9, body: '#c49a6c', belly: '#e0c39a', leg: '#a67f52', horn: true },
    CAMEL: { len: 9.5, hgt: 4.6, wid: 4, legH: 6, neck: 3.4, neckTilt: 0.6, head: 2.2, body: '#b98d54', belly: '#d0a970', leg: '#a07a48', hump: true },
    OSTRICH: { len: 6, hgt: 4.2, wid: 3.4, legH: 7, neck: 5, neckTilt: 0.15, head: 1.6, body: '#3a3230', belly: '#57504c', leg: '#c9a978', bird: true },
    RHINO: { len: 11, hgt: 5.4, wid: 5.4, legH: 3.6, neck: 1.6, neckTilt: 0.15, head: 3.4, body: '#9a9a95', belly: '#a9a9a4', leg: '#8b8b86', horn: true },
    ANTELOPE: { len: 7.5, hgt: 3.8, wid: 3.2, legH: 4.8, neck: 3, neckTilt: 0.5, head: 1.9, body: '#a97f52', belly: '#c9a479', leg: '#8d6842', horn: true },
    KANGAROO: { len: 6, hgt: 4.4, wid: 3.2, legH: 3.4, neck: 2, neckTilt: 0.7, head: 1.9, body: '#a8763f', belly: '#c99a63', leg: '#8d6234' },
    BISON: { len: 11, hgt: 5.6, wid: 5.6, legH: 3.4, neck: 2, neckTilt: 0.25, head: 3.2, body: '#5c4a38', belly: '#6d5945', leg: '#4b3c2d', mane: true },

    /* ------------------------------ مفترسة ------------------------------ */
    LION: { len: 9, hgt: 4.6, wid: 4.4, legH: 4.2, neck: 2, neckTilt: 0.35, head: 2.8, body: '#c99a52', belly: '#ddb277', leg: '#b8894a', mane: true },
    TIGER: { len: 9.5, hgt: 4.4, wid: 4.2, legH: 4, neck: 2.2, neckTilt: 0.3, head: 2.6, body: '#d98a3a', belly: '#f0dcc0', leg: '#c47a30' },
    CHEETAH: { len: 8.5, hgt: 3.8, wid: 3.4, legH: 4.6, neck: 2.4, neckTilt: 0.35, head: 2.2, body: '#d9b26a', belly: '#f0e2c4', leg: '#c9a25c' },
    HYENA: { len: 8, hgt: 4, wid: 3.8, legH: 3.6, neck: 2.4, neckTilt: 0.4, head: 2.4, body: '#9a8b6a', belly: '#b3a684', leg: '#877a5c' },
    WOLF: { len: 7.5, hgt: 3.8, wid: 3.2, legH: 3.8, neck: 2.2, neckTilt: 0.35, head: 2.2, body: '#8a8f94', belly: '#a8adb2', leg: '#767b80' },
    BEAR: { len: 10, hgt: 6, wid: 6, legH: 2.8, neck: 1.6, neckTilt: 0.25, head: 3, body: '#6b4a2f', belly: '#7d5838', leg: '#5c3f28' },
    CROCODILE: { len: 13, hgt: 2.6, wid: 4, legH: 1.4, neck: 2, neckTilt: 0.05, head: 3.4, body: '#4a6b4a', belly: '#5f805f', leg: '#3d5a3d', longSnout: true },
    JAGUAR: { len: 8.5, hgt: 4, wid: 3.8, legH: 4, neck: 2.2, neckTilt: 0.35, head: 2.5, body: '#c9a04a', belly: '#e6cf9a', leg: '#b38c3e' },
    LYNX: { len: 6.5, hgt: 3.4, wid: 3, legH: 3.6, neck: 1.8, neckTilt: 0.35, head: 2.2, body: '#b98f5a', belly: '#d3ad7a', leg: '#a37c4a' },
    COBRA: { len: 5, hgt: 2.2, wid: 3.4, legH: 0, neck: 3.4, neckTilt: -0.15, head: 1.9, body: '#6f6a2f', belly: '#9a9440', leg: '#6f6a2f', noLegs: true, hood: true },

    /* ------------------------------ بحرية ------------------------------ */
    DOLPHIN: { fish: true, len: 9, hgt: 3, wid: 3, body: '#6b8fa8', belly: '#a8c0d0', fin: true },
    SHARK: { fish: true, len: 11, hgt: 3.2, wid: 3.2, body: '#6f7d84', belly: '#9aa6ac', fin: true, bigFin: true },
    SEAL: { fish: true, len: 7, hgt: 2.8, wid: 2.8, body: '#7a6a58', belly: '#9a8a76', fin: false },
    'SEA TURTLE': { fish: true, len: 6, hgt: 2, wid: 5, body: '#5f7a4a', belly: '#8a9a6a', fin: false, flat: true },
    OCTOPUS: { fish: true, len: 5, hgt: 3.4, wid: 5, body: '#a05a6a', belly: '#c08090', fin: false, round: true },

    /* ------------------------------ زيادة الأنواع ------------------------------ */
    DEER: { len: 8, hgt: 4, wid: 3.4, legH: 5, neck: 2.8, neckTilt: 0.5, head: 2, body: '#a97f52', belly: '#c9a479', leg: '#8d6842', horn: true },
    MOOSE: { len: 11, hgt: 6, wid: 5.4, legH: 6, neck: 2.4, neckTilt: 0.3, head: 3, body: '#5a4632', belly: '#6b5540', leg: '#4a3826', horn: true },
    HIPPO: { len: 11, hgt: 5, wid: 6.4, legH: 2.4, neck: 1.4, neckTilt: 0.15, head: 3.6, body: '#7d7a78', belly: '#8f8c8a', leg: '#6e6b69' },
    WARTHOG: { len: 6.5, hgt: 3.4, wid: 3.4, legH: 3, neck: 1.8, neckTilt: 0.3, head: 2.2, body: '#8a7355', belly: '#a08a6a', leg: '#75604a' },
    LLAMA: { len: 7.5, hgt: 4, wid: 3.4, legH: 5.4, neck: 4.4, neckTilt: 0.22, head: 2.1, body: '#d9c9a8', belly: '#efe4cc', leg: '#c2b090' },
    ALPACA: { len: 6.5, hgt: 3.6, wid: 3.2, legH: 4, neck: 3.4, neckTilt: 0.25, head: 1.9, body: '#e6dcc4', belly: '#f4ecdc', leg: '#cfc4a8' },
    TAPIR: { len: 8, hgt: 4.2, wid: 3.8, legH: 4, neck: 2, neckTilt: 0.3, head: 2.4, body: '#4a4a4a', belly: '#5e5e5e', leg: '#3a3a3a', longSnout: true },
    OKAPI: { len: 8, hgt: 4.2, wid: 3.6, legH: 5, neck: 3, neckTilt: 0.35, head: 2.2, body: '#6b4a3a', belly: '#8a6450', leg: '#e0d6c4' },
    IBEX: { len: 7, hgt: 3.8, wid: 3.2, legH: 4.4, neck: 2.4, neckTilt: 0.4, head: 2, body: '#9a8a6a', belly: '#b3a488', leg: '#877a5c', horn: true },
    ORYX: { len: 7.5, hgt: 3.8, wid: 3.2, legH: 4.6, neck: 2.6, neckTilt: 0.45, head: 2, body: '#e0dcd0', belly: '#f0ede6', leg: '#c9c4b6', horn: true },
    BUFFALO: { len: 11, hgt: 5.4, wid: 5.6, legH: 3.2, neck: 2, neckTilt: 0.25, head: 3.2, body: '#3f3a33', belly: '#4e4840', leg: '#332f29', mane: true },
    LEOPARD: { len: 8.5, hgt: 4, wid: 3.8, legH: 4, neck: 2.2, neckTilt: 0.3, head: 2.4, body: '#d9a94a', belly: '#f0e0c0', leg: '#c49a3e' },
    PANTHER: { len: 9, hgt: 4.2, wid: 4, legH: 4, neck: 2.2, neckTilt: 0.32, head: 2.5, body: '#2f2f33', belly: '#3d3d42', leg: '#26262a' },
    JACKAL: { len: 7, hgt: 3.6, wid: 3.2, legH: 3.6, neck: 2, neckTilt: 0.35, head: 2.1, body: '#a89468', belly: '#c0ad80', leg: '#8f7d55' },
    FOX: { len: 6, hgt: 3.2, wid: 2.8, legH: 2.8, neck: 1.8, neckTilt: 0.35, head: 2, body: '#c96a2f', belly: '#e8e0d0', leg: '#a85526' },
    WHALE: { fish: true, len: 17, hgt: 5.5, wid: 5.5, body: '#4a5a6a', belly: '#8fa0b0', fin: true },
    WALRUS: { fish: true, len: 10, hgt: 4.4, wid: 4.6, body: '#7a6a58', belly: '#9a8a76', fin: false },
    'SEA LION': { fish: true, len: 8, hgt: 3.2, wid: 3.2, body: '#6a5a48', belly: '#8a7a66', fin: false },
    PENGUIN: { fish: true, len: 5, hgt: 4.2, wid: 3.4, body: '#2a2f36', belly: '#e8e4dc', fin: false },
    'MANTA RAY': { fish: true, len: 8, hgt: 1.4, wid: 11, body: '#4a4a52', belly: '#6a6a74', fin: false, flat: true },
    JELLYFISH: { fish: true, len: 4, hgt: 4, wid: 4, body: '#c07a9a', belly: '#e0a0bc', fin: false, round: true },
    STARFISH: { fish: true, len: 5, hgt: 1.2, wid: 5, body: '#c9704a', belly: '#e0906a', fin: false, flat: true },
    CRAB: { fish: true, len: 6, hgt: 1.8, wid: 7, body: '#b54a3a', belly: '#d06a58', fin: false, flat: true },
    PUFFERFISH: { fish: true, len: 4, hgt: 4, wid: 4, body: '#c9a03a', belly: '#e0c070', fin: false, round: true },
};

const DEFAULT = SPECIES.GAZELLE;

/* الحيوانات مكبّرة عن مقاسها الحقيقي شوية عشان تبان من بعيد */
const WORLD_SCALE = 2.15;

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
const coneGeo = new THREE.ConeGeometry(0.5, 1, 8);

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

function matrix(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    _e.set(rx, ry, rz, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    return new THREE.Matrix4().compose(_p, _q, _s);
}

class Bucket {
    constructor(geo) {
        this.geo = geo;
        this.items = [];
    }
    add(m, color) {
        this.items.push([m, new THREE.Color(color)]);
    }
    build(parent) {
        if (!this.items.length) return null;
        const mesh = new THREE.InstancedMesh(
            this.geo,
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.03 }),
            this.items.length,
        );
        this.items.forEach(([m, c], i) => {
            mesh.setMatrixAt(i, m);
            mesh.setColorAt(i, c);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }
}

export function createFarm() {
    const boxes = new Bucket(boxGeo);
    const spheres = new Bucket(sphereGeo);
    const cones = new Bucket(coneGeo);
    let total = 0;

    /* حيوان واحد: الجسم والراس والرقبة والرجلين والذيل */
    function animal(spec, x, y, z, ry, scale) {
        const s = spec;
        const k = scale * WORLD_SCALE;
        const len = s.len * k;
        const hgt = s.hgt * k;
        const wid = s.wid * k;
        const legH = s.legH * k;
        const bodyY = y + legH + hgt / 2;
        const dirX = Math.sin(ry);
        const dirZ = Math.cos(ry);

        /* الجسم */
        if (s.fish) {
            spheres.add(matrix(x, y + (s.hgt * k) / 2, z, len, hgt, wid, ry), s.body);
            /* زعنفة الذيل */
            cones.add(matrix(x - dirX * len * 0.55, y + (s.hgt * k) / 2, z - dirZ * len * 0.55, wid * 0.9, len * 0.5, wid * 0.5, ry, Math.PI / 2, 0), s.belly);
            if (s.fin) {
                cones.add(matrix(x, y + hgt * 0.95, z, wid * 0.5, hgt * 1.1, wid * 0.4, ry), s.belly);
            }
            return;
        }

        boxes.add(matrix(x, bodyY, z, wid, hgt, len, ry), s.body);
        /* بطن أفتح */
        boxes.add(matrix(x, bodyY - hgt * 0.28, z, wid * 0.94, hgt * 0.34, len * 0.96, ry), s.belly);

        if (s.hump) spheres.add(matrix(x, bodyY + hgt * 0.5, z, wid * 0.9, hgt * 0.9, len * 0.5, ry), s.body);
        if (s.mane) boxes.add(matrix(x, bodyY + hgt * 0.42, z, wid * 0.5, hgt * 0.4, len * 0.7, ry), s.leg);

        /* الرقبة والراس */
        const neckLen = (s.neck || 2) * k;
        const neckX = x + dirX * (len * 0.42);
        const neckZ = z + dirZ * (len * 0.42);
        const tilt = s.neckTilt ?? 0.4;
        boxes.add(matrix(neckX + dirX * neckLen * 0.16, bodyY + hgt * 0.4 + neckLen * 0.42, neckZ + dirZ * neckLen * 0.16, wid * 0.42, neckLen, wid * 0.42, ry, tilt, 0), s.body);

        const headY = bodyY + hgt * 0.4 + neckLen * 0.92;
        const headX = neckX + dirX * neckLen * 0.42;
        const headZ = neckZ + dirZ * neckLen * 0.42;
        const hd = (s.head || 2) * k;
        boxes.add(matrix(headX, headY, headZ, hd * 0.95, hd * 0.85, hd * (s.longSnout ? 1.8 : 1.15), ry), s.body);
        if (s.longSnout) boxes.add(matrix(headX + dirX * hd * 0.9, headY - hd * 0.1, headZ + dirZ * hd * 0.9, hd * 0.5, hd * 0.4, hd * 1.2, ry), s.body);

        if (s.trunk) {
            boxes.add(matrix(headX + dirX * hd * 0.7, headY - hd * 0.9, headZ + dirZ * hd * 0.7, hd * 0.34, hd * 1.6, hd * 0.34, ry), s.leg);
        }
        if (s.earBig) {
            boxes.add(matrix(headX, headY, headZ, hd * 2.1, hd * 1.2, hd * 0.3, ry), s.leg);
        } else {
            [-1, 1].forEach((side) => {
                boxes.add(matrix(headX - dirZ * side * hd * 0.4, headY + hd * 0.45, headZ + dirX * side * hd * 0.4, hd * 0.22, hd * 0.35, hd * 0.16, ry), s.leg);
            });
        }
        if (s.horn) {
            cones.add(matrix(headX + dirX * hd * 0.45, headY + hd * 0.75, headZ + dirZ * hd * 0.45, hd * 0.2, hd * 0.8, hd * 0.2, ry), '#e8e0cc');
        }
        if (s.hood) {
            boxes.add(matrix(headX - dirX * hd * 0.3, headY - hd * 0.4, headZ - dirZ * hd * 0.3, hd * 1.9, hd * 0.25, hd * 1.6, ry), s.belly);
        }

        /* الرجلين */
        if (!s.noLegs) {
            const pairs = s.bird ? 1 : 2;
            for (let i = 0; i < pairs; i += 1) {
                const off = (i === 0 ? 1 : -1) * len * 0.28;
                [-1, 1].forEach((side) => {
                    const lx = x + dirX * off - dirZ * side * wid * 0.34;
                    const lz = z + dirZ * off + dirX * side * wid * 0.34;
                    boxes.add(matrix(lx, y + legH / 2, lz, wid * 0.2, legH, wid * 0.2, ry), s.leg);
                });
            }
        }

        /* الذيل */
        boxes.add(matrix(x - dirX * len * 0.52, bodyY + hgt * 0.1, z - dirZ * len * 0.52, wid * 0.12, hgt * 0.25, len * 0.3, ry, 0.5, 0), s.leg);
    }

    /* أسرة كاملة في القفص: أب وأم وشبل وطفل */
    function family(cx, cz, zone, species) {
        const spec = SPECIES[species] || DEFAULT;
        const marine = zone === 'marine';
        const baseY = marine ? 1.6 : 0.12;
        const spread = 34;

        /* الأربعة بيتجمعوا حوالين نقطة واحدة جوه القفص */
        const fx = cx + (Math.random() - 0.5) * 46;
        const fz = cz + (Math.random() - 0.5) * 46;
        const members = [
            { scale: 1, dx: -spread * 0.55, dz: -spread * 0.2 },
            { scale: 0.88, dx: spread * 0.5, dz: spread * 0.1 },
            { scale: 0.55, dx: -spread * 0.1, dz: spread * 0.55 },
            { scale: 0.36, dx: spread * 0.55, dz: -spread * 0.5 },
        ];
        members.forEach((m) => {
            const ry = Math.random() * Math.PI * 2;
            const jitter = (Math.random() - 0.5) * 8;
            animal(spec, fx + m.dx + jitter, baseY, fz + m.dz + jitter, ry, m.scale);
            total += 1;
        });
    }

    function finish(parent) {
        boxes.build(parent);
        spheres.build(parent);
        cones.build(parent);
    }

    return { family, finish, count: () => total };
}
