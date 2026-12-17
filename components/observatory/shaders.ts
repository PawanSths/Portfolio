// GLSL for the solar system. Planet styles map to PlanetStyle in data/projects.ts.

export const STYLE_INDEX = {
  terra: 0,
  verdant: 1,
  harvest: 2,
  paper: 3,
  banded: 4,
  transit: 5,
  beacon: 6,
  lunar: 7
} as const;

// Ashima Arts 3D simplex noise (MIT).
const NOISE = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float fbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * snoise(p); p = p * 2.02 + 0.31; a *= 0.5; }
  return s;
}
`;

export const planetVertex = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vPosO;
varying vec3 vPosW;
void main() {
  vPosO = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosW = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const planetFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uAtmo;
uniform int uStyle;
uniform float uHover;
uniform float uSeed;
varying vec3 vNormalW;
varying vec3 vPosO;
varying vec3 vPosW;
${NOISE}

float beacon(vec3 p, vec3 dir, float phase) {
  float d = distance(p, normalize(dir));
  float t = fract(uTime * 0.35 + phase);
  float wave = smoothstep(0.03, 0.0, abs(d - t * 0.55)) * (1.0 - t);
  float core = smoothstep(0.06, 0.0, d);
  return wave + core * 1.4;
}

void main() {
  vec3 n = normalize(vNormalW);
  vec3 L = normalize(-vPosW);
  float diff = dot(n, L);
  float light = smoothstep(-0.12, 0.7, diff);
  vec3 p = normalize(vPosO) + uSeed;
  vec3 q = normalize(vPosO);
  vec3 col;
  vec3 emit = vec3(0.0);

  if (uStyle == 0) {
    // Terra: continents with built-up land that slowly spreads and glows at night.
    float h = fbm(p * 1.9);
    float land = smoothstep(-0.02, 0.05, h);
    vec3 ocean = mix(vec3(0.02, 0.07, 0.14), vec3(0.05, 0.15, 0.26), fbm(p * 4.0) * 0.5 + 0.5);
    vec3 ground = mix(uA, uB, smoothstep(0.05, 0.5, h + fbm(p * 6.0) * 0.2));
    col = mix(ocean, ground, land);
    float u = fbm(p * 7.5 + 3.1);
    float grow = 0.32 - 0.14 * (0.5 + 0.5 * sin(uTime * 0.12));
    float urban = land * smoothstep(grow, grow + 0.05, u);
    col = mix(col, mix(col, uC * 0.6, 0.7), urban);
    emit += uC * urban * pow(1.0 - light, 2.0) * 1.6;
    float cloud = smoothstep(0.35, 0.7, fbm(vec3(p.x * 2.0 + uTime * 0.01, p.y * 3.5, p.z * 2.0)));
    col = mix(col, vec3(0.92), cloud * 0.35);
  } else if (uStyle == 1) {
    // Verdant: clean green world with bright cloud bands.
    float h = fbm(p * 2.4);
    col = mix(uA, uB, smoothstep(-0.25, 0.45, h));
    col = mix(col, uA * 0.55, smoothstep(0.1, -0.3, h) * 0.6);
    float cloud = smoothstep(0.2, 0.65, fbm(vec3(p.x * 1.6 + uTime * 0.015, p.y * 5.0, p.z * 1.6)));
    col = mix(col, uC, cloud * 0.55);
    float glints = smoothstep(0.72, 0.78, snoise(p * 18.0)) * (1.0 - cloud);
    emit += vec3(0.75, 1.0, 0.85) * glints * pow(1.0 - light, 1.5) * 0.9;
  } else if (uStyle == 2) {
    // Harvest: warm turmeric and dal bands.
    float y = q.y + 0.12 * fbm(p * 3.0 + vec3(uTime * 0.02, 0.0, 0.0));
    float bands = 0.5 + 0.5 * sin(y * 16.0);
    col = mix(uA, uB, bands);
    col = mix(col, uC, smoothstep(0.92, 1.0, bands) * 0.4);
    col *= 0.85 + 0.25 * fbm(p * 8.0);
  } else if (uStyle == 3) {
    // Paper: pale world with ruled lines and a scanning sweep.
    col = mix(uA, uB, fbm(p * 3.0) * 0.5 + 0.35);
    float lines = smoothstep(0.06, 0.0, abs(fract(q.y * 22.0) - 0.5)) * smoothstep(0.2, 0.6, fbm(p * 2.0 + 1.0) + 0.5);
    col = mix(col, uB * 0.7, lines * 0.35);
    float sweepY = sin(uTime * 0.45) * 0.95;
    float sweep = smoothstep(0.05, 0.0, abs(q.y - sweepY));
    emit += uC * sweep * 0.9;
    col = mix(col, uC, sweep * 0.25);
  } else if (uStyle == 4) {
    // Banded gas giant in bearish / neutral / bullish tones.
    float y = q.y + 0.06 * fbm(p * 4.0 + vec3(uTime * 0.03, 0.0, 0.0));
    float k = fbm(vec3(y * 9.0, 0.0, 1.7));
    vec3 c1 = mix(uA, uB, smoothstep(0.05, 0.45, k));
    vec3 c2 = mix(uA, uC, smoothstep(-0.05, -0.45, k));
    col = k > 0.0 ? c1 : c2;
    col = mix(col, uA * 1.4, 0.35);
    col *= 0.8 + 0.35 * (0.5 + 0.5 * sin(y * 40.0));
    float storm = smoothstep(0.16, 0.0, distance(q, normalize(vec3(0.6, -0.25, 0.75))));
    col = mix(col, uB * 0.9, storm * 0.6);
  } else if (uStyle == 5) {
    // Transit: dusk world crossed by gold route lines.
    col = mix(uA, uB, fbm(p * 2.5) * 0.5 + 0.5);
    float lon = atan(q.z, q.x);
    float lat = asin(clamp(q.y, -1.0, 1.0));
    float routeA = smoothstep(0.035, 0.0, abs(sin(lon * 3.0 + lat * 2.0)));
    float routeB = smoothstep(0.03, 0.0, abs(sin(lat * 5.0 - lon)));
    float routes = max(routeA, routeB) * smoothstep(0.0, 0.3, fbm(p * 3.0) + 0.4);
    col = mix(col, uC * 0.7, routes * 0.5);
    emit += uC * routes * pow(1.0 - light, 1.5) * 1.1;
  } else if (uStyle == 6) {
    // Beacon: coral world with event pulses.
    col = mix(uA, uB, smoothstep(-0.4, 0.5, fbm(p * 2.2)));
    float b = beacon(q, vec3(0.6, 0.4, 0.7), 0.0) + beacon(q, vec3(-0.5, 0.2, 0.8), 0.33)
      + beacon(q, vec3(0.1, -0.6, 0.8), 0.66) + beacon(q, vec3(0.8, -0.1, -0.5), 0.2) + beacon(q, vec3(-0.7, 0.5, -0.4), 0.5);
    emit += uC * b * 0.85;
  } else {
    // Lunar: cratered moon with a lit base.
    float h = fbm(p * 3.0);
    col = mix(uA, uB, h * 0.5 + 0.5);
    float cr = snoise(p * 9.0);
    float crater = smoothstep(0.55, 0.62, cr) - smoothstep(0.62, 0.75, cr) * 0.6;
    col *= 0.9 + crater * 0.45;
    float base = smoothstep(0.12, 0.0, distance(q, normalize(vec3(0.3, 0.55, 0.78))));
    emit += uC * base * (0.6 + 0.4 * sin(uTime * 2.0)) * 0.9;
  }

  vec3 viewDir = normalize(cameraPosition - vPosW);
  float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
  vec3 outc = col * (0.16 + 0.95 * light) + emit;
  outc += uAtmo * rim * (0.25 + 0.75 * light) * 0.55;
  outc += uAtmo * rim * uHover * 0.5;
  outc *= 1.0 + uHover * 0.12;
  gl_FragColor = vec4(outc, 1.0);
}
`;

export const atmosphereVertex = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosW = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const atmosphereFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uHover;
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vec3 viewDir = normalize(cameraPosition - vPosW);
  float f = pow(max(0.0, 0.75 - dot(normalize(vNormalW), -viewDir)), 4.0);
  float lit = 0.35 + 0.65 * smoothstep(-0.4, 0.6, dot(normalize(vNormalW), normalize(-vPosW)));
  gl_FragColor = vec4(uColor * f * lit * (1.1 + uHover * 1.3), 1.0);
}
`;

export const starVertex = planetVertex;

export const starFragment = /* glsl */ `
uniform float uTime;
varying vec3 vNormalW;
varying vec3 vPosO;
varying vec3 vPosW;
${NOISE}
void main() {
  vec3 p = normalize(vPosO);
  float g = fbm(p * 5.0 + vec3(0.0, uTime * 0.05, 0.0));
  float g2 = fbm(p * 14.0 - vec3(uTime * 0.08));
  vec3 col = mix(vec3(1.0, 0.72, 0.38), vec3(1.0, 0.95, 0.8), smoothstep(-0.4, 0.6, g + g2 * 0.4));
  vec3 viewDir = normalize(cameraPosition - vPosW);
  float mu = max(dot(normalize(vNormalW), viewDir), 0.0);
  col *= 0.5 + 0.55 * pow(mu, 0.45);
  gl_FragColor = vec4(col * 0.98, 1.0);
}
`;

export const ringVertex = /* glsl */ `
varying vec2 vUv2;
void main() {
  vUv2 = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// mode 0: three macro-coloured arcs (DietApp). mode 1: dashed data rings (DocuFlow).
export const ringFragment = /* glsl */ `
uniform float uTime;
uniform int uMode;
uniform float uInner;
uniform float uOuter;
uniform float uHover;
varying vec2 vUv2;
void main() {
  float r = length(vUv2);
  float t = (r - uInner) / (uOuter - uInner);
  float a = atan(vUv2.y, vUv2.x) / 6.28318 + 0.5;
  vec3 col;
  float alpha;
  if (uMode == 0) {
    float arc = fract(a + uTime * 0.01);
    vec3 protein = vec3(0.31, 0.53, 0.91);
    vec3 carbs = vec3(0.83, 0.53, 0.06);
    vec3 fat = vec3(0.85, 0.31, 0.56);
    col = arc < 0.33 ? protein : arc < 0.66 ? carbs : fat;
    float gap = smoothstep(0.0, 0.01, fract(arc * 3.0)) * smoothstep(1.0, 0.985, fract(arc * 3.0));
    float band = smoothstep(0.0, 0.15, t) * smoothstep(1.0, 0.7, t);
    col = mix(col, vec3(0.9, 0.82, 0.7), 0.25);
    alpha = band * gap * 0.4;
  } else {
    float lines = smoothstep(0.35, 0.0, abs(fract(t * 7.0) - 0.5) * 2.0 - 0.6);
    float dash = step(0.35, fract(a * 90.0 - uTime * 0.08 * (1.0 + floor(t * 7.0))));
    col = vec3(0.45, 0.82, 1.0);
    alpha = lines * dash * smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.8, t) * 0.55;
  }
  gl_FragColor = vec4(col * (1.0 + uHover * 0.6), alpha * (0.8 + uHover * 0.4));
}
`;

export const starfieldVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uPixelRatio;
varying float vTw;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vTw = 0.65 + 0.35 * sin(uTime * 1.3 + aPhase);
  gl_PointSize = aSize * uPixelRatio * (220.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const starfieldFragment = /* glsl */ `
varying float vTw;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vec3(1.0, 0.96, 0.9) * a * vTw, a * vTw);
}
`;
