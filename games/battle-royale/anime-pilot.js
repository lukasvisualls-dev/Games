(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // three-shim.js
  var THREE2, AnimationMixer, LoopOnce, LoopRepeat, Bone, Group, BackSide, Color, Material, Mesh, MathUtils, PerspectiveCamera, ShaderMaterial, SkinnedMesh, Texture, TextureLoader, UniformsLib, UniformsUtils, Vector2, Vector3, Quaternion, Matrix4, Object3D, sRGBEncoding;
  var init_three_shim = __esm({
    "three-shim.js"() {
      THREE2 = window.THREE;
      ({ AnimationMixer, LoopOnce, LoopRepeat, Bone, Group, BackSide, Color, Material, Mesh, MathUtils, PerspectiveCamera, ShaderMaterial, SkinnedMesh, Texture, TextureLoader, UniformsLib, UniformsUtils, Vector2, Vector3, Quaternion, Matrix4, Object3D, sRGBEncoding } = THREE2);
    }
  });

  // upstream/models/gaits.ts
  var GAITS;
  var init_gaits = __esm({
    "upstream/models/gaits.ts"() {
      GAITS = [
        {
          name: "Stroll_Loop",
          speed: 0.75,
          cycle: 1.24,
          stay: 0.57,
          ahead: 0.31,
          sit: 0.016,
          bounce: 0.011,
          low: 0.035,
          roll: [[0, -11], [0.12, -3.5], [0.23, 0], [0.38, 1.2], [0.5, 4], [0.6, 8]],
          push: 18,
          crease: 30,
          thigh: [0.7, 24],
          knee: [0.38, 63],
          hang: [[0.15, 12], [0.32, 11], [0.6, -5]],
          meet: 0.06,
          leave: [0.04, 0.12],
          land: 0.16,
          fall: 0.2,
          wide: 0.06,
          lean: [1, 0, 1],
          nod: 0.6,
          twist: [3.5, 5],
          sway: 0.022,
          tilt: 2.4,
          slope: 1.2,
          swing: [-13, 8],
          bend: [10, 20],
          off: [18, 18, 14, 2],
          drag: 7,
          droop: -4,
          curl: 0.24
        },
        {
          name: "Walk_Loop",
          speed: 1.45,
          cycle: 0.93,
          stay: 0.55,
          ahead: 0.395,
          sit: 0.022,
          bounce: 0.016,
          low: 0.025,
          roll: [[0, -16], [0.11, -5.5], [0.22, 0], [0.36, 1.2], [0.49, 4.5], [0.6, 10]],
          push: 22,
          crease: 32,
          thigh: [0.7, 28],
          knee: [0.34, 62],
          hang: [[0.15, 16], [0.34, 16], [0.68, -5]],
          meet: 0.034,
          leave: [0.04, 0.12],
          land: 0.16,
          fall: 0.2,
          wide: 0.06,
          lean: [2, 1.5, 1],
          nod: 1.2,
          twist: [6, 8.5],
          sway: 0.021,
          tilt: 3,
          slope: 1.8,
          swing: [-25, 17],
          bend: [11, 34],
          off: [18, 19, 14, -9],
          drag: 13,
          droop: -4,
          curl: 0.25
        },
        {
          name: "Trot_Loop",
          speed: 3,
          cycle: 0.74,
          stay: 0.29,
          ahead: 0.335,
          sit: 0.046,
          bounce: 0.031,
          low: 0.15,
          roll: [[0, -7], [0.14, 0], [0.4, 2], [0.56, 10]],
          push: 25,
          crease: 30,
          thigh: [0.74, 34],
          knee: [0.45, 86],
          hang: [[0.2, 22], [0.4, 22], [0.7, -5]],
          meet: 0.034,
          leave: [0.03, 0.06],
          land: 0.12,
          fall: 0.5,
          wide: 0.056,
          lean: [5, 7, 2],
          nod: 1.8,
          twist: [6, 9],
          sway: 0.016,
          tilt: 4,
          slope: 4,
          swing: [-38, 16],
          bend: [46, 84],
          off: [21, 20, 9, -2],
          drag: 12,
          droop: 8,
          curl: 0.38
        },
        {
          name: "Jog_Loop",
          speed: 4.4,
          cycle: 0.68,
          stay: 0.23,
          ahead: 0.35,
          sit: 0.054,
          bounce: 0.036,
          low: 0.12,
          roll: [[0, -7], [0.15, 0], [0.36, 3], [0.52, 11]],
          push: 26,
          crease: 30,
          thigh: [0.72, 42],
          knee: [0.46, 90],
          hang: [[0.2, 24], [0.46, 24], [0.8, -5]],
          meet: 0.034,
          leave: [0.03, 0.06],
          land: 0.12,
          fall: 0.5,
          wide: 0.055,
          lean: [7, 11, 2],
          nod: 2.2,
          twist: [7, 11],
          sway: 0.013,
          tilt: 4,
          slope: 4,
          swing: [-52, 22],
          bend: [50, 106],
          off: [21, 20, 6, -8],
          drag: 13,
          droop: 15,
          curl: 0.42
        },
        {
          name: "Run_Loop",
          speed: 5.7,
          cycle: 0.63,
          stay: 0.19,
          ahead: 0.35,
          sit: 0.06,
          bounce: 0.034,
          low: 0.1,
          roll: [[0, -3], [0.15, 0], [0.35, 4], [0.52, 13]],
          push: 27,
          crease: 28,
          thigh: [0.72, 54],
          knee: [0.45, 102],
          hang: [[0.2, 24], [0.46, 24], [0.8, -5]],
          meet: 0.034,
          leave: [0.03, 0.06],
          land: 0.12,
          fall: 0.5,
          wide: 0.052,
          lean: [9, 15, 3],
          nod: 2.2,
          twist: [7.5, 12],
          sway: 0.011,
          tilt: 3.8,
          slope: 3.6,
          swing: [-56, 27],
          bend: [56, 108],
          off: [20, 18, 4, -10],
          drag: 12,
          droop: 15,
          curl: 0.44
        },
        {
          name: "Sprint_Loop",
          speed: 7,
          cycle: 0.585,
          stay: 0.165,
          ahead: 0.36,
          sit: 0.066,
          bounce: 0.031,
          low: 0.09,
          roll: [[0, -2], [0.18, 1], [0.36, 6], [0.52, 16]],
          push: 28,
          crease: 25,
          thigh: [0.72, 64],
          knee: [0.44, 104],
          hang: [[0.2, 24], [0.46, 24], [0.8, -5]],
          meet: 0.034,
          leave: [0.03, 0.06],
          land: 0.12,
          fall: 0.5,
          wide: 0.05,
          lean: [12, 20, 4],
          nod: 2,
          twist: [8, 13],
          sway: 9e-3,
          tilt: 3.6,
          slope: 3.2,
          swing: [-60, 36],
          bend: [62, 110],
          off: [19, 17, 3, -11],
          drag: 10,
          droop: 12,
          curl: 0.46
        }
      ];
    }
  });

  // upstream/src/player/knees.ts
  var FLESH, MOST, SHORTEST, Knees;
  var init_knees = __esm({
    "upstream/src/player/knees.ts"() {
      init_three_shim();
      FLESH = 0.046;
      MOST = 0.042;
      SHORTEST = 0.12;
      Knees = class {
        /** `her` has to stand as she was built: straight legs. */
        constructor(her) {
          __publicField(this, "knees", []);
          __publicField(this, "still", new Quaternion());
          __publicField(this, "turn", new Quaternion());
          for (const tag of ["l", "r"]) {
            const find = (name) => {
              const o = her.getObjectByName(name);
              if (o === void 0 || o === null) {
                throw new Error("she has no " + name);
              }
              return o;
            };
            const calf = find("calf_" + tag), middle = find(`knee_${tag}_0`), hollow = find(`knee_${tag}_1`), back = hollow.position.clone(), deep = back.length();
            this.knees.push({ calf, middle, hollow, straight: calf.quaternion.clone().invert(), back: back.multiplyScalar(1 / deep), deep });
          }
        }
        update() {
          for (const k of this.knees) {
            this.turn.copy(k.calf.quaternion).multiply(k.straight);
            if (this.turn.w < 0) {
              this.turn.set(-this.turn.x, -this.turn.y, -this.turn.z, -this.turn.w);
            }
            k.middle.quaternion.copy(this.still).slerp(this.turn, 0.5);
            const out2 = Math.min(MOST, FLESH * 2 * (1 - this.turn.w * this.turn.w));
            k.hollow.position.copy(k.back).multiplyScalar(k.deep + out2);
            k.hollow.quaternion.copy(this.still);
            const half = Math.min(1, this.turn.w), room = half - 1.1 * Math.sqrt(1 - half * half);
            k.hollow.scale.set(1, Math.max(SHORTEST, room), 1);
            k.middle.updateMatrixWorld(true);
          }
        }
      };
    }
  });

  // clay-shim.js
  var textures, assets;
  var init_clay_shim = __esm({
    "clay-shim.js"() {
      textures = {};
      assets = { texture(path) {
        const name = path.split("/").pop();
        return textures[name] ?? (textures[name] = new window.THREE.TextureLoader().load("assets/anime-pilot/textures/" + name));
      } };
    }
  });

  // upstream/src/player/tempo.ts
  var tempo;
  var init_tempo = __esm({
    "upstream/src/player/tempo.ts"() {
      tempo = { every: 0 };
    }
  });

  // upstream/src/player/face.ts
  function along(line, t, out2) {
    const s = Math.min(line.length - 1.0001, t * (line.length - 1)), i = Math.floor(s), f = s - i, b = line[i], c = line[i + 1];
    const a = i > 0 ? line[i - 1] : [2 * b[0] - c[0], 2 * b[1] - c[1]], d = i + 2 < line.length ? line[i + 2] : [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const ease = (p, q2, r, w) => q2 + 0.5 * f * (r - p + f * (2 * p - 5 * q2 + 4 * r - w + f * (3 * (q2 - r) + w - p)));
    return out2.set(ease(a[0], b[0], c[0], d[0]), ease(a[1], b[1], c[1], d[1]));
  }
  function seam(x) {
    return -7.6 + 0.018 * x * x;
  }
  function vec(hex) {
    return "vec3(" + [16, 8, 0].map((s) => ((hex >> s & 255) / 255).toFixed(4)).join(", ") + ")";
  }
  var EYE_X, EYE_Y, LID, LOW, UNDER, TOP, WING, TUFTS, CREASE, BROW, MOUTH, NOSE, HOLLOW, RISE, FALL, FOLD, EAR_Y, RIM, TIP, TUFT, FINE, LONG, EAR, AT_LASH, AT_TUFT, AT_CREASE, AT_BROW, AT_MOUTH, AT_NOSE, AT_HOLLOW, AT_RISE, AT_FALL, AT_FOLD, COUNT, SHUTS, SHUT, OPENS, FIRST_BLINK, FACE, TURNED, SIDE, AHEAD, MIDDLE, Face;
  var init_face = __esm({
    "upstream/src/player/face.ts"() {
      init_three_shim();
      init_tempo();
      EYE_X = 36.8;
      EYE_Y = 1489.2;
      LID = [[-14.8, -2.2], [-14.6, 0], [-13.3, 2], [-10.9, 3.9], [-7.8, 5.6], [-4.2, 7.1], [-0.2, 7.9], [4.3, 8.1], [8.7, 7.5], [13.2, 6.3], [16.8, 4.9], [19.7, 3.5]];
      LOW = [[19.7, 3.5], [18.7, 0.9], [17.9, -1.8], [16.2, -4.6], [14.1, -7.1], [11.4, -9.2], [8.3, -10.6], [4.3, -11.4], [-0.2, -11.8], [-4.6, -11.3], [-8.7, -9.8], [-11.8, -7.7], [-13.9, -4.9], [-14.8, -2.2]];
      UNDER = [[-17.5, -1], [-15.7, 0.5], [-13.6, 2.2], ...LID.slice(3)];
      TOP = [[-17.5, -0.8], [-15.2, 1.7], [-12.9, 4.1], [-10.4, 6.8], [-7.3, 8.9], [-3.3, 10.6], [0.7, 11.6], [5.2, 12.1], [9.6, 12.1], [13.2, 11.6], [16.3, 10.5], [19, 9.3], [22.1, 7.7], [25.9, 5.3]];
      WING = [[25.9, 5.3], [23.3, 3.2], [21.2, 0.7], [19.5, -2.1], [17.9, -4.5], [16.2, -6.1], [17.1, -3.8], [18, -1.6], [18.8, 0.9], [19.7, 3.5]];
      TUFTS = [[[10.1, 11.1], [12.8, 11.6], [14.6, 12.4], [16.1, 13.8]], [[15.4, 9.3], [17.7, 9.7], [19.6, 10.7], [21.4, 12.4]], [[-8.4, 7.2], [-11.8, 5.5], [-14.6, 3.8], [-17.2, 2.4]]];
      CREASE = [[5.6, 14.8], [1.6, 14.7], [-2.9, 14.2], [-6.9, 13.2], [-10.4, 12], [-13.4, 10.4], [-15.6, 8.9]];
      BROW = [[17.9, 1508.8], [21.4, 1510], [25.9, 1511], [30.4, 1511.9], [35.7, 1512.6], [41.1, 1513.1], [46.4, 1513.3], [51.8, 1513.2], [57.1, 1512.7], [60.7, 1512.3]];
      MOUTH = [[2, 1434.2], [4, 1434.5], [6.2, 1434.5], [8.5, 1434.2], [10.9, 1433.5]];
      NOSE = [[0, 1466.6], [-1.4, 1465.7], [-3.2, 1462.9], [-3.8, 1460.7], [-2.2, 1458.7], [-0.7, 1457.6], [0.1, 1458.4], [0.2, 1462.5]];
      HOLLOW = [[3.2, 6.2], [0.6, 6.3], [-1.6, 4.8], [-3.4, 1.6], [-4.4, -1.8], [-4.3, -5.4], [-2.9, -8.7], [-0.5, -11.3], [1.8, -12.3], [4.5, -12.9], [7.1, -14.5], [9.4, -16.5]];
      RISE = [[10.7, -12.1], [8.5, -9.8], [5.7, -7.1], [4.3, -4.8], [4.5, -2.7], [6, -0.3], [7.6, 2.1], [7.4, 4.9], [6.2, 8.5], [4, 12.2], [1.3, 15.6], [-1.8, 18.4]];
      FALL = [[-1.8, 18.4], [-4.5, 17], [-6.8, 14.3], [-8.5, 10.7], [-9.3, 7.1], [-9.2, 3.1], [-8.5, 0]];
      FOLD = [[2.7, 12.5], [1.5, 10.9], [-1.3, 9.9], [-3.8, 11], [-4.7, 13]];
      EAR_Y = 1484.8;
      RIM = 16;
      TIP = 11;
      TUFT = 5;
      FINE = 8;
      LONG = 12;
      EAR = 22;
      AT_LASH = RIM * 2;
      AT_TUFT = AT_LASH + RIM * 2 + TIP;
      AT_CREASE = AT_TUFT + TUFT * 3;
      AT_BROW = AT_CREASE + FINE;
      AT_MOUTH = AT_BROW + LONG;
      AT_NOSE = AT_MOUTH + FINE;
      AT_HOLLOW = AT_NOSE + FINE;
      AT_RISE = AT_HOLLOW + EAR;
      AT_FALL = AT_RISE + EAR;
      AT_FOLD = AT_FALL + LONG;
      COUNT = AT_FOLD + FINE;
      SHUTS = 0.075;
      SHUT = 0.1;
      OPENS = 0.18;
      FIRST_BLINK = 2.2;
      FACE = `
#define LIFT 1.22
#define LESS 1.06
uniform vec2 uCurve[${COUNT}];
/** Way to the viewer across her face, right and up, and how far her lids are closed. */
uniform vec2 uSlant;
uniform float uClosed;
/** How far she is seen from the side: 0 up to 18 degrees, then slowly up to 1 in profile, or -1 from her right. */
uniform float uSide;
/** 1 when she is seen from behind, where nothing of her face may peep past her temples. */
uniform float uBehind;
float gPixel;

float cover(float d) { return clamp(0.5 - d / gPixel, 0.0, 1.0); }
float oval(vec2 p, vec2 size) {
    vec2 q = p / size;
    float k = length(q);
    return k < 0.01 ? -min(size.x, size.y) : k * (k - 1.0) / length(q / size);
}
/** Distance to a closed outline, negative inside. */
float outlined(vec2 p, int from, int count) {
    float d = 1.0e6, s = 1.0;
    vec2 b = uCurve[from + count - 1];
    for (int i = 0; i < count; i++) {
        vec2 a = uCurve[from + i], e = b - a, w = p - a, near = w - e * clamp(dot(w, e) / max(dot(e, e), 1.0e-6), 0.0, 1.0);
        d = min(d, dot(near, near));
        bool above = p.y >= a.y, below = p.y < b.y, left = e.x * w.y > e.y * w.x;
        if ((above && below && left) || (!above && !below && !left)) { s = -s; }
        b = a;
    }
    return s * sqrt(d);
}
/** Distance to a brush line that is wide.x across where it starts and wide.z where it ends. */
float brushed(vec2 p, int from, int count, vec3 wide) {
    float d = 1.0e6;
    for (int i = 0; i < count - 1; i++) {
        vec2 a = uCurve[from + i], e = uCurve[from + i + 1] - a, w = p - a;
        float h = clamp(dot(w, e) / max(dot(e, e), 1.0e-6), 0.0, 1.0), t = (float(i) + h) / float(count - 1);
        d = min(d, length(w - e * h) - 0.5 * mix(mix(wide.x, wide.y, t), mix(wide.y, wide.z, t), t));
    }
    return d;
}

/** A four-pointed glint. */
float star(vec2 p, float size) {
    vec2 a = abs(p) / size;
    return smoothstep(1.0, 0.0, sqrt(a.x) + sqrt(a.y)) + 0.6 * smoothstep(0.34, 0.0, length(a));
}

/** A short stroke that thins out from a to b. */
float lashlet(vec2 p, vec2 a, vec2 b, float wide) {
    vec2 e = b - a, w = p - a;
    float h = clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    return length(w - e * h) - 0.5 * wide * (1.0 - 0.7 * h);
}

/** The coloured part, in flat bands from deep blue under the lid to sky blue at the bottom. d is measured from its middle, right and up as the viewer
    sees it, edge is the distance to its rim, negative inside. */
vec3 irisColor(vec2 d, float edge, float far) {
    float soft = max(0.35, 0.7 * gPixel), xx = d.x * d.x;
    vec3 c = mix(${vec(4412575)}, ${vec(3161996)}, smoothstep(1.0, 8.0, d.y));
    c = mix(c, ${vec(6459362)}, smoothstep(-soft, soft, 0.1 - 0.018 * xx + 0.10 * d.x - d.y));
    c = mix(c, ${vec(9225973)}, smoothstep(-soft, soft, -4.2 - 0.010 * xx - d.y));
    // Paler flecks either side under the pupil.
    c = mix(c, ${vec(12774399)}, 0.85 * smoothstep(soft + 0.2, -soft - 0.2, oval(vec2(abs(d.x) - 5.3, d.y + 5.7), vec2(1.7, 1.0))));
    // Light that came in through the dome gathers across from the viewer, so the bright pool swings the other way round than the lights on top.
    float x = d.x + clamp(uSlant.x, -1.0, 1.0) * 2.4;
    c = mix(c, ${vec(11854589)}, smoothstep(soft + 0.4, -soft - 0.4, max(abs(x) - 3.4 - 0.45 * (-7.6 - d.y), d.y + 7.6)));
    // A dark rim, and a little shade inside it.
    c = mix(c, ${vec(2768006)}, 0.55 * smoothstep(-3.2, -1.0, edge));
    c = mix(c, mix(${vec(1189948)}, ${vec(856624)}, smoothstep(-10.0, -4.0, d.y)), smoothstep(-1.25 - 0.6 * soft, -1.25 + 0.6 * soft, edge));
    // The pupil, a little lighter toward the bottom. On an eye seen from the side it fades.
    vec2 k = d - vec2(0.0, -0.6);
    float hole = oval(k, vec2(2.8, 3.6));
    vec3 deep = mix(${vec(1711932)}, ${vec(3358827)}, smoothstep(1.5, -3.0, k.y) * smoothstep(-0.3, -1.1, hole));
    return mix(c, deep, smoothstep(soft, -soft, hole) * mix(1.0, 0.80, far));
}

vec3 drawEar(vec3 c, vec2 p) {
    // Round the front rim, where the side toward her head begins, its place on the drawing jumps.
    if (abs(p.x) > 20.0 || abs(p.y) > 26.0 || fwidth(p.x) > 9.0 * fwidth(p.y)) { return c; }
    float soft = max(0.35, gPixel), inner = outlined(p, ${AT_RISE}, ${EAR + LONG}), bowl = outlined(p, ${AT_HOLLOW}, ${EAR * 2}), fold = p.x + 1.3;
    c = mix(c, ${vec(15777717)}, 0.85 * smoothstep(soft, -soft, inner) * smoothstep(-8.0, 3.0, p.x));
    c = mix(c, ${vec(14855076)}, smoothstep(soft, -soft, max(inner, 9.9 + 0.18 * fold * fold - p.y)));
    c = mix(c, ${vec(14854048)}, smoothstep(soft, -soft, bowl));
    float line = min(brushed(p, ${AT_RISE}, ${EAR}, vec3(0.5, 1.2, 1.0)), brushed(p, ${AT_HOLLOW}, ${EAR}, vec3(0.6, 1.2, 0.4)));
    line = min(line, min(brushed(p, ${AT_FALL}, ${LONG}, vec3(1.0, 0.9, 0.1)), brushed(p, ${AT_FOLD}, ${FINE}, vec3(0.3, 0.8, 0.2))));
    return mix(c, ${vec(5187104)}, 0.90 * cover(line));
}

vec3 drawFeatures(vec3 skin, vec2 at, out float drawn) {
    vec3 c = pow(max(skin * LIFT, vec3(0.0)), vec3(1.0 / 2.2));
    float pixel = 0.5 * (length(dFdx(at)) + length(dFdy(at))), side = at.x < 0.0 ? -1.0 : 1.0;
    drawn = 0.0;
    // Where the drawing ends her place on it jumps, and everything would smear into that seam.
    if (pixel > 15.0) { return skin; }
    vec2 half_ = vec2(abs(at.x), at.y);
    gPixel = max(pixel, 0.001);
    if (at.x > 200.0) { return pow(drawEar(c, vec2(at.x - 300.0, at.y - ${EAR_Y.toFixed(1)})), vec3(2.2)) / LIFT; }
    if (uBehind >= 1.0 || half_.x > 70.0 || at.y < 1425.0 || at.y > 1522.0) { return skin; }
    // From afar a line keeps the width of a pixel, or her mouth would fade away.
    float least = pixel * 0.9;

    // Beside her nose lies a leaf of shade, on the side away from the light, with a short stroke under it. As she turns it stays on the side that is seen.
    vec2 nose = vec2((at.x - 8.0 * clamp(uSlant.x, 0.0, 0.7)) / (1.0 + 0.8 * min(0.6, abs(uSlant.x))), at.y);
    float clear = 1.0 - smoothstep(1.06, 1.19, abs(uSlant.x));
    c = mix(c, ${vec(15712184)}, 0.95 * clear * smoothstep(0.35 + 0.5 * gPixel, -0.35 - 0.5 * gPixel, outlined(nose, ${AT_NOSE}, ${FINE})));
    c = mix(c, ${vec(5718330)}, 0.90 * clear * cover(lashlet(vec2(at.x - 8.0 * clamp(uSlant.x, 0.0, 0.7), at.y), vec2(-1.4, 1457.7), vec2(-0.2, 1455.0), 0.85)));
    // Her mouth fades between the two strokes.
    c = mix(c, ${vec(15316905)}, 0.45 * smoothstep(1.0, 0.0, length((half_ - vec2(0.0, 1434.0)) / vec2(5.0, 1.2))));
    float mouth = cover(brushed(half_, ${AT_MOUTH}, ${FINE}, max(vec3(0.5, 1.35, 0.9), vec3(least)))) * smoothstep(1.4, 4.6, half_.x) * (1.0 - smoothstep(0.85, 1.15, -side * uSlant.x));
    c = mix(c, mix(${vec(8215120)}, ${vec(4008229)}, smoothstep(3.0, 9.0, half_.x)), mouth);
    float aside = max(0.0, uSide * side), browed = 0.95 * cover(brushed(half_ - vec2(0.0, 3.2 * aside), ${AT_BROW}, ${LONG}, max(vec3(0.9, 3.0, 0.2), vec3(least, least, 0.2))));
    c = mix(c, ${vec(2037783)}, browed);
    drawn = max(mouth, browed);

    vec2 p = vec2(half_.x - ${EYE_X.toFixed(1)}, at.y - ${EYE_Y.toFixed(1)});
    if (abs(p.x) > 34.0 || p.y < -16.0 || p.y > 22.0) { return pow(c, vec3(2.2)) / mix(LIFT, LESS, drawn); }
    // The eye farther from the viewer hides its inner lashes behind the bridge of the nose, and its outer ones reach round the side of her face.
    // On the nearer eye they end sooner until the cheek is pressed back, or her temple would draw them out into a spike.
    float far = smoothstep(0.35, 0.75, -side * uSlant.x), near = smoothstep(0.10, 0.50, side * uSlant.x) * (1.0 - aside);
    vec2 reach = vec2(p.x + (0.45 * near - 0.22 * far) * max(0.0, p.x - 17.0), p.y);
    float opening = outlined(p, 0, ${RIM * 2}), lash = outlined(reach, ${AT_LASH}, ${RIM * 2 + TIP});
    lash = min(lash, min(brushed(reach, ${AT_TUFT}, ${TUFT}, vec3(2.2, 1.4, 0.1)), brushed(reach, ${AT_TUFT + TUFT}, ${TUFT}, vec3(2.8, 1.5, 0.1))));
    lash = min(lash, 1.5 * far + brushed(p, ${AT_TUFT + TUFT * 2}, ${TUFT}, vec3(1.8, 1.4, 0.1)));

    // Toward the nose the white has no line and ends a little softly.
    float loose = 0.5 * smoothstep(-10.0, -14.0, p.x) * smoothstep(1.0, -3.0, p.y);
    float open = clamp(0.5 - opening / (gPixel + loose), 0.0, 1.0) * smoothstep(1.0, 0.86, uClosed);
    // The white is the whitest thing on her: a little blue against the warmth of her skin. Under the lid lies a band of grey shade with a clear edge.
    float brim = 1.4 + 0.10 * p.x - 0.0095 * p.x * p.x - 12.0 * uClosed + 4.4 * aside, soft = max(0.30, 0.7 * gPixel);
    vec3 ball = mix(${vec(16514559)}, ${vec(12171464)}, smoothstep(-soft, soft, p.y - brim));
    float bright = 0.035;
    // The iris lies behind a clear dome, so it drifts toward whoever looks at her. The lights are reflections on the dome: they run across it as the view moves.
    // From the side it narrows to a slim oval, as eyes are drawn in profile.
    float slim = mix(1.0, 0.61 + 0.010 * clamp(p.y, -11.0, 8.0), aside);
    vec2 free = vec2(p.x * side / slim, p.y), deep = free - uSlant * vec2(1.1, 0.9), front = deep - uSlant * vec2(3.2, 2.4);
    float edge = oval(deep - vec2(0.0, 1.4), vec2(10.4, 13.1)), inside = cover(edge);
    ball = mix(ball, irisColor(deep, edge, far), inside); bright *= 1.0 - inside;
    // Darkest right under the lashes. It is what makes the eye look set into her face.
    ball *= mix(vec3(1.0), vec3(0.70, 0.69, 0.76), smoothstep(-3.0, 2.0, p.y) * smoothstep(2.6, 0.0, lash));
    float spark = smoothstep(0.45, -0.45, oval(front - vec2(-6.3, 2.2), vec2(2.25, 1.85)));
    // Smaller ones sit near the rim and slide less, and each flares up from its own direction: that is what makes a wet eye glisten.
    vec2 mid = deep - uSlant * vec2(1.4, 1.0);
    float turn = uSlant.x * 5.2 + uSlant.y * 3.1;
    spark = max(spark, inside * (0.20 + 0.80 * pow(0.5 + 0.5 * sin(turn + 0.6), 2.0)) * smoothstep(0.35, -0.35, length(mid - vec2(5.6, -5.2)) - 1.15));
    spark = max(spark, inside * pow(0.5 + 0.5 * sin(turn * 1.4 + 2.6), 3.0) * smoothstep(0.3, -0.3, length(mid - vec2(-5.8, -4.6)) - 1.1));
    spark = max(spark, inside * pow(0.5 + 0.5 * sin(turn * 1.2 + 4.4), 3.0) * smoothstep(0.3, -0.3, length(mid - vec2(-3.0, -8.4)) - 0.95));
    // And the big one throws a glint when she is seen about 25 degrees from either side.
    float glint = sin(turn * 0.65); glint *= glint;
    spark = max(spark, min(1.0, 1.6 * glint * glint * star(front - vec2(-6.3, 2.2), 9.5)));
    ball = mix(ball, vec3(1.0), spark);
    gBright = max(bright, (0.35 + 0.35 * glint) * spark) * open;
    c = mix(c, ball, open);

    // The lower lid: a fine line, darkest under the iris and faint toward the nose, so that white never runs into skin; and three short lashes outside.
    float rim = 0.75, under = smoothstep(9.0, 5.0, abs(p.x - 0.5));
    float lower = cover(abs(opening - rim * 0.5) - max(rim * 0.5, 0.45 * gPixel)) * smoothstep(0.0, -3.0, p.y) * mix(0.22, 0.80, max(under, 0.7 * smoothstep(0.0, 9.0, p.x)));
    c = mix(c, mix(${vec(13078400)}, ${vec(7295304)}, under), lower * (1.0 - uClosed)); gBright *= 1.0 - lower;
    vec2 w = p - vec2(0.0, 3.0 * aside);
    float ticks = min(lashlet(w, vec2(8.8, -10.8), vec2(10.0, -12.5), 1.35), min(lashlet(w, vec2(11.7, -9.4), vec2(13.5, -10.8), 1.25), lashlet(w, vec2(14.7, -6.9), vec2(16.3, -7.9), 1.1)));
    ticks = cover(ticks) * (1.0 - uClosed) * (1.0 - far);
    c = mix(c, ${vec(2891035)}, ticks);
    c = mix(c, ${vec(6111546)}, 0.90 * cover(brushed(p, ${AT_CREASE}, ${FINE}, max(vec3(0.3, 1.15, 0.3), vec3(0.3, least, 0.3)))));
    // Near black, a little warmer at the outer point.
    float lashes = cover(lash);
    gBright *= 1.0 - lashes;
    c = mix(c, mix(${vec(1512218)}, ${vec(2823186)}, smoothstep(3.0, -4.0, p.y) * smoothstep(12.0, 17.0, p.x) * (1.0 - uClosed)), lashes);
    drawn = max(drawn, max(max(open, ticks), lashes));
    return pow(c, vec3(2.2)) / mix(LIFT, LESS, drawn);
}

vec3 drawFace(vec3 skin, vec2 at, out float drawn) {
    vec3 c = drawFeatures(skin, at, drawn);
    // From well to the side the far eye would show as a sliver past the bridge of her nose.
    float gone = at.x > 200.0 ? 0.0 : max(uBehind, smoothstep(0.74, 0.88, -sign(at.x) * uSide) * step(6.0, abs(at.x)));
    drawn *= 1.0 - gone; gBright *= 1.0 - gone;
    return mix(c, skin, gone);
}
`;
      TURNED = { value: 0 };
      SIDE = { value: 0 };
      AHEAD = { value: new Vector3() };
      MIDDLE = { value: new Vector3() };
      Face = class {
        /** `body` must still stand as it was built. */
        constructor(head, body) {
          __publicField(this, "uniforms", { uCurve: { value: [] }, uSlant: { value: new Vector2() }, uClosed: { value: 0 }, uSide: SIDE, uAhead: AHEAD, uMiddle: MIDDLE, uBehind: { value: 0 } });
          __publicField(this, "head");
          /** Turn from the head's own axes to her face's: right, up, out. */
          __publicField(this, "rest", new Quaternion());
          __publicField(this, "turn", new Quaternion());
          __publicField(this, "way", new Vector3());
          __publicField(this, "place", new Vector3());
          __publicField(this, "dot", new Vector2());
          __publicField(this, "nextBlink", FIRST_BLINK);
          /** Seconds since this blink began, or -1. */
          __publicField(this, "since", -1);
          /** The next one may not follow at once: she has just blinked twice, or was asked to. */
          __publicField(this, "twice", false);
          /** Seconds her eyes have been open since her last blink. */
          __publicField(this, "open", 9);
          __publicField(this, "clock", 0);
          /** The mood her mouth and lids are drawn in now, and how far they are drawn as in profile, 0 to 1. */
          __publicField(this, "shown", 0);
          __publicField(this, "aside", 0);
          /** While true her eyes stay shut. Afterwards they open as after a blink. */
          __publicField(this, "asleep", false);
          /** 0 is cool and composed, 1 a faint confident smile. Anything between will do. */
          __publicField(this, "mood", 0);
          this.head = head;
          body.updateMatrixWorld(true);
          head.getWorldQuaternion(this.rest).invert().multiply(body.getWorldQuaternion(this.turn));
          for (let i = 0; i < COUNT; i++) {
            this.uniforms.uCurve.value.push(new Vector2());
          }
          const still = [[NOSE, AT_NOSE, FINE], [HOLLOW, AT_HOLLOW, EAR], [RISE, AT_RISE, EAR], [FALL, AT_FALL, LONG], [FOLD, AT_FOLD, FINE]];
          for (const [line, from2, count] of still) {
            for (let i = 0; i < count; i++) {
              along(line, i / (count - 1), this.uniforms.uCurve.value[from2 + i]);
            }
          }
          this.close(0);
        }
        /** Close her lids, from 0 to 1. */
        close(k) {
          const to2 = this.uniforms.uCurve.value, p = this.dot, smile = this.shown, aside = this.aside;
          this.uniforms.uClosed.value = k;
          const rise = (x) => aside * (2.9 + (x > 4 ? 0.0125 : 6e-3) * (x - 4) * (x - 4)), narrow = (x) => 3.4 * aside * MathUtils.smoothstep(-x, 3, 13);
          for (let i = 0; i < RIM; i++) {
            const t = i / (RIM - 1);
            along(LID, t, p);
            p.y += rise(p.x);
            p.x += narrow(p.x);
            p.y += (seam(p.x) - p.y) * k;
            to2[i].copy(p);
            along(UNDER, t, p);
            p.y += rise(p.x);
            p.y += (seam(p.x) - p.y) * k;
            to2[AT_LASH + RIM * 2 + TIP - 1 - i].copy(p);
            along(LOW, t, p);
            p.y += 1.1 * smile * MathUtils.smoothstep(-p.y, 2, 9) + MathUtils.lerp(3.4 * aside * MathUtils.smoothstep(p.x, -1, 13), rise(p.x), MathUtils.smoothstep(p.y, -5, 3));
            p.x += narrow(p.x);
            p.y += (seam(p.x) - 0.1 - p.y) * k;
            to2[RIM + i].copy(p);
            along(TOP, t, p);
            p.y += rise(p.x);
            p.y += (seam(p.x) + 0.3 + 3.2 * Math.sin(Math.PI * Math.pow(t, 1.25)) - p.y) * k;
            to2[AT_LASH + i].copy(p);
          }
          for (let i = 0; i < TIP; i++) {
            along(WING, i / (TIP - 1), p);
            p.y += rise(p.x);
            p.x += Math.max(0, 19.7 - p.x) * k;
            p.y += (seam(p.x) - 0.2 - p.y) * k;
            to2[AT_LASH + RIM + i].copy(p);
          }
          for (let n = 0; n < TUFTS.length; n++) {
            for (let i = 0; i < TUFT; i++) {
              along(TUFTS[n], i / (TUFT - 1), p);
              p.y += rise(p.x) - (n < 2 ? 0.5 * i * aside : 0);
              p.y += (seam(p.x) + (n < 2 ? 1 + 0.5 * i : 1.7 - 0.4 * i) - p.y) * k;
              to2[AT_TUFT + TUFT * n + i].copy(p);
            }
          }
          for (let i = 0; i < LONG; i++) {
            along(BROW, i / (LONG - 1), p);
            p.y -= 1.2 * k;
            to2[AT_BROW + i].copy(p);
          }
          for (let i = 0; i < FINE; i++) {
            const t = i / (FINE - 1);
            along(CREASE, t, p);
            p.y += rise(p.x) - 10 * k;
            to2[AT_CREASE + i].copy(p);
            along(MOUTH, t, p);
            p.x += 1.2 * smile * t;
            p.y += smile * (2.6 * t * t - 0.5);
            to2[AT_MOUTH + i].copy(p);
          }
        }
        /** Blink now, unless she already does. */
        blink() {
          if (this.since < 0) {
            this.since = 0;
            this.twice = true;
          }
        }
        /** Blink now, unless she has only just done so. People do when they look somewhere else, and that is when it is seen. */
        blinkNow() {
          if (this.open > 1.4) {
            this.blink();
          }
        }
        /** Once a frame, after she has moved: blink, and let her eyes follow the viewer. */
        update(viewer, dt) {
          const uniforms = this.uniforms;
          uniforms.uMiddle.value.copy(this.head.getWorldPosition(this.place));
          this.way.copy(viewer.position).sub(this.place).normalize();
          this.head.getWorldQuaternion(this.turn).multiply(this.rest).invert();
          this.way.applyQuaternion(this.turn);
          const angle = Math.abs(Math.atan2(this.way.x, this.way.z)) * 180 / Math.PI;
          TURNED.value = MathUtils.smoothstep(angle, 36, 76);
          uniforms.uSide.value = Math.sign(this.way.x) * MathUtils.smoothstep(angle, 18, 90) * (1 - MathUtils.smoothstep(angle, 116, 168));
          uniforms.uBehind.value = MathUtils.smoothstep(angle, 122, 132);
          uniforms.uAhead.value.set(0, 0, 1e-3 * this.head.getWorldScale(this.place).x).applyQuaternion(this.turn.invert());
          const out2 = Math.max(0.45, this.way.z);
          uniforms.uSlant.value.set(Math.max(-1.2, Math.min(1.2, this.way.x / out2)), Math.max(-1, Math.min(1, this.way.y / out2)));
          this.clock += dt;
          if (tempo.every > 0 && this.clock >= tempo.every) {
            this.clock -= tempo.every;
            this.nextBlink = FIRST_BLINK;
            this.twice = false;
          }
          const aside = Math.abs(uniforms.uSide.value), moved = this.shown !== this.mood || Math.abs(this.aside - aside) > 0.01;
          if (moved) {
            this.shown = this.mood;
            this.aside = aside;
          }
          if (this.asleep) {
            this.since = SHUTS;
            this.twice = true;
          }
          if (this.since >= 0) {
            this.open = 0;
            this.since += dt;
            if (this.since > SHUTS + SHUT + OPENS) {
              this.since = -1;
              const chance = 0.5 + 0.5 * Math.sin(this.clock * 7.3);
              this.nextBlink = chance < 0.18 && !this.twice ? 0.1 : 1.7 + 2.1 * chance;
              this.twice = this.nextBlink < 1;
            }
            const b = this.since, k = b < 0 ? 0 : b < SHUTS ? b / SHUTS : b < SHUTS + SHUT ? 1 : Math.max(0, 1 - (b - SHUTS - SHUT) / OPENS);
            this.close(k * k * (3 - 2 * k));
          } else {
            this.open += dt;
            if (moved) {
              this.close(0);
            }
            this.nextBlink -= dt;
            if (this.nextBlink <= 0 && !(tempo.every > 0 && this.clock > tempo.every - 0.6)) {
              this.since = 0;
            }
          }
        }
      };
    }
  });

  // upstream/src/player/paint/coat.ts
  var PAINT;
  var init_coat = __esm({
    "upstream/src/player/paint/coat.ts"() {
      PAINT = `
vec3 gSheet;
float crisp(float field) { float w = max(0.03, fwidth(field) * 0.7); return smoothstep(0.5 - w, 0.5 + w, field); }
vec3 decorate(vec3 base, float kind, out float drawn) {
    gSheet = texture2D(uMap, vArt).rgb * step(-0.5, vArt.x);
    drawn = crisp(gSheet.b);
    float dark = 1.0 - smoothstep(0.08, 0.16, dot(base, vec3(0.2126, 0.7152, 0.0722)));
    return mix(base, mix(base * vec3(0.33, 0.33, 0.42), vec3(0.80, 0.81, 0.86), dark), drawn);
}
vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    if (kind != 1.0) { return c; }
    // In the drawings the coat is lit from the viewer's side whichever way she stands. Part of that is kept, so that her back is white and not one tone of shade.
    vec3 l = normalize(uKey * 0.80 + normalize(vec3(v.x, 0.30, v.z)));
    // The lining has its own part of the sheet, or no part at all. It is never lit.
    float lining = max(step(vArt.y, -2.0), step(0.507, vArt.x) * step(0.187, vArt.y) * step(vArt.y, 0.3047));
    float day = smoothstep(0.605, 0.630, dot(n, l) * 0.5 + 0.5) * (1.0 - lining);
    // Shadows of other things count where the key light would reach. Not on the skirt, or the points of her hair would lie on it like icicles: nothing but
    // she herself casts any in this room.
    float skirt = step(0.0, vArt.x) * step(0.4376, vArt.y) * smoothstep(0.852, 0.836, vArt.y);
    day *= mix(1.0, smoothstep(0.15, 0.85, getShadowMask()), 0.9 * smoothstep(0.10, 0.35, dot(n, uKey)) * (1.0 - skirt));
    vec3 pale = vec3(0.820, 0.838, 0.862), deep = vec3(0.655, 0.662, 0.750);
    float fold = crisp(gSheet.r);
    vec3 tone = mix(uKeyTint, mix(pale, deep, gSheet.g), fold);
    // The room's light, which \`toon\` lays over this, has that shadow in it as well.
    vec3 room = mix(uDusk, uAir, smoothstep(0.495, 0.525, dot(n, uKey) * 0.5 + 0.5)) / mix(uDusk, uAir, lit);
    return base * mix(deep * mix(1.0, 0.90, fold), tone, day) * mix(vec3(1.0), room, skirt);
}
`;
    }
  });

  // upstream/src/player/paint/hair.ts
  var CROWN, MIDDLE2, LOW2, BROW2, LOCK, WEDGES, BROW_WEDGES, STREAKS, list, patches, wedges, PAINT2, BEND;
  var init_hair = __esm({
    "upstream/src/player/paint/hair.ts"() {
      CROWN = [
        [1.253, 1.326, 1630, 1634, 1637, 1617, 1623, 1629],
        [1.161, 1.227, 1633, 1634, 1642, 1626, 1620, 1625],
        [0.947, 1.161, 1657, 1645, 1633, 1629, 1629, 1626],
        [0.866, 0.99, 1622, 1642, 1656, 1620, 1629, 1630],
        [0.797, 0.866, 1649, 1642, 1650, 1633, 1631, 1638],
        [0.582, 0.705, 1642, 1630, 1625, 1618, 1613, 1604],
        [0.427, 0.571, 1617, 1618, 1634, 1604, 1610, 1612],
        [0.32, 0.407, 1613, 1613, 1620, 1604, 1604, 1607],
        [0.243, 0.283, 1621, 1618, 1617, 1602, 1594, 1590],
        [0.038, 0.221, 1604, 1607, 1617, 1593, 1598, 1590],
        [-0.019, 0.026, 1610, 1605, 1604, 1589, 1593, 1593],
        [-0.247, -0.103, 1612, 1605, 1607, 1593, 1597, 1594],
        [-0.341, -0.285, 1613, 1618, 1622, 1596, 1602, 1609],
        [-0.548, -0.349, 1633, 1614, 1612, 1609, 1605, 1596],
        [-0.725, -0.587, 1644, 1638, 1630, 1625, 1621, 1617],
        [-1.326, -1.253, 1637, 1634, 1630, 1629, 1623, 1617],
        [-1.227, -1.161, 1642, 1634, 1633, 1625, 1620, 1626],
        [-1.161, -0.947, 1633, 1645, 1657, 1626, 1629, 1629],
        [-0.99, -0.866, 1656, 1642, 1622, 1630, 1629, 1620]
      ];
      MIDDLE2 = [
        [1.027, 1.1, 1550, 1566, 1572, 1540, 1548, 1562],
        [0.829, 1.006, 1545, 1549, 1558, 1538, 1541, 1550],
        [0.688, 0.733, 1558, 1554, 1546, 1524, 1520, 1522],
        [0.586, 0.685, 1533, 1534, 1545, 1518, 1525, 1524],
        [0.428, 0.457, 1530, 1536, 1530, 1514, 1510, 1516],
        [0.358, 0.422, 1512, 1518, 1526, 1508, 1514, 1514],
        [-0.33, -0.296, 1524, 1528, 1522, 1511, 1506, 1512],
        [-0.443, -0.414, 1525, 1530, 1525, 1512, 1508, 1514],
        [-0.667, -0.516, 1542, 1529, 1525, 1522, 1518, 1514],
        [-0.694, -0.668, 1538, 1542, 1538, 1525, 1520, 1525],
        [-1.1, -1.027, 1572, 1566, 1550, 1562, 1548, 1540],
        [-1.006, -0.829, 1558, 1549, 1545, 1550, 1541, 1538]
      ];
      LOW2 = [
        [1.252, 1.7, 1327, 1316, 1312, 1303, 1303, 1297],
        [0.983, 1.251, 1312, 1307, 1303, 1292, 1297, 1288],
        [0.617, 0.865, 1290, 1293, 1314, 1268, 1281, 1277],
        [0.296, 0.382, 1297, 1290, 1277, 1240, 1246, 1259],
        [0.051, 0.244, 1261, 1263, 1279, 1241, 1252, 1242],
        [-0.175, 0.051, 1269, 1257, 1258, 1242, 1234, 1244],
        [-0.277, -0.216, 1272, 1281, 1288, 1250, 1237, 1247],
        [-0.68, -0.496, 1294, 1279, 1285, 1271, 1268, 1253],
        [-0.772, -0.703, 1281, 1299, 1310, 1266, 1268, 1274],
        [-1.164, -0.984, 1307, 1299, 1310, 1290, 1270, 1288],
        [-1.462, -1.157, 1277, 1303, 1321, 1272, 1285, 1292]
      ];
      BROW2 = [
        [-0.28, -0.16, 1633, 1629, 1630, 1607, 1614, 1607],
        [-0.128, 0.048, 1631, 1625, 1626, 1605, 1611, 1609],
        [0.056, 0.176, 1626, 1627, 1633, 1611, 1612, 1604],
        [0.28, 0.433, 1629, 1629, 1638, 1625, 1613, 1610],
        [0.384, 0.505, 1644, 1633, 1625, 1634, 1625, 1617],
        [-0.593, -0.4, 1625, 1636, 1634, 1618, 1621, 1611],
        [-0.417, -0.368, 1625, 1625, 1627, 1616, 1618, 1621]
      ];
      LOCK = [[-0.9, 0.15, 1648, 1636, 1634, 1632, 1625, 1612], [0.15, 0.9, 1638, 1638, 1650, 1624, 1628, 1626]];
      WEDGES = [
        [1.22, 1617, 1.138, 1554, 0.0255],
        [0.757, 1593, 0.633, 1484, 0.0255],
        [0.978, 1524, 1.384, 1426, 0.0195],
        [0.467, 1586, 0.512, 1496, 0.0246],
        [0.268, 1586, 0.269, 1524, 0.0205],
        [-0.282, 1604, -0.37, 1490, 0.0295],
        [0.781, 1538, 1.125, 1426, 0.0492],
        [0.533, 1470, 0.788, 1358, 0.0246],
        [-0.672, 1406, -0.857, 1314, 0.0246],
        [-0.4, 1458, -0.475, 1382, 0.0131],
        [0.466, 1382, 0.508, 1298, 0.0213],
        [-0.426, 1334, -0.399, 1242, 0.0164],
        [-0.272, 1233, -0.32, 1165, 0.024],
        [0.201, 1202, 0.204, 1117, 0.0262],
        [0.349, 1241, 0.392, 1165, 0.0225],
        [-1.088, 1255, -1.062, 1140, 0.03],
        [-0.515, 1255, -0.478, 1184, 0.015],
        [0.685, 1255, 0.561, 1140, 0.018],
        [-0.565, 1622, -0.858, 1426, 0.0738],
        [-1.22, 1617, -1.138, 1554, 0.0255],
        [-0.978, 1524, -1.384, 1426, 0.0195],
        [0.444, 1665, 0.165, 1685, 0.0295],
        [0.775, 1684, 0.603, 1690, 0.0197],
        [0.027, 1689, -0.253, 1681, 0.0197]
      ];
      BROW_WEDGES = [[0.339, 1590, 0.406, 1571, 6e-3], [-0.595, 1605, -0.645, 1588, 7e-3], [0.052, 1610, 0.069, 1584, 6e-3], [-0.502, 1609, -0.579, 1587, 6e-3], [-0.2, 1602, -0.17, 1572, 6e-3], [0.17, 1600, 0.205, 1568, 6e-3]];
      STREAKS = [[-0.42, 1360, -0.4, 1338, 0.1], [-0.16, 1372, -0.14, 1336, 0.12], [0.06, 1366, 0.1, 1328, 0.14], [0.28, 1374, 0.3, 1342, 0.1], [0.5, 1358, 0.52, 1334, 0.08]];
      list = (row) => row.map((v) => v.toFixed(4)).join(", ");
      patches = (rows) => rows.map((r) => `pale = max(pale, pilotPatch(p, w, ${list(r)}));`).join("\n        ");
      wedges = (rows, to2 = "dark") => rows.map((r) => `${to2} = max(${to2}, wedge(p, w, ${list(r)}));`).join("\n        ");
      PAINT2 = `
// How much of a spot \`w\` wide lies between \`a\` and \`b\`.
float within(float v, float a, float b, float w) { return clamp((min(v + 0.5 * w, b) - max(v - 0.5 * w, a)) / w, 0.0, 1.0); }
// Tips of fine hairs, no two alike.
float comb(float x) { float k = x * 14.0 + 0.4 * sin(x * 37.0), i = floor(k), f = fract(k), h = fract(sin(i * 91.7) * 437.5); return h * h * max(0.0, 1.0 - abs(f - 0.5) * 3.4); }
float pilotPatch(vec2 p, vec2 w, float x0, float x1, float a, float b, float c, float d, float e, float f) {
    if (p.x < x0 - w.x || p.x > x1 + w.x) { return 0.0; }
    float t = clamp((p.x - x0) / (x1 - x0), 0.0, 1.0) * 2.0 - 1.0, k = pow(abs(t), 1.8);
    float top = mix(b, t < 0.0 ? a : c, k) + 5.0 * comb(p.x), low = mix(e, t < 0.0 ? d : f, k) - 5.0 * comb(p.x + 0.31);
    return within(p.x, x0, x1, w.x) * within(p.y, low, top, w.y);
}
float wedge(vec2 p, vec2 w, float x0, float y0, float x1, float y1, float wide) {
    float t = (p.y - y0) / (y1 - y0);
    if (t <= 0.0 || t >= 1.0) { return 0.0; }
    float x = mix(x0, x1, t), h = 2.0 * t * (1.0 - t) * wide;
    return within(p.x, x - h, x + h, w.x);
}
// A line through five points, each a height and a place across, from the top down.
float course(float y, vec2 a, vec2 b, vec2 c, vec2 d, vec2 e) {
    return y > b.x ? mix(b.y, a.y, clamp((y - b.x) / (a.x - b.x), 0.0, 1.0)) : y > c.x ? mix(c.y, b.y, (y - c.x) / (b.x - c.x)) : y > d.x ? mix(d.y, c.y, (y - d.x) / (c.x - d.x)) : mix(e.y, d.y, clamp((y - e.x) / (d.x - e.x), 0.0, 1.0));
}
vec3 decorate(vec3 base, float kind, out float drawn) {
    drawn = 0.0;
    float part = floor(vArt.x / 10.0), c = base.r * 50.0, wide = base.g * 2000.0, own = base.b * 50.0;
    vec2 at = vec2(vArt.x - part * 10.0 - 5.0, vArt.y * 1000.0), w = max(fwidth(at), vec2(1.0e-4)), p = at;
    float inside = (1.0 - abs(c)) * wide, fine = max(fwidth(inside), 1.0e-3), y = at.y;
    vec3 navy = mix(vec3(0.0385, 0.0490, 0.1180), vec3(0.0385, 0.0490, 0.1215), smoothstep(1520.0, 1260.0, y)), shade = vec3(0.0205, 0.0275, 0.0740), tint = vec3(0.0880, 0.1050, 0.2300), line = vec3(0.0050, 0.0060, 0.0160);
    float pale = 0.0, dark = 0.0, ink = 0.0;
    vec3 col = navy;
    // Where two strands part a line begins, thin at first.
    float edge = within(inside, -1.0, 0.95 * smoothstep(0.0, 0.15, own), fine) * smoothstep(0.0, 0.04, own);
    // The pale bands slide a little over her head as the eye rises.
    float slide = clamp(normalize(cameraPosition - vWorld).y, -0.6, 0.8) * 16.0;
    if (part == 0.0) {
        ${wedges(WEDGES)}
        // One sheet lies over the next in a V, and shades it.
        float l = course(y, vec2(1500.5, 0.252), vec2(1450.0, 0.229), vec2(1393.9, 0.172), vec2(1365.9, 0.106), vec2(1309.8, 0.000)), r = course(y, vec2(1490.1, -0.275), vec2(1450.0, -0.264), vec2(1418.0, -0.253), vec2(1385.9, -0.205), vec2(1333.9, -0.059));
        float hem = 1436.0 + (p.x > 0.007 ? (p.x - 0.007) * 309.9 : (0.007 - p.x) * 225.8) - 26.0 * max(0.0, 0.25 - abs(p.x - 0.007)) * abs(p.x - 0.007) * 16.0;
        float under = within(p.x, r, l, w.x) * within(y, 1310.0, hem, w.y);
        dark = max(dark, under * smoothstep(1372.0, 1418.0, y + 60.0 * abs(p.x)) * 1.12);
        ink = max(ink, max(within(p.x, l - 0.0055, l + 0.0055, w.x) * step(1310.0, y) * smoothstep(1500.0, 1455.0, y) * smoothstep(1310.0, 1335.0, y), within(p.x, r - 0.0050, r + 0.0050, w.x) * step(1334.0, y) * smoothstep(1495.0, 1455.0, y) * smoothstep(1334.0, 1355.0, y)));
        // Toward its point every strand darkens from its edges in.
        float left = 1.0 - pow(clamp((own + 0.20) / 1.02, 0.0, 1.0), 4.5);
        dark = max(dark, 0.92 * within(abs(c - 0.16 * sign(p.x) * step(0.1, abs(p.x)) * smoothstep(-0.2, 0.3, own)) * wide, left * wide, 1.0e4, fine));
        p.y -= slide;
        if (p.y > 1580.0) {
        ${patches(CROWN)}
        } else if (p.y > 1490.0) {
        ${patches(MIDDLE2)}
        pale *= 0.50;
        } else if (p.y > 1225.0 && p.y < 1335.0) {
        ${patches(LOW2)}
        pale *= 0.45;
        }
        pale *= 1.0 - 0.8 * dark;
    } else if (part == 1.0) {
        ${wedges(BROW_WEDGES)}
        edge *= step(abs(p.x), 0.72);
        // The locks shade it along their edge.
        dark = max(dark, 1.1 * within(abs(p.x), 0.145 + 0.0676 * sqrt(max(0.0, 1671.0 - y)) + 0.012 * max(0.0, y - 1671.0), 0.192 + 0.025 * smoothstep(1620.0, 1650.0, y) + 0.0591 * sqrt(max(0.0, 1675.0 - y)), w.x));
        // Each strand has a darker flank beside the one that lies over it.
        dark = max(dark, 0.8 * smoothstep(0.0, 0.04, own) * within((1.0 - c * sign(p.x)) * wide, -1.0, 3.0 * smoothstep(-0.02, 0.25, own) * smoothstep(1.0, 0.4, own), fine));
        p.y -= slide;
        ${patches(BROW2)}
        pale *= 1.0 - dark;
    } else if (part == 2.0 && p.x < 1.5) {
        // At the crown it is one with the rest: only a short curved stroke shows where it begins.
        float root = within(y, 1683.0, 1697.0, w.y) * smoothstep(1682.0, 1689.0, y);
        edge = c < 0.0 ? within(inside, -1.0, 1.0, fine) * smoothstep(0.02, 0.05, own) : within(inside, -1.0, 1.0, fine) * max(root, smoothstep(0.10, 0.17, own));
        p.x = c;
        dark = max(dark, 0.8 * step(0.0, c) * smoothstep(1505.0, 1495.0, y) * within(inside, -1.0, 2.6 * smoothstep(1500.0, 1420.0, y) * smoothstep(1240.0, 1300.0, y), fine));
        float lit = 0.0;
        ${wedges(STREAKS, "lit")}
        pale = 0.75 * lit;
        p.y -= slide;
        ${patches(LOCK)}
        pale *= 1.0 - dark;
    } else if (part == 3.0 || part == 6.0 || part == 8.0) {
        col = shade * 0.85;
        edge = 0.0;
    } else if (part > 3.5 && !(part == 7.0 && at.x > 1.5)) {
        // Her hair is blue on its inner side, darker up where little light comes in.
        col = mix(vec3(0.0500, 0.1230, 0.4700), vec3(0.0300, 0.0610, 0.2050), smoothstep(1440.0, 1490.0, y));
        col = mix(col, shade, part == 7.0 ? smoothstep(1452.0, 1470.0, y) : smoothstep(1510.0, 1535.0, y));
        float k = at.x * 6.0, i = floor(k), h = fract(sin(i * 57.3) * 311.7);
        ink = 0.85 * within(fract(k), 0.5, 0.5 + 0.055 * smoothstep(0.0, 40.0, y - 1100.0 - 160.0 * h) * step(0.45, h), max(fwidth(k), 1.0e-3));
        line = vec3(0.010, 0.022, 0.085);
    }
    col = mix(col, shade, min(1.0, dark));
    col = mix(col, tint, pale);
    return mix(col, line, max(ink, edge));
}
vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    // In the drawings her hair is almost flat: what lies in shade is only a little darker, and its rim is not lighter.
    float rim = smoothstep(0.60, 0.80, 1.0 - max(0.0, dot(n, v)));
    return c + base * (vec3(0.32, 0.32, 0.20) * (1.0 - lit) - 0.75 * (0.10 + 0.30 * lit) * rim) - vec3(0.014, 0.017, 0.025) * rim;
}
`;
      BEND = `
    float held = floor(color.a), near = max(0.0, uSide * (mod(held, 2.0) * 2.0 - 1.0)), moved = floor(held * 0.5);
    vPaint.a = color.a - held;
    // Seen from behind, the locks come straight toward the eye instead, which sees nothing of it: sideways, they would stand off her cheek there. Only their
    // roots stay over the edge of the fringe.
    float grown = length(uAhead), lock = step(2.0, mod(floor(uv.x / 10.0), 5.0)) * smoothstep(1.645, 1.570, uv.y);
    vec3 eye = normalize(cameraPosition - at.xyz) * grown, outward = mix(cross(vec3(0.0, 1.0, 0.0), uAhead) * sign(uSide), eye, lock * smoothstep(0.0, -0.22, dot(eye, uAhead) / (grown * grown)));
    at.xyz += near * (outward * floor(moved / 512.0) - uAhead * mod(moved, 512.0) / 8.0);
`;
    }
  });

  // upstream/src/player/paint/legs.ts
  var PAINT3;
  var init_legs = __esm({
    "upstream/src/player/paint/legs.ts"() {
      PAINT3 = `
vec3 decorate(vec3 base, float kind, out float drawn) {
    drawn = 0.0;
    if (vArt.x > 2.0) { gBright = vArt.x - 2.0; }
    if (vArt.x < 0.0 || vArt.x > 1.5) { return base; }
    vec4 t = texture2D(uMap, vArt);
    drawn = t.a;
    return mix(base, t.rgb, t.a);
}
vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    if (vArt.x > 2.0) { return base; }
    float facing = max(0.0, dot(n, v)), leather = step(0.565, vArt.x) * step(0.38, vArt.y), gear = step(1.5, kind);
    // Leather has its lights on the sheet, and pale steel is bright enough: both lose most of the band of light that hard things catch.
    float pale = smoothstep(0.12, 0.30, dot(base, vec3(0.2126, 0.7152, 0.0722)));
    c -= gear * max(0.80 * leather, 0.75 * pale) * (base * 0.9 + 0.035) * smoothstep(0.90, 0.95, dot(n, normalize(v + uKey))) * (0.35 + 0.65 * lit);
    // A dark band with a clear edge where cloth and leather turn away, broader on the outside of the leg, and a faint light at the very rim.
    float round_ = max(1.0 - gear, leather), outer = mix(sin((vArt.x * 2048.0 - 576.0) / 1088.0 * 6.2832), sin((vArt.x * 2048.0 - 1600.0) / 832.0 * 6.2832), leather);
    float limit = 0.50 + 0.10 * outer, band = round_ * step(0.0, vArt.x) * smoothstep(limit + 0.03, limit - 0.03, facing);
    vec3 dark = base * mix(vec3(0.56, 0.56, 0.70), vec3(0.62, 0.62, 0.72), leather);
    return mix(c, min(c, dark) + (base * 0.25 + vec3(0.004, 0.005, 0.009)) * smoothstep(0.24, 0.16, facing), band);
}
`;
    }
  });

  // upstream/src/player/paint/torso.ts
  var PAINT4;
  var init_torso = __esm({
    "upstream/src/player/paint/torso.ts"() {
      PAINT4 = `
/** How much of a spot the drawing puts in shade, whatever the light does. */
float gShade;
/** Which sheet a spot is on, below 0 for a plain one, the place on it in millimetres, and how many of them a pixel covers. */
float gSheet;
vec2 gAt;
float gPixel;

float inside(float edge) { return clamp(0.5 - edge / gPixel, 0.0, 1.0); }
/** A pen line, thinning to nothing at both ends. */
float stroke(vec2 a, vec2 b, float wide) {
    vec2 d = b - a; float t = clamp(dot(gAt - a, d) / dot(d, d), 0.0, 1.0), w = wide * 0.5 * sqrt(max(0.0, 4.0 * t * (1.0 - t)));
    return inside(distance(gAt, a + d * t) - w) * min(1.0, 2.0 * w / gPixel);
}
/** The same bent through a third point. */
float bow(vec2 a, vec2 m, vec2 b, float wide) {
    // Close enough for the shallow curves drawn here: how far off the chord the middle lies, spread as a parabola.
    vec2 d = b - a; float t = clamp(dot(gAt - a, d) / dot(d, d), 0.0, 1.0), w = wide * 0.5 * sqrt(max(0.0, 4.0 * t * (1.0 - t)));
    vec2 off = m - (a + b) * 0.5;
    off -= d * dot(off, d) / dot(d, d);
    return inside(distance(gAt, a + d * t + off * 4.0 * t * (1.0 - t)) - w) * min(1.0, 2.0 * w / gPixel);
}
float corner(vec2 a, vec2 b) { return (b.x - a.x) * (gAt.y - a.y) - (b.y - a.y) * (gAt.x - a.x); }
/** A patch with three straight sides, its corners given against the clock. */
float patch3(vec2 a, vec2 b, vec2 c) { return inside(-min(min(corner(a, b) / distance(a, b), corner(b, c) / distance(b, c)), corner(c, a) / distance(c, a))); }
float line(float d, float wide) { return inside(abs(d) - wide * 0.5) * min(1.0, wide / gPixel); }

vec3 drawTop(vec3 base) {
    float x = abs(gAt.x), behind = step(0.5, gSheet);
    // The yoke above her collar bones lies in the shade of her chin, and behind in that of her hair.
    float bones = 1375.0 + 5.0 * smoothstep(0.0, 12.0, x) + 7.0 * smoothstep(10.0, 26.0, x) + 5.0 * smoothstep(24.0, 66.0, x);
    gShade = max(gShade, inside(mix(bones, 1392.0 - 22.0 * smoothstep(105.0, 40.0, x), behind) - gAt.y));
    // Under the bust, in a slow wave that runs out toward her back.
    float wave = 1252.0 + 8.0 * exp(-pow((x - 45.0) / 26.0, 2.0)) - 10.0 * smoothstep(70.0, 98.0, x);
    gShade = max(gShade, inside(gAt.y - mix(wave, 1242.0 - 80.0 * smoothstep(96.0, 50.0, x), behind)));
    if (behind > 0.5) { return base; }
    // Pulled cloth: a dart on her breastbone, a flat fold across the bust.
    gShade = max(gShade, 0.70 * inside(max(gAt.y - 1321.5, 1310.0 + 0.55 * abs(gAt.x) - gAt.y)));
    gShade = max(gShade, 0.70 * bow(vec2(-38.0, 1264.5), vec2(-2.0, 1262.2), vec2(32.0, 1262.0), 6.0));
    float pen = max(bow(vec2(0.0, 1224.0), vec2(20.0, 1214.5), vec2(43.0, 1209.0), 1.5), bow(vec2(-14.0, 1231.0), vec2(4.0, 1225.5), vec2(20.0, 1222.0), 1.1));
    pen = max(pen, bow(vec2(-104.0, 1224.0), vec2(-6.0, 1200.0), vec2(106.0, 1226.0), 1.7));
    pen = max(pen, max(bow(vec2(-62.0, 1392.5), vec2(-38.0, 1392.0), vec2(-17.0, 1385.5), 1.3), bow(vec2(62.0, 1392.5), vec2(38.0, 1392.0), vec2(17.0, 1385.5), 1.3)));
    return mix(base, vec3(0.006, 0.007, 0.012), 0.9 * pen);
}

vec3 drawSkin(vec3 base) {
    if (gSheet > 2.5 || abs(gAt.x) > 150.0) { return base; }
    float x = gAt.x, y = gAt.y, ax = abs(x);
    vec3 warm = vec3(0.93, 0.76, 0.72), c = base;
    if (y < 1200.0 && ax < 130.0) {
        // Ribs under the belt, the line down her middle, and the folds where her legs begin.
        float ribs = max(patch3(vec2(-78.0, 1172.0), vec2(-64.0, 1126.0), vec2(-42.0, 1172.0)), patch3(vec2(34.0, 1172.0), vec2(74.0, 1130.0), vec2(70.0, 1172.0)));
        c *= mix(vec3(1.0), warm, 0.30 * ribs);
        c *= mix(vec3(1.0), warm, 0.55 * line(x + 1.0 + 0.8 * sin(y * 0.05), 2.4) * smoothstep(1134.0, 1158.0, y));
        float hip = inside(max(abs(ax - 72.0 + (y - 1020.0) * 0.26) - 7.0 * smoothstep(1046.0, 1016.0, y), y - 1046.0));
        c *= mix(vec3(1.0), warm, 0.50 * hip);
        // Navel: a slit, its left wall in shade.
        c *= mix(vec3(1.0), vec3(0.84, 0.60, 0.54), bow(vec2(-1.2, 1087.0), vec2(-1.4, 1074.0), vec2(-1.2, 1063.0), 4.6));
        c = mix(c, vec3(0.120, 0.040, 0.034), 0.90 * bow(vec2(-1.2, 1088.5), vec2(1.3, 1074.0), vec2(-1.4, 1061.5), 1.7));
        // The shade of the belt, following its edge round her.
        float deep = 31.0 + 77.0 * sqrt(max(0.0, 1.0 - (x * x) / 7750.0)), edge = 1168.5 - (108.0 - deep) * 0.065;
        gShade = max(gShade, inside(edge - 6.0 - 3.0 * smoothstep(20.0, 80.0, ax) - y));
    }
    // The light on the round of her shoulder.
    vec2 spot = vec2(ax, y) - vec2(136.5, 1378.0);
    spot = vec2(spot.x * 0.80 + spot.y * 0.60, -spot.x * 0.60 + spot.y * 0.80);
    float glint = max(inside(length(spot / vec2(1.0, 1.7)) - 2.3), inside(length(vec2(ax, y) - vec2(140.0, 1371.0)) - 1.0));
    gBright = max(gBright, 0.12 * glint);
    return mix(c, vec3(1.0), glint);
}

vec3 drawGlove(vec3 base) {
    // Across, first finger's side up, and out along the fingers.
    float z = gAt.x, x = gAt.y, pen = 0.0;
    if (gSheet < 4.5) {
        // Three darts on the back of the hand run out from between the knuckles.
        pen = max(pen, stroke(vec2(12.0, 34.0), vec2(14.2, 62.0), 1.1)); pen = max(pen, stroke(vec2(0.2, 32.0), vec2(0.0, 62.0), 1.1)); pen = max(pen, stroke(vec2(-11.4, 32.0), vec2(-13.6, 58.0), 1.1));
        pen = max(pen, line(x + 6.0, 0.9)); pen = max(pen, 0.7 * line(x + 9.0, 0.6));
    }
    return mix(base, base * 0.22, 0.85 * pen);
}

vec3 drawStrap(vec3 base) {
    float x = abs(gAt.x), y = gAt.y;
    // Woven ribs, which fade before they could flicker, and a seam along both edges.
    float weave = (0.5 + 0.5 * sin(y * 1.90)) * clamp(1.6 - gPixel * 1.6, 0.0, 1.0);
    vec3 c = base * mix(1.0, 0.80, weave * step(x, 7.6));
    return mix(c, base * 0.25, 0.8 * line(x - 8.3, 0.8));
}

vec3 drawBelt(vec3 base) {
    float x = gAt.x, y = gAt.y, pen = max(line(abs(y) - 11.6, 0.8), 0.0);
    // The long flap in the middle with its stitching, and the turned ends beside it.
    float flap = max(line(x + 49.0, 1.0), max(line(x + 53.0, 0.7), max(line(x - 14.0, 0.8), line(x - 34.0, 1.0)))) * step(abs(y), 11.6);
    float stitch = line(abs(y) - 8.8, 0.7) * step(-46.0, x) * step(x, 31.0) * step(0.45, fract(x / 3.4));
    vec3 c = base * mix(1.0, 1.13, step(-49.0, x) * step(x, 34.0) * step(abs(y), 11.6));
    return mix(mix(c, base * 0.22, 0.85 * max(pen, flap)), base * 2.2, 0.45 * stitch);
}

vec3 decorate(vec3 base, float kind, out float drawn) {
    drawn = 0.0; gShade = 0.0;
    gSheet = vArt.x < -0.5 ? -1.0 : floor(vArt.x + 0.5);
    gAt = vec2(vArt.x - gSheet, vArt.y) * 1000.0;
    gPixel = max(0.02, 0.7 * length(fwidth(vArt)) * 1000.0);
    if (gSheet < -0.5) { return base; }
    if (gSheet < 1.5) { return drawTop(base); }
    if (gSheet < 3.5) { return drawSkin(base); }
    if (gSheet < 5.5) { return drawGlove(base); }
    return gSheet < 6.5 ? drawStrap(base) : drawBelt(base);
}

vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    float facing = max(0.0, dot(n, v));
    if (kind < 0.5) {
        // Cooler and a little darker than the paint, as she was drawn. Her waist is shaded along both sides, wherever she is seen from.
        float side = gSheet > 1.5 && abs(gAt.x) < 150.0 && gAt.y < 1200.0 ? 1.0 - smoothstep(0.46, 0.50, facing) : 0.0;
        c *= mix(vec3(0.80, 0.83, 0.89), vec3(0.956, 0.941, 0.979), lit);
        return c * mix(vec3(1.0), vec3(0.80, 0.65, 0.65), max(side, gShade) * lit);
    }
    float edge = smoothstep(0.60, 0.80, 1.0 - facing);
    if (gSheet > -0.5 && gSheet < 1.5) {
        // The top: one deep tone of shade, whether the light or the drawing puts it there, and a soft sheen where the cloth is lit and faces the viewer. It has less
        // of the thin rim of light than other black things: on cloth this tight that would ring every curve.
        float on = lit * (1.0 - gShade), open = fract(vPaint.a * 4.0);
        vec3 dim = vec3(0.40, 0.40, 0.46) * (0.90 + 0.14 * facing) * mix(1.0, 0.80, smoothstep(0.50, 0.08, open));
        return base * mix(dim, uKeyTint * (1.0 + 0.22 * smoothstep(0.55, 0.95, facing)), on) + edge * 0.25 * (base * (0.10 + 0.30 * on) + vec3(0.020, 0.024, 0.036));
    }
    // Other black cloth is shaded deeper than the coat and the trousers too.
    return c * mix(vec3(0.84, 0.82, 0.78), vec3(1.0), lit);
}
`;
    }
  });

  // upstream/src/world/light.ts
  var KEY, light, LAMPS;
  var init_light = __esm({
    "upstream/src/world/light.ts"() {
      init_three_shim();
      KEY = new Vector3(0.34, 0.86, 0.46).normalize();
      light = {
        uKey: { value: KEY },
        uKeyTint: { value: new Color().setRGB(1, 0.985, 0.97) },
        /** What the air of the room does to her: a tint for what is lit and one for what lies in shade. White in the studio; `main.ts` sets the bridge's. */
        uAir: { value: new Color(1, 1, 1) },
        uDusk: { value: new Color(1, 1, 1) },
        /** Metres that one unit of outline covers at one metre from the lens. */
        uPixel: { value: 1e-3 }
      };
      LAMPS = `
vec3 lamplight(vec3 at, vec3 n) {
    vec3 sum = vec3(0.0);
#if NUM_POINT_LIGHTS > 0
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
        vec3 l = pointLights[i].position - at; float d = max(0.25, length(l)), far = max(0.01, pointLights[i].distance);
        float cut = clamp(1.0 - pow(d / far, 4.0), 0.0, 1.0);
        sum += pointLights[i].color * pow(d, -pointLights[i].decay) * cut * cut * (0.4 + 0.6 * max(0.0, dot(n, l / d)));
    }
    sum *= 0.13;
#endif
    return sum / (1.0 + 0.9 * max(sum.r, max(sum.g, sum.b)));
}
`;
    }
  });

  // upstream/src/player/toon.ts
  function lit() {
    return { uAura: { value: new Color(0, 0, 0) }, uKey: light.uKey, uKeyTint: light.uKeyTint, uAir: light.uAir, uDusk: light.uDusk };
  }
  function toon(paint, sheet2, bend = "") {
    return new ShaderMaterial({ uniforms: { ...lit(), uMap: { value: sheet2 }, uSide: SIDE, uAhead: AHEAD }, lights: true, vertexColors: true, vertexShader: vertex("uniform float uSide;\nuniform vec3 uAhead;", bend), fragmentShader: fragment("uniform sampler2D uMap;\n" + paint) });
  }
  function toonFace(face) {
    return new ShaderMaterial({
      uniforms: { ...lit(), uCurve: face.uniforms.uCurve, uSlant: face.uniforms.uSlant, uClosed: face.uniforms.uClosed, uSide: face.uniforms.uSide, uAhead: face.uniforms.uAhead, uMiddle: face.uniforms.uMiddle, uBehind: face.uniforms.uBehind },
      lights: true,
      vertexColors: true,
      vertexShader: vertex(CHEEK, "at.xyz -= uAhead * cheek(at.xyz, uv); at.xyz = mix(at.xyz, uMiddle, tuck(at.xyz, uv));"),
      fragmentShader: fragment(FACE + `
float gDrawn;
vec3 decorate(vec3 base, float kind, out float drawn) { vec3 c = drawFace(base, vArt, drawn); gDrawn = drawn; return c; }
vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    // The shade under her jaw and beside her fringe, as models/head.ts painted it into the tone, with a clear edge. Eyes and brows stay clear of it.
    float under = (0.80 - 4.0 * vPaint.a) / 0.03;
    // Flat colour: neither being lit a little less nor the rim of light may draw a faint edge across her cheek.
    c = c * (1.0 + (1.0 - lit) * vec3(0.14, 0.31, 0.34)) - base * (0.02 + 0.06 * lit) * smoothstep(0.60, 0.80, 1.0 - max(0.0, dot(n, v)));
    return c * mix(vec3(1.0), vec3(0.80, 0.65, 0.65), (1.0 - gDrawn) * clamp((under - 0.5) / max(fwidth(under), 1.0e-4) + 0.5, 0.0, 1.0));
}`)
    });
  }
  function fragment(paint) {
    return `
#include <common>
#include <lights_pars_begin>
#include <packing>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uAura;
uniform vec3 uKey;
uniform vec3 uKeyTint;
uniform vec3 uAir;
uniform vec3 uDusk;
varying vec4 vPaint;
varying vec2 vArt;
varying vec3 vN;
varying vec3 vWorld;
varying vec3 vLamp;
/** How far a spot may shine past the limit below: the whites of her eyes a little, the lights in them a lot. */
float gBright;
${paint}
void main() {
    float code = clamp(vPaint.a, 0.0, 0.999) * 4.0, kind = floor(code), open = code - kind;
    float skin = step(kind, 0.5), gear = step(1.5, kind) * step(kind, 2.5), hair = step(2.5, kind), cloth = 1.0 - skin - gear - hair;
    float drawn;
    gBright = 0.0;
    vec3 paint = decorate(vPaint.rgb, kind, drawn), n = normalize(vN), v = normalize(cameraPosition - vWorld);
    // One tone of shade. The world's shadows join it instead of darkening it twice.
    float turned = dot(n, uKey) * 0.5 + 0.5 + (open - 0.5) * mix(0.9, 0.45, cloth);
    // Where things lie close together the model is painted less open (\`models/shade.ts\`): that shade stays, whichever way the light falls.
    float deep = smoothstep(0.50, 0.08, open);
    float lit = smoothstep(mix(0.47, 0.495, cloth), mix(0.57, 0.525, cloth), turned) * mix(1.0, smoothstep(0.15, 0.85, getShadowMask()), mix(0.75, 0.90, cloth));
    lit *= 1.0 - 0.75 * deep * cloth;
    // White cloth is shaded in lavender, black things in deep blue.
    float dark = smoothstep(0.30, 0.10, dot(paint, vec3(0.2126, 0.7152, 0.0722)));
    // Her face, painted with the most open tone, is lit from wherever it is seen.
    lit = mix(lit, max(lit, 0.92), skin * step(0.76, open));
    vec3 shade = skin * vec3(0.93, 0.76, 0.73) + cloth * mix(vec3(0.640, 0.620, 0.780), vec3(0.50, 0.50, 0.62), dark) + gear * vec3(0.52, 0.52, 0.64) + hair * vec3(0.60, 0.60, 0.74);
    // Painted eyes and lips stay clear when her face turns from the light.
    shade = mix(shade, vec3(0.97, 0.93, 0.94), skin * drawn * 0.8);
    // Shaded cloth is lighter where it faces the viewer and darker round the sides, so that it never goes flat.
    shade *= mix(1.0, mix(0.90, 1.12, smoothstep(0.45, 0.90, dot(n, v))), cloth);
    shade *= 0.92 + 0.12 * n.y;
    vec3 c = paint * mix(shade, uKeyTint, lit) * mix(vec3(1.0), mix(vec3(1.14, 1.17, 1.19), vec3(1.24, 1.22, 1.24), step(0.76, open)), skin * (1.0 - 0.7 * drawn));
    // Shade between things that touch: warm and faint on skin.
    c *= mix(vec3(1.0), cloth * vec3(0.66, 0.64, 0.74) + skin * vec3(0.90, 0.80, 0.77) + gear * vec3(0.66, 0.66, 0.72) + hair * vec3(0.80, 0.80, 0.86), deep);
    float facing = max(0.0, dot(n, v)), edge = smoothstep(0.60, 0.80, 1.0 - facing);
    // A thin rim of light keeps black things clear of a dark room.
    c += (paint * (0.10 + 0.30 * lit) + vec3(0.020, 0.024, 0.036) * dark) * edge * (1.0 - 0.80 * skin);
    // Hard things catch a crisp band of light.
    float shine = dot(n, normalize(v + uKey));
    c += gear * (paint * 0.9 + 0.035) * smoothstep(0.90, 0.95, shine) * (0.35 + 0.65 * lit);
    c = finish(c, paint, kind, lit, n, v);
    // The room's own light. Her skin takes on less of it and stays warm.
    vec3 air = mix(uDusk, uAir, lit);
    c *= mix(air, mix(vec3(1.0), vec3(1.05, 1.0, 0.95) * dot(air, vec3(0.333)), 0.6), skin);
    // Paint stays below the brightness where things start to glow (a bloom pass from 0.92 up).
    float most = mix(0.87, 0.88, skin);
    c *= most / max(most, dot(c, vec3(0.2126, 0.7152, 0.0722)));
    // Coloured light tints white cloth; it never pushes it past white, where it would start to glow.
    float ceiling_ = max(0.93, max(c.r, max(c.g, c.b)));
    c += paint * vLamp * (0.22 + 0.75 * edge) + uAura * (0.30 + 0.70 * edge) * mix(vec3(1.0), paint, 0.5);
    c *= min(1.0, ceiling_ / max(0.001, max(c.r, max(c.g, c.b))));
    // No light may push her skin over that brightness.
    c *= mix(1.0, 0.89 / max(0.89, dot(c, vec3(0.2126, 0.7152, 0.0722))), skin);
    c += vec3(.045,.062,.11)*pow(1.-facing,3.)*(hair+.45*cloth)*(.45+.55*lit);
    c *= 1.0 + gBright;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
}`;
  }
  function outline(mesh) {
    const drawnIn = (mesh.name === "Face" ? faceInk : mesh.name === "Hair" ? hairInk : ink).clone();
    let line;
    if (mesh instanceof SkinnedMesh) {
      const skinned = new SkinnedMesh(mesh.geometry, drawnIn), bones = mesh.skeleton;
      if (bones === void 0) {
        throw new Error("a skinned mesh without a skeleton: " + mesh.name);
      }
      skinned.bind(bones, mesh.bindMatrix);
      line = skinned;
    } else {
      line = new Mesh(mesh.geometry, drawnIn);
    }
    line.name = mesh.name + " outline";
    line.position.copy(mesh.position);
    line.quaternion.copy(mesh.quaternion);
    line.scale.copy(mesh.scale);
    line.castShadow = false;
    line.receiveShadow = false;
    line.frustumCulled = false;
    line.userData.sharedBattleGeometry = true;
    const parent = mesh.parent;
    if (parent !== void 0 && parent !== null) {
      parent.add(line);
    }
    return line;
  }
  function dress(mesh, paint) {
    mesh.material = paint;
    if (paint.lights) {
      paint.uniforms = Object.assign(paint.uniforms, THREE.UniformsUtils.clone(THREE.UniformsLib.lights));
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    outline(mesh);
  }
  function updateToon(camera) {
    light.uPixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / 1080;
  }
  var vertex, CHEEK, inkOf, ink, faceInk, hairInk;
  var init_toon = __esm({
    "upstream/src/player/toon.ts"() {
      init_three_shim();
      init_light();
      init_face();
      init_hair();
      vertex = (head, bend) => `
#include <common>
#include <skinning_pars_vertex>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
${LAMPS}
varying vec4 vPaint;
varying vec2 vArt;
varying vec3 vN;
varying vec3 vWorld;
varying vec3 vLamp;
${head}
void main() {
    vPaint = vec4(color); vArt = uv;
    #include <skinbase_vertex>
    vec3 objectNormal = normal;
    #include <skinnormal_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    vec4 at = modelMatrix * vec4(transformed, 1.0);
    ${bend}
    vWorld = at.xyz;
    vN = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
    vec3 transformedNormal = normalize((viewMatrix * vec4(vN, 0.0)).xyz);
    vec4 mvPosition = viewMatrix * at;
    vLamp = lamplight(mvPosition.xyz, transformedNormal);
    gl_Position = projectionMatrix * mvPosition;
    vec4 worldPosition = at;
    #include <shadowmap_vertex>
}`;
      CHEEK = `
uniform float uSide;
uniform vec3 uAhead;
uniform vec3 uMiddle;
float cheek(vec3 at, vec2 spot) {
    if (uSide == 0.0 || spot.y < 1424.0 || spot.y > 1590.0 || abs(spot.x) > 90.0) { return 0.0; }
    // Only the near cheek at first. Close to true profile the far one goes with it, or a strip of it would show past her nose.
    float x = spot.x * sign(uSide), part = abs(uSide) * (x < 0.0 ? smoothstep(0.86, 1.0, abs(uSide)) : 1.0);
    x = abs(x);
    // How far forward the side drawing has the eye, and lower down the corner of the mouth.
    float o = x - 19.4, m = x - 14.0, eye = 70.8 - (o < 0.0 ? 1.6 * o : 0.356 * o + 0.0089 * o * o), mouth = 68.7 - (m < 0.0 ? 0.98 * m : 0.45 * m + 0.0080 * m * m) + 2.0 * max(0.0, 6.0 - x);
    // Above the brows her forehead comes forward again.
    float most = mix(mouth, eye, smoothstep(1438.0, 1462.0, spot.y)) + 1.1 * max(0.0, spot.y - 1516.0), ahead = dot(at - uMiddle, uAhead) / dot(uAhead, uAhead) - 6.0;
    return part * max(0.0, ahead - most) * smoothstep(1424.0, 1431.0, spot.y);
}
/** Her far ear draws in to her head: from below its lobe would show under her jaw like a bump on it. */
float tuck(vec3 at, vec2 spot) {
    return spot.x > 200.0 && spot.y > 1400.0 ? 0.35 * smoothstep(-0.70, -0.80, dot(normalize(at - uMiddle), normalize(cameraPosition - uMiddle))) : 0.0;
}`;
      inkOf = (face, bend = "") => new ShaderMaterial({
        uniforms: { uPixel: light.uPixel, uTurned: TURNED, uSide: SIDE, uAhead: AHEAD, uMiddle: MIDDLE, uFace: { value: face } },
        side: BackSide,
        vertexColors: true,
        vertexShader: `
#include <common>
#include <skinning_pars_vertex>
${CHEEK}
uniform float uPixel;
uniform float uTurned;
uniform float uFace;
varying vec4 vPaint;
varying float vShown;
void main() {
    vPaint = vec4(color);
    #include <skinbase_vertex>
    vec3 objectNormal = normal;
    #include <skinnormal_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    vec4 at = modelMatrix * vec4(transformed, 1.0);
    ${bend}
    vec3 n = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
    float far = distance(cameraPosition, at.xyz);
    vShown = 1.0;
    if (uFace > 0.5) {
        // Nose and lips, known by their place on her face in millimetres, have a line only when she is seen from the side: from the front one that comes and
        // goes there reads as dirt. The tip of her nose gets it first, bridge and lips when she is nearly in profile.
        float nose = smoothstep(1420.0, 1425.0, uv.y) * smoothstep(1487.0, 1480.0, uv.y) * smoothstep(20.0, 15.0, abs(uv.x)), tip = smoothstep(17.0, 7.0, abs(uv.y - 1460.0));
        vShown = mix(1.0, smoothstep(mix(0.80, 0.22, tip), mix(1.0, 0.42, tip), uTurned), nose);
        // The middle of the cheek toward the viewer needs none. It is pressed back, and from afar, where the outline is thick, that would come through as a
        // line under her eye. From well to the side the hollow beside her nose is part of it. The edge of her jaw keeps its line.
        float x = uv.x * sign(uSide), above = smoothstep(1410.0, 1413.0, uv.y - 0.6 * x), aside = abs(uSide);
        float hollow = smoothstep(6.0, 8.0, x) * smoothstep(1478.0, 1475.0, uv.y) * smoothstep(0.88, 0.97, aside), middle = smoothstep(13.0, 16.0, x) * smoothstep(1524.0, 1518.0, uv.y) * smoothstep(0.02, 0.15, aside);
        vShown *= 1.0 - smoothstep(66.0, 60.0, x) * above * max(hollow, middle);
        // Where her ear grows out of her head it has none, in front and behind.
        if (uv.x > 200.0 && uv.y > 1400.0) { float across = uv.x - 300.0; vShown *= across > -22.0 ? smoothstep(9.0, 4.0, across) : smoothstep(-53.0, -48.0, across); }
        // The outline goes back with her cheeks, or it would stand out past them.
        at.xyz -= uAhead * cheek(at.xyz, uv);
        at.xyz = mix(at.xyz, uMiddle, tuck(at.xyz, uv));
    }
    at.xyz += n * clamp(far * uPixel * 1.6, 0.0004, 0.006) * vShown;
    gl_Position = projectionMatrix * viewMatrix * at;
}`,
        fragmentShader: `
varying vec4 vPaint;
varying float vShown;
void main() {
    // The crease by her ear has none (skin open 0.845 to 0.90).
    if (vShown < 0.30 || (vPaint.a > 0.845 / 4.0 && vPaint.a < 0.90 / 4.0)) { discard; }
    float skin = step(vPaint.a, 0.2499);
    vec3 c = mix(vPaint.rgb * 0.06 + vec3(0.0040, 0.0045, 0.0085), vPaint.rgb * vec3(0.16, 0.07, 0.06) + vec3(0.030, 0.012, 0.012), skin);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
}`
      });
      ink = inkOf(0);
      faceInk = inkOf(1);
      hairInk = inkOf(0, BEND);
    }
  });

  // upstream/src/player/look.ts
  function sheet(t) {
    t.encoding = window.THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }
  function paintPilot(model) {
    const head = model.getObjectByName("Head"), found = [];
    if (head === void 0 || head === null) {
      throw new Error("she has no head");
    }
    const face = new Face(head, model), skin = toonFace(face);
    const torso = toon(PAINT4, sheet(assets.texture("assets/textures/clear.png"))), legs = toon(PAINT3, sheet(assets.texture("assets/textures/legs.png")));
    const coat = toon(PAINT, sheet(assets.texture("assets/textures/coat.png"))), hair = toon(PAINT2, sheet(assets.texture("assets/textures/clear.png")), BEND);
    model.traverse((o) => {
      if (o instanceof Mesh) {
        found.push(o);
      }
    });
    for (const m of found) {
      m.frustumCulled = false;
      if (m.name === "Face") {
        dress(m, skin);
      } else {
        dress(m, m.name === "Torso" ? torso : m.name === "Legs" || m.name === "Pistol" ? legs : m.name === "Coat" ? coat : hair);
      }
    }
    const shine = (light2) => {
      skin.uniforms.uAura.value.copy(light2);
      for (const m of [torso, legs, coat, hair]) {
        m.uniforms.uAura.value.copy(light2);
      }
    };
    return { face, meshes: found, shine, gear: legs };
  }
  var init_look = __esm({
    "upstream/src/player/look.ts"() {
      init_three_shim();
      init_clay_shim();
      init_face();
      init_coat();
      init_hair();
      init_legs();
      init_torso();
      init_toon();
    }
  });

  // upstream/src/player/springs.ts
  function smooth(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  var BEADS, BARS, FULL, NONE, ACROSS, HIGHEST, KEEP, SINK, SHARE, APART, FALL2, GATHER, DIP, RISE2, SLIPS, CLOSE, PARTS, HEM, chestAt, forward, left, towards, side, hand, nextTurn, DOWN, base, here, goal, dir, push, breeze, down, q, above, held, combed, arc, from, to, placed, lifted, up, out, hinge, root, near, samples, bars, Relief, CELL, SIDEWAYS, LOWEST, WIDE, HIGH, NOTHING, Springs;
  var init_springs = __esm({
    "upstream/src/player/springs.ts"() {
      init_three_shim();
      BEADS = 8;
      BARS = 28;
      FULL = Math.cos(0.56);
      NONE = Math.cos(1.2);
      ACROSS = 1.09;
      HIGHEST = 1.5;
      KEEP = 0.35;
      SINK = 13;
      SHARE = 0.42;
      APART = 0.74;
      FALL2 = 0.5;
      GATHER = 0.8;
      DIP = 0.02;
      RISE2 = 0.045;
      SLIPS = [0.035, 0.095];
      CLOSE = 0.022;
      PARTS = [0.5, 1];
      HEM = 1.15;
      chestAt = new Vector3();
      forward = new Vector3();
      left = new Vector3();
      towards = new Quaternion();
      side = new Vector3();
      hand = new Vector3();
      nextTurn = new Quaternion();
      DOWN = new Vector3(0, -1, 0);
      base = new Vector3();
      here = new Vector3();
      goal = new Vector3();
      dir = new Vector3();
      push = new Vector3();
      breeze = new Vector3();
      down = new Vector3();
      q = new Quaternion();
      above = new Quaternion();
      held = new Quaternion();
      combed = new Quaternion();
      arc = new Quaternion();
      from = new Vector3();
      to = new Vector3();
      placed = new Quaternion();
      lifted = new Quaternion();
      up = new Vector3();
      out = new Vector3();
      hinge = new Vector3();
      root = new Vector2();
      near = [];
      samples = [];
      bars = [];
      Relief = class {
        constructor(on, from2) {
          __publicField(this, "depth", []);
          const at = on.geometry.getAttribute("position");
          if (at === void 0) {
            throw new Error("no places in " + on.name);
          }
          for (let i = 0; i < WIDE * HIGH; i++) {
            this.depth.push(NOTHING);
          }
          const p = new Vector3();
          for (let i = 0; i < at.count; i++) {
            p.set(at.getX(i), at.getY(i), at.getZ(i)).applyMatrix4(on.matrixWorld).sub(from2);
            const x = Math.round((p.x + SIDEWAYS) / CELL), y = Math.round((p.y - LOWEST) / CELL);
            if (x >= 0 && x < WIDE && y >= 0 && y < HIGH) {
              this.depth[y * WIDE + x] = Math.max(this.depth[y * WIDE + x], p.z);
            }
          }
          for (let turn = 0; turn < 3; turn++) {
            const was = this.depth.slice();
            for (let y = 1; y + 1 < HIGH; y++) {
              for (let x = 1; x + 1 < WIDE; x++) {
                let sum = 0;
                for (let j = -1; j <= 1; j++) {
                  for (let i = -1; i <= 1; i++) {
                    sum += was[(y + j) * WIDE + x + i] * (2 - Math.abs(i)) * (2 - Math.abs(j));
                  }
                }
                this.depth[y * WIDE + x] = sum / 16;
              }
            }
          }
        }
        at(x, y) {
          const u = Math.max(0, Math.min(WIDE - 1.001, (x + SIDEWAYS) / CELL)), v = Math.max(0, Math.min(HIGH - 1.001, (y - LOWEST) / CELL)), i = Math.floor(u), j = Math.floor(v), k = j * WIDE + i, a = u - i, b = v - j;
          return (this.depth[k] * (1 - a) + this.depth[k + 1] * a) * (1 - b) + (this.depth[k + WIDE] * (1 - a) + this.depth[k + WIDE + 1] * a) * b;
        }
      };
      CELL = 8e-3;
      SIDEWAYS = 0.16;
      LOWEST = -0.1;
      WIDE = 41;
      HIGH = 48;
      NOTHING = -0.06;
      Springs = class {
        /** Build while the model still stands in the pose it was made in. */
        constructor(model, swings, chest) {
          __publicField(this, "strands", []);
          /** Chains and the one beside each that it may not pass, from the middle of a skirt outward. */
          __publicField(this, "edges", []);
          __publicField(this, "ends", /* @__PURE__ */ new Map());
          __publicField(this, "travel", new Vector3());
          __publicField(this, "ready", false);
          __publicField(this, "chestRest", new Quaternion());
          __publicField(this, "chest");
          __publicField(this, "reliefs", /* @__PURE__ */ new Map());
          model.updateMatrixWorld(true);
          this.chest = chest;
          chest.getWorldPosition(chestAt);
          chest.getWorldQuaternion(this.chestRest).invert();
          for (const swing of swings) {
            for (const l of [...swing.inside ?? [], ...swing.outside ?? []]) {
              this.ends.set(l, [0, 0, 0, 0, 0, 0]);
            }
            if (swing.lies !== void 0 && !this.reliefs.has(swing.lies.on)) {
              this.reliefs.set(swing.lies.on, new Relief(swing.lies.on, chestAt));
            }
            const middle = new Vector3();
            for (const name of swing.chains) {
              middle.addScaledVector(model.getObjectByName(name + "_0").getWorldPosition(from), 1 / swing.chains.length);
            }
            const ring = [];
            for (const name of swing.chains) {
              const bones = [];
              for (let i = 0; ; i++) {
                const b = model.getObjectByName(`${name}_${i}`);
                if (b === void 0 || b === null) {
                  break;
                }
                bones.push(b);
              }
              if (bones.length < 2) {
                throw new Error("no chain called " + name);
              }
              const parent = bones[0].parent;
              if (parent === void 0 || parent === null) {
                throw new Error(name + " hangs on nothing");
              }
              const n = bones.length - 1, grown = parent.getWorldScale(new Vector3()).x, strand = { parent, bones, swing, rest: [], reach: [], length: [], at: [], speed: [], upright: parent.getWorldQuaternion(new Quaternion()).invert(), hub: parent.worldToLocal(middle.clone()), out: bones[n].getWorldPosition(new Vector3()).sub(bones[0].getWorldPosition(from)).setY(0).normalize(), made: [], lift: [], beside: [], under: [], apart: [], row: ring.length, across: [], stood: [], place: [], before: [] };
              for (let i = 0; i < n; i++) {
                strand.rest.push(bones[i].quaternion.clone());
                strand.reach.push(bones[i + 1].position.clone().multiplyScalar(grown));
                strand.length.push(bones[i + 1].position.length() * grown);
                strand.at.push(new Vector3());
                strand.speed.push(new Vector3());
                strand.lift.push(0);
                bones[i + 1].getWorldPosition(dir);
                strand.across.push(dir.x - chestAt.x);
                dir.sub(bones[i].getWorldPosition(from));
                strand.made.push(Math.atan2(dir.dot(strand.out), -dir.y));
              }
              if (swing.lies !== void 0) {
                const relief = this.reliefs.get(swing.lies.on), place = strand.place;
                for (const b of bones) {
                  place.push(b.getWorldPosition(new Vector3()).sub(chestAt));
                  strand.stood.push(b.getWorldQuaternion(new Quaternion()));
                }
                for (let i = 0; i < n; i++) {
                  strand.before.push(PARTS.map((t) => {
                    const p = from.lerpVectors(place[i], place[i + 1], t);
                    return Math.min(CLOSE, p.z - relief.at(p.x, p.y));
                  }));
                }
              }
              this.strands.push(strand);
              ring.push(strand);
            }
            if (swing.inside !== void 0) {
              ring.forEach((k, i) => {
                k.beside.push(ring[(i + 1) % ring.length].lift, ring[(i + ring.length - 1) % ring.length].lift);
              });
            }
            if (swing.open === true) {
              const mid = (ring.length - 1) / 2;
              for (const [i, k] of ring.entries()) {
                if (Math.abs(i - mid) < 1) {
                  continue;
                }
                const inner = ring[i < mid ? i + 1 : i - 1];
                for (let j = 1; j < k.bones.length; j++) {
                  k.apart.push(k.bones[j].getWorldPosition(new Vector3()).sub(inner.bones[j].getWorldPosition(from)));
                }
                this.edges.push([k, inner]);
              }
              this.edges.sort((a, b) => Math.abs(ring.indexOf(a[0]) - mid) - Math.abs(ring.indexOf(b[0]) - mid));
            }
            for (const name of swing.over ?? []) {
              const below = this.strands.find((k) => k.bones[0].name === name + "_0");
              if (below === void 0) {
                throw new Error("no chain called " + name);
              }
              for (const k of ring) {
                k.under.push(below.lift);
              }
            }
          }
        }
        /** `feet` is where she stands and `velocity` how she travels. `gust` blows everything outward for a moment. */
        update(feet, velocity, gust, clock, dt) {
          if (dt <= 0) {
            return;
          }
          const h = Math.min(dt, 0.05), steps = Math.max(1, Math.ceil(h / 85e-4)), s = h / steps;
          this.ends.forEach((e, l) => {
            l.a.getWorldPosition(from);
            l.b.getWorldPosition(to);
            e[0] = from.x - feet.x;
            e[1] = from.y - feet.y;
            e[2] = from.z - feet.z;
            e[3] = to.x - feet.x;
            e[4] = to.y - feet.y;
            e[5] = to.z - feet.z;
          });
          this.chest.getWorldPosition(chestAt).sub(feet);
          this.chest.getWorldQuaternion(towards).multiply(this.chestRest);
          forward.set(0, 0, 1).applyQuaternion(towards);
          left.set(1, 0, 0).applyQuaternion(towards);
          push.copy(velocity).sub(this.travel);
          push.y *= 0.35;
          this.travel.copy(velocity);
          for (const k of this.strands) {
            const w = k.swing, n = k.at.length, lies = w.lies, relief = lies === void 0 ? void 0 : this.reliefs.get(lies.on);
            k.parent.getWorldQuaternion(above);
            if (w.guide !== void 0) {
              combed.copy(above);
            }
            down.copy(DOWN).applyQuaternion(held.copy(above).multiply(k.upright)).sub(DOWN).multiplyScalar(-w.weight);
            k.bones[0].getWorldPosition(base).sub(feet);
            const laid = w.inside !== void 0 || w.over !== void 0;
            if (laid) {
              this.feel(k, w.inside ?? [], feet);
            }
            for (let i = 0; i < n; i++) {
              const x = k.at[i], v = k.speed[i], tip = n === 1 ? 1 : i / (n - 1), stiff = w.stiff + (w.loose - w.stiff) * tip, free = 0.35 + 0.65 * tip, r = k.length[i];
              held.copy(above).multiply(k.rest[i]);
              if (w.guide !== void 0) {
                held.slerp(combed.multiply(k.rest[i]), 0.1);
              }
              goal.copy(k.reach[i]).applyQuaternion(held);
              let slip = 0;
              if (lies !== void 0) {
                dir.copy(k.place[i + 1]).applyQuaternion(towards).add(chestAt).sub(base);
                const ahead = goal.dot(forward) - dir.dot(forward), beside = goal.dot(left) - dir.dot(left);
                slip = smooth(SLIPS[0], SLIPS[1], Math.hypot(ahead, beside));
                const hold = lies.hold[i] * (1 - 0.4 * slip);
                held.slerp(q.copy(towards).multiply(k.stood[i]), hold);
                goal.copy(k.reach[i]).applyQuaternion(held).lerp(dir, hold).setLength(r);
              }
              goal.add(base);
              if (!this.ready) {
                x.copy(goal);
                v.set(0, 0, 0);
              }
              v.addScaledVector(push, -w.inertia * free);
              const p = clock * 1.15 + goal.x * 3.1 + goal.z * 2.3 - goal.y * 1.7;
              breeze.set(Math.sin(p) * 0.46 + Math.sin(p * 2.3 + 1) * 0.2 + 0.16, Math.sin(p * 1.4) * 0.08, Math.cos(p * 0.8) * 0.28);
              breeze.x -= velocity.x;
              breeze.y -= velocity.y * 0.3;
              breeze.z -= velocity.z;
              if (gust > 0.01) {
                const l = Math.max(0.05, Math.hypot(goal.x, goal.z));
                breeze.x += goal.x / l * gust * 5;
                breeze.z += goal.z / l * gust * 5;
                breeze.y += gust * 1.6;
              }
              for (let c = 0; c < steps; c++) {
                dir.copy(goal).sub(x).multiplyScalar(stiff * stiff).addScaledVector(v, -2 * w.damping * stiff).addScaledVector(breeze, w.air * free).addScaledVector(down, free);
                v.addScaledVector(dir, s);
                here.copy(x).addScaledVector(v, s);
                here.sub(base).normalize();
                dir.copy(goal).sub(base).multiplyScalar(1 / r);
                const bend = Math.acos(Math.max(-1, Math.min(1, dir.dot(here))));
                if (bend > w.limit) {
                  here.lerp(dir, 1 - w.limit / bend).normalize();
                }
                if (w.guide !== void 0) {
                  this.comb(k, i, w.guide.depth[i]);
                }
                if (lies !== void 0 && relief !== void 0) {
                  this.rest(k, i, relief, lies.loose[i], lies.aside[i] + 0.012 * slip);
                }
                here.multiplyScalar(r).add(base);
                v.copy(here).sub(x).multiplyScalar(1 / s);
                x.copy(here);
              }
              dir.copy(k.reach[i]).applyQuaternion(held).normalize();
              here.copy(x).sub(base).normalize();
              base.copy(x);
              arc.setFromUnitVectors(dir, here);
              q.copy(arc).multiply(held);
              if (!laid) {
                k.bones[i].quaternion.copy(above.invert()).multiply(q);
              } else {
                lifted.setFromAxisAngle(hinge, this.lay(k, i, dt)).multiply(q);
                k.bones[i].quaternion.copy(placed.invert()).multiply(lifted);
                placed.copy(lifted);
              }
              above.copy(q);
            }
          }
          for (const [k, inner] of this.edges) {
            this.part(k, inner);
          }
          this.ready = true;
        }
        /** Keep a swinging joint in the half-space outside the cloth. Project on the circle of
         * contact so restoring the length cannot send the hair back through the shoulder. */
        comb(k, i, depth) {
          const r = k.length[i], x = k.across[i];
          side.copy(base).sub(chestAt);
          const along2 = side.dot(left), drift = along2 + r * here.dot(left) - x;
          const outside = (k.row === 0 || k.row === k.swing.chains.length - 1) && drift * x > 0;
          const room = outside ? 0.016 + i * 0.02 : 0.032 + i * 0.045;
          if (Math.abs(drift) > room) {
            here.addScaledVector(left, (Math.sign(drift) * room - drift) / r).normalize();
          }
          if (i < 2) {
            depth -= smooth(0.18, 0.54, -forward.y) * 0.022;
          }
          const stop = (depth - side.dot(forward)) / r;
          if (here.dot(forward) > stop) {
            this.level(stop);
          }
        }
        /** Lays a bone on her chest: as far before it as it was made, wherever it slides to, and at its end `loose` more at most. */
        rest(k, i, relief, loose, aside) {
          const r = k.length[i], place = k.place[i + 1];
          side.copy(base).sub(chestAt);
          up.crossVectors(forward, left);
          const x = side.dot(left), y = side.dot(up), z = side.dot(forward), drift = x + r * here.dot(left) - place.x;
          here.addScaledVector(left, (Math.tanh(drift / aside) * aside - drift) / r).normalize();
          const over = r * here.dot(left), rise = r * here.dot(up);
          let least = place.z - (i < 2 ? DIP : DIP * 0.35);
          for (const [j, t] of PARTS.entries()) {
            if (i < 2 && t < 1) {
              continue;
            }
            least = Math.max(least, (relief.at(x + over * t, y + rise * t) + k.before[i][j] - z * (1 - t)) / t);
          }
          const half = loose / 2, middle = Math.min(place.z + RISE2, least) + half - z;
          this.level((middle + half * Math.tanh((r * here.dot(forward) - middle) / half)) / r);
        }
        /** Turns `here` until it reaches so far along her chest's forward axis. */
        level(z) {
          const t = Math.max(-0.94, Math.min(0.94, z));
          here.addScaledVector(forward, -here.dot(forward)).setLength(Math.sqrt(1 - t * t)).addScaledVector(forward, t);
        }
        /** Pushes a chain back to its own side of the one beside it. */
        part(k, inner) {
          k.parent.getWorldQuaternion(placed);
          arc.copy(placed).multiply(k.upright);
          k.bones[0].getWorldPosition(from);
          for (let j = 0; j < k.at.length; j++) {
            here.copy(k.reach[j]).applyQuaternion(lifted.copy(placed).multiply(k.bones[j].quaternion));
            to.copy(from).add(here);
            dir.copy(k.apart[j]).applyQuaternion(arc);
            const wide = dir.length(), miss = wide * APART - to.dot(dir.multiplyScalar(1 / wide)) + inner.bones[j + 1].getWorldPosition(goal).dot(dir);
            if (miss > 0) {
              goal.copy(to).addScaledVector(dir, miss).sub(from).normalize();
              lifted.premultiply(q.setFromUnitVectors(here.normalize(), goal));
              k.bones[j].quaternion.copy(placed.invert()).multiply(lifted);
              to.copy(from).addScaledVector(goal, k.length[j]);
            }
            const edge = k.swing.chains.length - 1 - k.row, glove = k.swing.glove;
            if (j === 0 && edge < 3 && glove !== void 0) {
              glove.getWorldPosition(hand).sub(from);
              const touch = smooth(0.045, -0.045, hand.dot(up.copy(DOWN).negate().applyQuaternion(arc)));
              side.set(-1, 0, 0).applyQuaternion(arc);
              const span = here.copy(to).sub(from).dot(side);
              const tuck = touch * Math.max(0, span - (edge === 0 ? 0.022 : 0.029));
              if (tuck > 0) {
                nextTurn.copy(lifted).multiply(k.bones[1].quaternion);
                goal.copy(here).addScaledVector(side, -tuck).normalize();
                lifted.premultiply(q.setFromUnitVectors(here.normalize(), goal));
                k.bones[0].quaternion.copy(placed.invert()).multiply(lifted);
                k.bones[1].quaternion.copy(held.copy(lifted).invert()).multiply(nextTurn);
                to.copy(from).addScaledVector(goal, k.length[0]);
              }
            }
            placed.copy(lifted);
            from.copy(to);
          }
        }
        /** Before a strand is laid over the limbs inside its ring: which way is out, and the balls that lie on its side. */
        feel(k, inside, feet) {
          placed.copy(above);
          held.copy(above).multiply(k.upright);
          up.copy(DOWN).applyQuaternion(held).negate();
          out.copy(k.out).applyQuaternion(held);
          hinge.crossVectors(out, up);
          k.parent.localToWorld(from.copy(k.hub)).sub(feet);
          root.x = to.copy(base).sub(from).dot(out);
          root.y = to.dot(up);
          if (k.row === 0) {
            samples.length = 0;
            for (const l of inside) {
              const e = this.ends.get(l), tip = l.tip ?? l.r;
              for (let j = 0; j < BEADS; j++) {
                const t = j / (BEADS - 1);
                to.set(e[0] + (e[3] - e[0]) * t, e[1] + (e[4] - e[1]) * t, e[2] + (e[5] - e[2]) * t).sub(from);
                const y = to.dot(up), far = to.addScaledVector(up, -y).length();
                samples.push(to.x, to.y, to.z, y, far, l.r + (tip - l.r) * t, j === 0 ? 1 : 0);
              }
            }
          }
          near.length = 0;
          for (let j = 0; j < samples.length; j += 7) {
            const x = samples[j] * out.x + samples[j + 1] * out.y + samples[j + 2] * out.z, far = samples[j + 4];
            if (x <= NONE * far) {
              continue;
            }
            near.push(Math.min(far, x * ACROSS), samples[j + 3], samples[j + 5], smooth(NONE, FULL, x / far), samples[j + 6]);
          }
          bars.length = 0;
          for (const l of k.swing.outside ?? []) {
            const e = this.ends.get(l);
            for (let j = 0; j < BARS; j++) {
              const t = j / (BARS - 1);
              to.set(e[0] + (e[3] - e[0]) * t, e[1] + (e[4] - e[1]) * t, e[2] + (e[5] - e[2]) * t).sub(from);
              const y = to.dot(up), far = to.addScaledVector(up, -y).length(), share = smooth(NONE, FULL, to.dot(out) / Math.max(1e-6, far));
              if (share > 0) {
                bars.push(far, y, l.r + (k.swing.spare ?? 0), share);
              }
            }
          }
        }
        /** How far bone `i` has to turn outward from where it swings, `here`, to clear the balls. Moves `root` on to the end of the bone. */
        lay(k, i, dt) {
          const last = i === k.at.length - 1, long = k.length[i] * (last ? HEM : 1), gap = (k.swing.clear ?? 0) * (i === 0 ? GATHER : 1), flat = here.dot(out), drop = -here.dot(up), free = Math.atan2(flat, drop);
          let need = i === 0 ? 0 : k.lift[i - 1] * KEEP;
          for (const b of k.beside) {
            need = Math.max(need, b[i] * SHARE);
          }
          for (let j = 0; j < near.length; j += 5) {
            const x = near[j] - root.x, y = root.y - near[j + 1], r = near[j + 2] + gap, far = Math.hypot(x, y);
            if (far >= long + r) {
              continue;
            }
            const along2 = Math.sqrt(Math.max(0, far * far - r * r)), side2 = along2 <= long ? Math.asin(Math.min(1, r / Math.max(1e-6, far))) : Math.acos(Math.min(1, (far * far + long * long - r * r) / (2 * far * long)));
            let turn2 = Math.atan2(x, y) + side2;
            if (near[j + 4] === 1) {
              turn2 = Math.min(turn2, k.made[i]);
            }
            need = Math.max(need, (turn2 - free) * near[j + 3] * smooth(0, 0.35 * long, along2) * Math.min(1, (long + r - far) / r));
          }
          need = Math.max(0, Math.min(HIGHEST - free, need));
          for (const b of k.under) {
            need = Math.max(need, i < b.length ? b[i] : b[b.length - 1] * FALL2);
          }
          k.lift[i] = need + Math.max(0, k.lift[i] - need) * Math.exp(-SINK * dt);
          let less = 0;
          for (let j = 0; j < bars.length; j += 4) {
            const x = bars[j] - root.x, y = root.y - bars[j + 1], r = bars[j + 2], far = Math.hypot(x, y);
            if (far >= long + r || far <= r) {
              continue;
            }
            const along2 = Math.sqrt(far * far - r * r), side2 = along2 <= long ? Math.asin(r / far) : Math.acos(Math.min(1, (far * far + long * long - r * r) / (2 * far * long)));
            less = Math.max(less, (free + k.lift[i] - Math.atan2(x, y) + side2) * bars[j + 3] * smooth(0, 0.35 * long, along2) * Math.min(1, (long + r - far) / r));
          }
          k.lift[i] -= less;
          const turn = free + k.lift[i], reach = Math.hypot(flat, drop) * k.length[i];
          root.x += Math.sin(turn) * reach;
          root.y -= Math.cos(turn) * reach;
          return k.lift[i];
        }
      };
    }
  });

  // pilot-adapter.ts
  var require_pilot_adapter = __commonJS({
    "pilot-adapter.ts"() {
      init_three_shim();
      init_gaits();
      init_knees();
      init_look();
      init_springs();
      init_toon();
      init_face();
      init_light();
      var id = "anime-pilot";
      var asset = "assets/anime-pilot/pilot.glb";
      var required = ["Idle_Loop", ...GAITS.map((g) => g.name), "Jump_Start", "Jump_Loop", "Jump_Land", "Dash", "Shot", "Run_Shot", "Guard", "Helm_Loop", "Helm_Left", "Helm_Right", "Idle_Glove", "Idle_Look", "Lean_None", "Lean_Ahead", "Lean_Back", "Bank_None", "Bank_Left", "Bank_Right", "Drift", "Shot_Next", "Run_Next", "Run_Guard"];
      var source;
      var error;
      var load = async () => {
        try {
          const gltf = await new window.BattleGLTF.GLTFLoader().loadAsync(asset);
          const root2 = gltf.scene, clips = new Set(gltf.animations.map((a) => a.name));
          const meshes = ["Torso", "Legs", "Coat", "Face", "Hair", "Pistol"];
          if (!required.every((c) => clips.has(c)) || !meshes.every((n) => root2.getObjectByName(n)?.isSkinnedMesh) || !["Head", "pelvis", "spine_03", "hand_l", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"].every((n) => root2.getObjectByName(n)?.isBone)) throw new Error("Anime Pilot: rig, mesh ou clipes originais ausentes");
          for (const n of meshes) {
            const m = root2.getObjectByName(n);
            if (m.geometry.attributes.color?.itemSize !== 4 || !m.geometry.attributes.uv) throw new Error("Anime Pilot: atributos originais de pintura ausentes");
          }
          source = gltf;
          return true;
        } catch (e) {
          error = String(e);
          return false;
        }
      };
      function create(botIndex = -1) {
        if (!source) throw new Error("Anime Pilot ainda n\xE3o foi instalado: " + error);
        const group = new Group(), model = window.BattleGLTF.clone(source.scene);
        group.add(model);
        const bone = (n) => {
          const b = model.getObjectByName(n);
          if (!b) throw new Error("Anime Pilot: " + n);
          return b;
        };
        const limb = (a, b, r, tip) => ({ a: bone(a), b: bone(b), r, tip });
        const chains = (prefix) => {
          let out2 = [];
          model.traverse((o) => {
            if (o.isBone && o.name.startsWith(prefix) && o.name.endsWith("_0")) out2.push(o.name.slice(0, -2));
          });
          return out2;
        };
        model.traverse((o) => {
          if (o.geometry) o.userData.sharedBattleGeometry = true;
        });
        const motion=PilotMotion.bind(model,group,bone);
        const { face, meshes } = paintPilot(model), knees = new Knees(model);
        const applyLook=botIndex<0?PilotStyle.bind(model):null;
        if(botIndex>=0){
          const palette=[[0xffcf35,0x1f977c],[0xff73bc,0x842341],[0xfba94b,0x235399],[0xbb8aff,0x67478f]];
          const colors=palette[botIndex%palette.length];
          model.traverse(m=>{
            if(/^Coat|^Pistol/.test(m.name))m.visible=false;
            if(!['Hair','Torso','Legs'].includes(m.name))return;
            const mat=m.material;
            mat.uniforms.botTint={value:new THREE.Color(colors[m.name==='Hair'?0:1])};
            mat.fragmentShader='uniform vec3 botTint;\n'+mat.fragmentShader.replace('gl_FragColor = vec4(c, 1.0);',
              'c = mix(c,botTint * (0.28 + 1.45 * sqrt(max(0.,dot(c, vec3(.3,.59,.11))))), (1.-skin)*.89); gl_FragColor = vec4(c,1.);');
          });
        }
        const springs = botIndex>=0 ? null : new Springs(model, [
          { chains: chains("coat"), stiff: 15, loose: 9, damping: 0.5, air: 1.15, inertia: 0.29, weight: 5, limit: 0.19, clear: 0.026, open: true, inside: [limb("thigh_l", "calf_l", 0.08, 0.062), limb("thigh_r", "calf_r", 0.08, 0.062), limb("calf_l", "foot_l", 0.066, 0.059), limb("calf_r", "foot_r", 0.066, 0.059)] },


        ], bone("spine_03"));
        const mixer = new AnimationMixer(model);
        const actions = new Map(source.animations.map((c) => [c.name, mixer.clipAction(c)]));
        const oneShot = /* @__PURE__ */ new Set(["Jump_Start", "Jump_Land", "Dash", "Shot", "Shot_Next", "Guard", "Idle_Glove", "Idle_Look", "Run_Shot", "Run_Guard"]);
        let current = "", clock = 0, airborne = false, wasRecoil = false, wasGuard = false, seat = false;
        const speed = new Vector3(), prev = new Vector3(), feet = new Vector3(), head = bone("Head");
        let gaitSpeed=0,gaitRate=1,gaitInit=false,stride=0;
        const mats = [];
        model.traverse((m) => {
          if (!m.isMesh) return;
          m.userData.sharedBattleGeometry = true;
          const a = m.material;
          if (!mats.includes(a)) mats.push(a);
        });
        const gunMount = new Group();
        gunMount.name = "AnimePilotInventorySocket";
        bone("hand_l").add(gunMount);
        gunMount.visible = false;
        const grip = new Quaternion(0, Math.SQRT1_2, Math.SQRT1_2, 0);
        gunMount.quaternion.copy(grip);
        gunMount.position.set(-0.018, 0.065, 0.064).applyQuaternion(grip);
        const upper = new AnimationMixer(model), raise = upper.clipAction(source.animations.find((a) => a.name === "Run_Shot"));
        const spine = bone("spine_01"), hand2 = bone("hand_l");
        const qParent = new Quaternion(), qAim = new Quaternion(), qOffset = new Quaternion(), qHand = new Quaternion();
        const axisX = new Vector3(1, 0, 0);
        function align(pitch) {
          group.updateMatrixWorld(true);
          spine.parent.getWorldQuaternion(qParent);
          hand2.getWorldQuaternion(qHand).multiply(grip);
          group.getWorldQuaternion(qAim).multiply(qOffset.setFromAxisAngle(axisX, -pitch));
          const local = qParent.clone().invert().multiply(qAim).multiply(qHand.invert()).multiply(qParent);
          spine.quaternion.premultiply(local);
        }
        // Third-person long guns. Restore local animation before the next mixer pass.
        const wp=n=>n.getWorldPosition(new Vector3()), wq=n=>n.getWorldQuaternion(new Quaternion());
        const arms=['r','l'].map(s=>['upperarm','lowerarm','hand','middle_01'].map(k=>bone(k+'_'+s)));
        const socketHome=gunMount.position.clone();
        let restorePose=null;
        function rotateWorld(n,q){n.quaternion.copy(wq(n.parent).invert().multiply(q));}
        function point(a,b,p){
          const start=wp(a);
          rotateWorld(a,new Quaternion().setFromUnitVectors(wp(b).sub(start).normalize(),p.clone().sub(start).normalize()).multiply(wq(a)));
        }
        // Solve the weapon and both arms together, instead of moving a
        // support socket out of reach after the skeleton has been posed.
        const palmBases=arms.map(([, ,h,f],i)=>{
          const finger=f.position.clone().normalize();
          const suffix=i?'_l':'_r',index=bone('index_01'+suffix),pinky=bone('pinky_01'+suffix);
          const across=index.position.clone().sub(pinky.position).projectOnPlane(finger).normalize();
          const normal=new Vector3().crossVectors(across,finger).normalize();
          return new Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,finger,normal)).invert();
        });
        // Bake a separate pose for each phalanx in the anatomical palm frame.
        // The imported local Z axes do not all bend toward the grip.
        const digits=arms.map(([, ,hand],i)=>{
          const result=[],suffix=i?'_l':'_r';
          for(const name of ['index','middle','ring','pinky']){
            const chain=[1,2,3].map(k=>model.getObjectByName(name+'_0'+k+suffix));
            if(chain.some(n=>!n))continue;
            const parent=palmBases[i].clone();
            const angles=i?[.52,1.38,2.1]:name==='index'?[.23,.70,1.24]:[1.30,2.52,3.14];
            for(let j=0;j<3;j++){
              const n=chain[j],child=chain[j+1];
              if(n.parent!==(j?chain[j-1]:hand))break;
              const pose=n.quaternion.clone();
              const dir=(child||n).position.clone().normalize().applyQuaternion(pose).applyQuaternion(parent);
              const target=new Vector3(0,Math.cos(angles[j]),Math.sin(angles[j]));
              const adjust=new Quaternion().setFromUnitVectors(dir,target);
              pose.premultiply(parent.clone().invert().multiply(adjust).multiply(parent));
              result.push({n,pose});
              parent.multiply(pose);
            }
          }
          return result;
        });
        function armPlan([a,b,h,f],target,along,pole,torso,floor){
          const start=wp(a),len=start.distanceTo(wp(b)),fore=wp(b).distanceTo(wp(h));
          const wrist=target.clone().addScaledVector(along,-wp(h).distanceTo(wp(f))*.58);
          const dir=wrist.clone().sub(start),raw=dir.length(),d=MathUtils.clamp(raw,Math.abs(len-fore)+.002,len+fore-.004);
          if(raw<.0001)dir.copy(torso.front);else dir.normalize();
          const x=(len*len-fore*fore+d*d)/(2*d);
          pole.addScaledVector(dir,-pole.dot(dir));
          if(pole.lengthSq()<.00001)pole.copy(torso.side).addScaledVector(dir,-torso.side.dot(dir));
          pole.normalize();
          const bend=Math.sqrt(Math.max(0,len*len-x*x)),mid=start.clone().addScaledVector(dir,x),end=start.clone().addScaledVector(dir,d);
          const v=new Vector3(),probe=new Vector3();
          const cost=pt=>{
            v.copy(pt).sub(torso.center);
            const a=v.dot(torso.side)/torso.width,b=v.dot(torso.up)/torso.height,c=v.dot(torso.front)/torso.depth;
            const penetration=Math.max(0,1.10-Math.sqrt(a*a+b*b+c*c));
            return penetration*penetration*22+Math.max(0,floor(pt)+.035-pt.y)*12;
          };
          const score=(e,theta)=>{
            let n=Math.abs(theta)*.035+Math.abs(raw-d)*24;
            for(const t of [.38,.62,.86,1])n+=cost(probe.copy(start).lerp(e,t));
            for(const t of [.2,.4,.6,.8,1])n+=cost(probe.copy(e).lerp(end,t))*1.55;
            return n;
          };
          let elbow=mid.clone().addScaledVector(pole,bend),best=score(elbow,0);
          if(best>.05){
            for(const theta of [.4,-.4,.8,-.8,1.25,-1.25,1.75,-1.75,2.4,-2.4,Math.PI]){
              const e=pole.clone().applyAxisAngle(dir,theta).multiplyScalar(bend).add(mid),n=score(e,theta);
              if(n<best){best=n;elbow=e;}if(best<.05)break;
            }
          }
          return {elbow,end,along,score:best,error:Math.abs(raw-d)};
        }
        function applyArm(i,plan,normal){
          const [a,b,h]=arms[i];
          point(a,b,plan.elbow);point(b,h,plan.end);
          const y=plan.along.clone(),z=normal.clone().projectOnPlane(y).normalize(),x=new Vector3().crossVectors(y,z).normalize();
          z.crossVectors(x,y).normalize();
          if(x.lengthSq()>.001)rotateWorld(h,new Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)).multiply(palmBases[i]));
        }
        function twoHands(o,gun){
          const butt=gun.getObjectByName('FZ_butt'),handle=gun.getObjectByName('FZ_grip'),support=gun.getObjectByName('FZ_support'),muzzle=gun.getObjectByName('FZ_muzzle');
          if(!butt||!handle||!support)return;
          const chest=bone("spine_03"),joints=arms.flat().concat(digits.flat().map(d=>d.n),chest,head);
          const saved=joints.map(n=>n.quaternion.clone());
          restorePose=()=>{
            joints.forEach((n,i)=>n.quaternion.copy(saved[i]));
            gunMount.position.copy(socketHome);gunMount.quaternion.copy(grip);
          };
          const travel=!o.aim&&!o.prone?Math.min(1,gaitSpeed/5.7):0;
          const swing=o.aim||o.prone||o.reload?0:stride;
          // Keep the support shoulder forward while allowing a small counter-swing.
          // Counter-rotate the head so the sight direction stays independent.
          {
            const headQ=wq(head),span=wp(arms[1][0]).sub(wp(arms[0][0])).applyQuaternion(wq(group).invert());
            const yaw=Math.atan2(span.z,Math.abs(span.x));
            const stance=o.prone?.32:o.aim?.46:.63+.055*travel+.056*swing;
            const angle=MathUtils.clamp(yaw-stance,-.88,.88)*Math.sign(span.x);
            rotateWorld(chest,new Quaternion().setFromAxisAngle(new Vector3(0,1,0),angle).multiply(wq(chest)));
            rotateWorld(head,headQ);
          }
          const bodyQ=wq(group),base=wp(group),R=wp(arms[0][0]),L=wp(arms[1][0]),shoulders=R.clone().lerp(L,.5);
          const side=R.clone().sub(L).normalize(),up=shoulders.clone().sub(wp(bone('pelvis'))).projectOnPlane(side).normalize();
          const chestFront=new Vector3().crossVectors(side,up).normalize();
          const ahead=new Vector3(0,0,1).applyQuaternion(bodyQ);
          // Derive the chest capsule from the posed skeleton, including prone.
          if(chestFront.dot(ahead)<0&&!o.prone)chestFront.negate();
          const torso={center:shoulders.clone().lerp(wp(bone('pelvis')),.34),side,up,front:chestFront,width:R.distanceTo(L)*.45+.025,height:shoulders.distanceTo(wp(bone('pelvis')))*.46+.055,depth:.15};
          // Kinematic contact: transform the torso plus weapon radius to a unit sphere.
          // Separate the full stock-to-muzzle segment before solving either wrist.
          const rx=torso.width+.036,ry=torso.height+.036,rz=torso.depth+.036;
          const unit=v=>new Vector3(v.dot(side)/rx,v.dot(up)/ry,v.dot(chestFront)/rz);
          function separate(origin,tip){
            if(!tip)return 0;
            const start=unit(origin.clone().sub(torso.center)),line=unit(tip.clone().sub(origin));
            const closest=start.clone().addScaledVector(line,MathUtils.clamp(-start.dot(line)/Math.max(1e-9,line.lengthSq()),0,1));
            const d=closest.length();
            if(d>=1)return 0;
            if(d<1e-6){
              closest.set(1,0,0).projectOnPlane(line.normalize());
              if(closest.lengthSq()<1e-8)closest.set(0,1,0).projectOnPlane(line);
            }
            closest.normalize().multiplyScalar(1.002-d);
            const shift=side.clone().multiplyScalar(closest.x*rx).addScaledVector(up,closest.y*ry).addScaledVector(chestFront,closest.z*rz);
            origin.add(shift);
            return shift.length();
          }
          const floorCache=new Map(),floor=p=>{
            if(o.grounded===false||o.swimming||p.y>base.y+.7)return -Infinity;
            const key=Math.round(p.x*10)+','+Math.round(p.z*10);
            if(floorCache.has(key))return floorCache.get(key);
            let y=base.y;
            if(o.floor){const local=group.worldToLocal(p.clone()),h=o.floor(local.x,local.z);if(Number.isFinite(h))y+=h;}
            else if(typeof game!=='undefined'&&game?.world&&typeof groundAt==='function'){
              const h=groundAt(p.x,p.z,base.y+.18);if(Number.isFinite(h)&&Math.abs(h-base.y)<.65)y=h;
            }
            floorCache.set(key,y);return y;
          };
          const carry=o.running&&!o.aim&&!o.prone;
          const faceCenter=wp(head).addScaledVector(ahead,.028);
          const pitch=MathUtils.clamp((carry?MathUtils.clamp(o.pitch||0,-.38,.22):o.pitch||0)-(o.aim?0: .13+.255*travel+.022*swing)+.025*(o.recoil||0),o.prone?-.38:-1.2,o.prone?.40:1.2);
          const desiredQ=bodyQ.clone();
          if(!o.aim&&!o.prone)desiredQ.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.045+.025*travel));
          desiredQ.multiply(new Quaternion().setFromAxisAngle(axisX,-pitch));
          const local=(x,y,z,q=desiredQ)=>new Vector3(x,y,z).applyQuaternion(q);
          // Anchor to the animated shoulder, not a point between the two arms.
          const desired=R.clone().addScaledVector(ahead,o.prone?.022:.032+.016*travel)
            .add(local(0,o.prone?.065:o.aim?.012:-.038-.012*travel+.005*swing,0,bodyQ));
          // Read sockets from the exact equipped model, with its current scale.
          const offsets=[handle,support,muzzle].map(n=>n?wp(n).sub(wp(butt)).applyQuaternion(wq(gunMount).invert()):null);
          const collision=o.phase==='playing'&&!o.preview&&typeof game!=='undefined'&&game?.world&&typeof equipmentLineClear==='function';
          let best=null;
          // Prefer the natural grip; shift the whole weapon to a mutually
          // reachable pose if either wrist or a solid surface blocks it.
          // Only fold the rifle for obstructions. Never retract through the shoulder.
          const variants=[[0,0,0,0],[0,.035,0,-.12],[0,.06,0,-.38],[0,.08,0,-.78],[0,.10,0,-1.14],[0,0,0,1.05]];
          const [upperL,lowerL,wristL,knuckleL]=arms[1].map(wp);
          // Leave room for elbow flexion when the fore-end is long.
          const reserve=o.prone||o.aim?.025:.036+.006*travel;
          const reach=upperL.distanceTo(lowerL)+lowerL.distanceTo(wristL)-reserve;
          for(const [x,y,z,t] of (o.detail===false?variants.slice(0,5):variants)){
            const q=desiredQ.clone().multiply(new Quaternion().setFromAxisAngle(axisX,t));
            const origin=desired.clone().add(local(x,y,z,bodyQ));
            const axis=offsets[2]?.clone().applyQuaternion(q);
            let contact=0;
            for(let pass=0;pass<4;pass++){
              contact+=separate(origin,axis&&axis.clone().add(origin));
              const deficit=.012-origin.clone().sub(R).dot(ahead);
              if(deficit<=0)break;
              origin.addScaledVector(ahead,deficit);
            }
            const [hand,front,tip]=offsets.map(v=>v?origin.clone().add(v.clone().applyQuaternion(q)):null);
            // Seat the palm on the outside of the rear grip, fingers pointing inward.
            const forward=local(0,0,1,q),right=local(1,0,0,q);
            if(right.dot(side)<0)right.negate();
            const alongR=local(0,.20,1,q).addScaledVector(right,-.16).normalize(),alongL=local(.12,.13,1,q).normalize();
            hand.addScaledVector(right,.025).addScaledVector(forward,-.004);
            // Let the support palm slide along the fore-end before pulling the stock through the shoulder.
            const wristDelta=front.clone().sub(L).addScaledVector(alongL,-.58*wristL.distanceTo(knuckleL));
            const axial=wristDelta.dot(forward),radial2=Math.max(0,wristDelta.lengthSq()-axial*axial);
            const slide=MathUtils.clamp(axial-Math.sqrt(Math.max(0,reach*reach-radial2)),0,Math.min(.15,Math.max(0,front.clone().sub(hand).dot(forward)-.092)));
            front.addScaledVector(forward,-slide);
            const r=armPlan(arms[0],hand,alongR,local(0,-1,-.14,bodyQ).addScaledVector(right,o.prone?.64:.52+.065*swing),torso,floor);
            const l=armPlan(arms[1],front,alongL,local(0,-1,.13,bodyQ).addScaledVector(side,o.prone?-.95:-.55+.06*swing),torso,floor);
            const blocked=!!(collision&&tip&&(!equipmentLineClear(hand,tip,base.y,.045)||equipmentBlocked(front,base.y,.045)||(o.detail!==false&&(!equipmentLineClear(r.elbow,r.end,base.y,.025)||!o.reload&&!equipmentLineClear(l.elbow,l.end,base.y,.025)))));
            const highElbow=Math.max(0,r.elbow.y-R.y+(o.prone?0:.105));
            const nearest=origin.clone().addScaledVector(forward,MathUtils.clamp(faceCenter.clone().sub(origin).dot(forward),0,tip?origin.distanceTo(tip):.6));
            const faceGap=nearest.distanceTo(faceCenter);
            const faceCost=Math.max(0,.143-faceGap)*90;
            const cost=faceCost+contact*2+r.score+r.error*175+highElbow*8+(o.reload?0:l.score)+Math.hypot(x,y,z)*2.2+Math.abs(t)*.25+(blocked?80:0);
            if(!best||cost<best.cost)best={q,origin,r,l,cost,blocked};
            if(!blocked&&faceGap>=.125&&r.error<.008)break;
          }
          const palmIn=local(1,0,0,best.q);
          if(palmIn.dot(side)>0)palmIn.negate();
          applyArm(0,best.r,palmIn);
          if(!o.reload)applyArm(1,best.l,local(0,1,0,best.q));
          digits.forEach((list,i)=>{if(!i||!o.reload)for(const {n,pose} of list){
            n.quaternion.copy(pose);
          }});
          // Independent world transform: correcting the left arm cannot
          // drag the gun away from the right hand.
          rotateWorld(gunMount,best.q);
          gunMount.position.copy(hand2.worldToLocal(wp(gunMount).add(best.origin).sub(wp(butt))));
          return !best.blocked;
        }
        let shotTime = 0.2, raised = false;
        function play(n,fade=.13) {
          if (current === n) return;
          const a = actions.get(n);
          if (!a) return;
          const old=actions.get(current),phase=GAITS.some(g=>g.name===current)&&GAITS.some(g=>g.name===n)&&old?((old.time/old.getClip().duration)%1+1)%1:null;
          old?.fadeOut(fade);
          current = n;
          a.reset().setLoop(oneShot.has(n) ? LoopOnce : LoopRepeat, oneShot.has(n) ? 1 : Infinity);
          if(phase!==null)a.time=phase*a.getClip().duration;
          a.clampWhenFinished = oneShot.has(n);
          a.setEffectiveWeight(1).fadeIn(fade).play();
        }
        function animate(o = {}) {
          if(restorePose){restorePose();restorePose=null;}
          motion.reset();
          const dt = Math.max(0, Math.min(0.1, Number(o.dt) || 0.016));
          clock += dt;
          const air = o.grounded === false, recoil = Number(o.recoil) > 0, guard = !!o.guard;
          const running = !!o.running, moving = !!o.moving;
          const measured=o.preview?(moving?(running?5.7:1.45):0):gaitInit?Math.hypot(group.position.x-prev.x,group.position.z-prev.z)/Math.max(dt,1e-3):0;
          gaitInit=true;
          const vel=measured>18?0:Math.min(12,measured);
          gaitSpeed+=( (moving?vel:0)-gaitSpeed)*(1-Math.exp(-dt*(moving?12:17)));
          if(moving&&gaitSpeed<.55)gaitSpeed=.55;
          o.locomotionSpeed=gaitSpeed;
          let next = "Idle_Loop";
          if (moving) {
            const allowed=running?GAITS:GAITS.filter(g=>g.name!=='Sprint_Loop');
            const candidate=allowed.reduce((a,b)=>Math.abs(b.speed-gaitSpeed)<Math.abs(a.speed-gaitSpeed)?b:a);
            const prior=allowed.find(g=>g.name===current);
            const gait=prior&&Math.abs(prior.speed-gaitSpeed)<=Math.abs(candidate.speed-gaitSpeed)+.42?prior:candidate;
            next=gait.name;
          }
          if (o.previewClip && actions.has(o.previewClip)) next = o.previewClip;
          else if (seat) next = o.steer < -0.12 ? "Helm_Left" : o.steer > 0.12 ? "Helm_Right" : "Helm_Loop";
          else if (o.swimming) next = "Idle_Loop";
          else if (air && !airborne) next = "Jump_Start";
          else if (air) next = current === "Jump_Start" && actions.get(current).isRunning() ? current : "Jump_Loop";
          else if (!air && airborne && !moving) next = "Jump_Land";
          else if (recoil && !wasRecoil && !o.weapon) next = "Shot";
          else if (guard && !wasGuard) next = "Guard";
          else if (o.rollT > 0) next = "Dash";
          else if (oneShot.has(current) && actions.get(current)?.isRunning() && !(moving && current.startsWith('Jump_')) && !(current==='Jump_Land'&&actions.get(current).time>.20)) next = current;
          airborne = air;
          wasGuard = guard;
          if (o.previewClip && oneShot.has(next) && current === next && !actions.get(next)?.isRunning()) current = "";
          const gait=GAITS.find(g=>g.name===next);
          const resumed=moving&&!air&&current.startsWith('Jump_');
          play(next,resumed?.045:gait?.name?.includes('Sprint')?.15:.13);
          // Soften cadence above the authored speed without changing player travel.
          const ratio=gait?gaitSpeed/gait.speed:1;
          const rate=ratio>1?1+.32*Math.tanh((ratio-1)/.32):Math.max(.55,ratio);
          gaitRate+=(rate-gaitRate)*(1-Math.exp(-dt*13));
          if(gait)actions.get(next).setEffectiveTimeScale(gaitRate);
          else actions.get(next)?.setEffectiveTimeScale(1);
          if (raised) raise.stop();
          mixer.update(dt);
          // Carry follows the actual clip phase, including rate changes and fades.
          const step=gait&&moving&&!air&&!o.prone&&!o.aim&&!o.reload
            ? Math.sin(2*Math.PI*actions.get(next).time/actions.get(next).getClip().duration)*Math.min(1,gaitSpeed/4)
            : 0;
          stride+=(step-stride)*(1-Math.exp(-dt*18));
          raised = !!o.weapon && !seat && !o.preview && o.phase === "playing" && !o.swimming && !o.rollT && !o.ledge;
          const rifle=raised && gunMount.children[0]?.getObjectByName("FZ_butt");
          if (raised && !rifle) {
            shotTime = recoil && !wasRecoil ? 0.25 : shotTime >= 0.25 && shotTime < 0.43 ? shotTime + dt : 0.2;
            raise.play();
            raise.paused = true;
            raise.time = 0.2;
            upper.update(0);
            const saved = spine.quaternion.clone();
            align(Math.max(-1.2, Math.min(1.25, (o.pitch || 0) - (o.aim ? 0 : 0.19))));
            if (shotTime !== 0.2) {
              const adjust = spine.quaternion.clone().multiply(saved.invert());
              raise.time = shotTime;
              upper.update(0);
              spine.quaternion.premultiply(adjust);
            }
          }
          wasRecoil = recoil;
          motion.update(o,dt,raised,seat);
          motion.stance(o,dt,seat);
          if(!seat)motion.lean(o);
          motion.ground(o,seat,dt);
          motion.remember(o,seat);
          group.updateMatrixWorld(true);
          knees.update();
          let contactOK=true;if(rifle)contactOK=twoHands(o,gunMount.children[0])!==false;
          else if(!raised && !seat && o.prone && !air && !o.heldKind && o.phase==="playing"){
            for(const [,elbow,hand,finger] of arms){
              const wrist=wp(hand),forward=wrist.clone().sub(wp(elbow)).normalize();
              forward.y=MathUtils.clamp(forward.y,-.12,.12);
              point(hand,finger,wrist.add(forward));
            }
          }
          speed.set(0, 0, moving ? Math.max(0, Math.min(7, vel)) : 0);
          springs?.update(bone("pelvis").getWorldPosition(feet), speed, BorealFX.gust.value, clock, dt);
          prev.copy(group.position);
          gunMount.visible = contactOK && !o.swimming && !!(raised || !seat && o.heldKind && o.heldKind !== "weapon" && !o.preview && o.phase === "playing");
        }
        const equipment=FieldKit.mounts(group,head,bone("spine_03"));
        function firstPerson(active) {
          for(const k of ["helmetMount","vestMount","packMount"])equipment[k].visible=!active;
          for (const n of ["Face", "Hair", "Face outline", "Hair outline"]) {
            const m = model.getObjectByName(n);
            if (m) m.visible = !active;
          }
        }
        let frame = -1;
        model.traverse((m) => {
          if (!m.isMesh) return;
          m.onBeforeRender = (r, _s, c) => {
            const dt = frame !== r.info.render.frame ? 0.016 : 0;
            frame = r.info.render.frame;
            face.update(c, dt);
            updateToon(c);
            const u = m.material?.uniforms;
            if (u) {
              if (u.uSide) u.uSide.value = face.uniforms.uSide.value;
              if (u.uAhead) u.uAhead.value.copy(face.uniforms.uAhead.value);
              if (u.uMiddle) u.uMiddle.value.copy(face.uniforms.uMiddle.value);
              if (u.uTurned) u.uTurned.value = TURNED.value;
              if (u.uPixel) u.uPixel.value = light.uPixel.value;
            }
          };
        });
        play("Idle_Loop");
        return { group, model, rig: { head }, ...equipment, mats, gunMount, pilot: true, motion, get animationName(){return current;}, source: true, kiq: false, anatomical: true, animate, firstPerson, setCosmetics(p) {applyLook?.(p);
        }, seatPose(steer = 0) {
          seat = true;
          animate({ steer, grounded: true, dt: 0.016 });
        }, resetSeatPose() {
          seat = false;
        }, get clip() {
          return current;
        } };
      }
      function preference() {
        try {
          return localStorage.getItem("fz_anime_pilot_camera") === "third" ? "third" : "first";
        } catch {
          return "first";
        }
      }
      function setPreference(v) {
        if (v !== "first" && v !== "third") return;
        try {
          localStorage.setItem("fz_anime_pilot_camera", v);
        } catch {
        }
      }
      window.AnimePilot = { id, load, create, preference, setPreference, required, get ready() {
        return !!source;
      }, get error() {
        return error;
      } };
    }
  });
  require_pilot_adapter();
})();
