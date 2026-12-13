import * as THREE from 'three';

/* ==========================================================================
 * السما والإضاءة — كل حاجة متوصلة بساعة واحدة (time of day)
 * ==========================================================================
 * time: 0 = نص الليل، 0.25 = الشروق، 0.5 = الضهر، 0.75 = الغروب.
 * الدالة setTime بتظبط: لون السما، الشمس وقوتها، الضباب، الإضاءة المحيطة.
 * ========================================================================== */

const VERT = `
varying vec3 vDir;
void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = `
varying vec3 vDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform float uSunGlow;
uniform float uStars;

float hash(vec3 p) {
    return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
}

void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, -1.0, 1.0);
    float t = pow(clamp(h * 1.15 + 0.08, 0.0, 1.0), 0.55);
    vec3 col = mix(uHorizon, uZenith, t);

    /* توهج حوالين الشمس */
    float sd = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sd, 8.0) * 0.55 * uSunGlow;
    col += uSunColor * pow(sd, 90.0) * 1.2 * uSunGlow;

    /* نجوم بالليل */
    if (uStars > 0.01 && h > 0.02) {
        vec3 cell = floor(d * 320.0);
        float s = hash(cell);
        float star = step(0.9975, s) * uStars * smoothstep(0.02, 0.25, h);
        col += vec3(star);
    }

    gl_FragColor = vec4(col, 1.0);
}
`;

export function createSky({ scene, sun, fill, hemi, ambient, renderer }) {
    const uniforms = {
        uZenith: { value: new THREE.Color('#1d3f66') },
        uHorizon: { value: new THREE.Color('#c9d8e6') },
        uSunColor: { value: new THREE.Color('#fff1d0') },
        uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
        uSunGlow: { value: 1 },
        uStars: { value: 0 },
    };

    const dome = new THREE.Mesh(
        new THREE.SphereGeometry(7000, 32, 24),
        new THREE.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: FRAG,
            uniforms,
            side: THREE.BackSide,
            depthWrite: false,
            fog: false,
        }),
    );
    dome.frustumCulled = false;
    scene.add(dome);

    /* ألوان الفترات المختلفة */
    const NIGHT = {
        zenith: new THREE.Color('#05070d'),
        horizon: new THREE.Color('#141d2b'),
        sun: new THREE.Color('#9fb6d6'),
        fog: new THREE.Color('#0d141d'),
        hemiSky: new THREE.Color('#2a3b52'),
        hemiGround: new THREE.Color('#0a0c10'),
        ambient: 0.16,
        hemi: 0.5,
        sunI: 0.25,
        exposure: 1.15,
    };
    const DAWN = {
        zenith: new THREE.Color('#243a5e'),
        horizon: new THREE.Color('#f0a878'),
        sun: new THREE.Color('#ffb877'),
        fog: new THREE.Color('#c99f8a'),
        hemiSky: new THREE.Color('#b5a3a0'),
        hemiGround: new THREE.Color('#2a2118'),
        ambient: 0.3,
        hemi: 0.95,
        sunI: 1.5,
        exposure: 1.1,
    };
    const DAY = {
        zenith: new THREE.Color('#27629c'),
        horizon: new THREE.Color('#a9c7de'),
        sun: new THREE.Color('#fff1cf'),
        fog: new THREE.Color('#adc6da'),
        hemiSky: new THREE.Color('#bcd2e6'),
        hemiGround: new THREE.Color('#3d4a35'),
        ambient: 0.22,
        hemi: 0.95,
        sunI: 3.1,
        exposure: 1.05,
    };

    const tmp = new THREE.Color();
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (t) => t * t * (3 - 2 * t);

    function mixPalette(a, b, t, out) {
        out.zenith.copy(a.zenith).lerp(b.zenith, t);
        out.horizon.copy(a.horizon).lerp(b.horizon, t);
        out.sun.copy(a.sun).lerp(b.sun, t);
        out.fog.copy(a.fog).lerp(b.fog, t);
        out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, t);
        out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, t);
        out.ambient = lerp(a.ambient, b.ambient, t);
        out.hemi = lerp(a.hemi, b.hemi, t);
        out.sunI = lerp(a.sunI, b.sunI, t);
        out.exposure = lerp(a.exposure, b.exposure, t);
        return out;
    }

    const state = { zenith: new THREE.Color(), horizon: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color(), hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), ambient: 0, hemi: 0, sunI: 0, exposure: 1 };

    /* مكان الشمس في السما */
    const sunDir = new THREE.Vector3();
    const sunOffset = new THREE.Vector3();

    function setTime(time) {
        const t = ((time % 1) + 1) % 1;
        /* ارتفاع الشمس: -1 تحت الأرض، 1 في الضهر */
        const elev = Math.sin((t - 0.25) * Math.PI * 2);
        const azim = (t - 0.25) * Math.PI * 2;

        /* تدرج بين ليل وشروق ونهار */
        const dayness = smooth(THREE.MathUtils.clamp((elev + 0.08) / 0.55, 0, 1));
        const warm = smooth(THREE.MathUtils.clamp(1 - Math.abs(elev) / 0.35, 0, 1));
        mixPalette(NIGHT, DAWN, warm, state);
        mixPalette(state, DAY, dayness * (1 - warm * 0.65), state);

        uniforms.uZenith.value.copy(state.zenith);
        uniforms.uHorizon.value.copy(state.horizon);
        uniforms.uSunColor.value.copy(state.sun);
        uniforms.uStars.value = 1 - dayness;

        sunDir.set(Math.cos(azim) * 0.55, Math.max(elev, -0.35), Math.sin(azim) * 0.75).normalize();
        uniforms.uSunDir.value.copy(sunDir);
        uniforms.uSunGlow.value = THREE.MathUtils.clamp((elev + 0.15) * 2.2, 0, 1);

        sun.intensity = state.sunI;
        sun.color.copy(state.sun);
        fill.intensity = 0.18 + 0.4 * dayness;
        hemi.color.copy(state.hemiSky);
        hemi.groundColor.copy(state.hemiGround);
        hemi.intensity = state.hemi;
        ambient.intensity = state.ambient;

        scene.fog.color.copy(state.fog);
        scene.background = null;
        renderer.toneMappingExposure = state.exposure;

        return { elev, dayness, sunDir: sunDir.clone() };
    }

    /* الشمس بتفضل مربوطة بنقطة الكاميرا في main.js؛ هنا بس اتجاهها */
    function applySunPosition(target) {
        sunOffset.copy(sunDir).multiplyScalar(120);
        sun.position.set(target.x + sunOffset.x, Math.max(6, sunOffset.y * 1.6), target.z + sunOffset.z);
        sun.target.position.copy(target);
        sun.target.updateMatrixWorld();
    }

    return { setTime, applySunPosition, uniforms };
}
