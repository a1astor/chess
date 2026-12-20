/* ==========================================================================
 *  Отрисовка доски на видеокарте (WebGL 2): LC.GLRenderer.
 *
 *  Всё, что рисуют наборы и анимации (фигуры, куклы, эффекты, частицы, следы),
 *  по-прежнему рисуется на холстах Canvas 2D — их API не меняется. WebGL
 *  собирает из этих холстов кадр и добавляет то, что умеет только видеокарта:
 *    • свет с рельефом: для каждой картинки фигуры строится карта нормалей
 *      (объём по силуэту и мелкий рельеф по яркости), общий свет сверху-слева
 *      даёт объём, блики и контровой свет; доска получает рельеф текстуры;
 *    • свет от эффектов: яркие частицы и вспышки (огонь, магия, молнии)
 *      освещают клетки и соседние фигуры с нужной стороны;
 *    • мягкие тени (резкие у опоры, размытые к голове) и тень-касание под фигурой;
 *    • отражения в блестящей доске (объёмный вид), дымка вдали, затемнение боя;
 *    • свечение (bloom) ярких эффектов, ударная волна и сдвиг цвета при ударе.
 *  Пол — настоящая плоскость в перспективе (без переноса полосками).
 *  Если WebGL 2 недоступен или ломается, BoardView рисует как раньше (Canvas 2D).
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  /* ------------------------------ Шейдеры ------------------------------ */
  const VS = `#version 300 es
layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec2 a_uv;
layout(location = 2) in vec2 a_b;
layout(location = 3) in vec4 a_col;
uniform vec4 u_ndc;
out vec2 v_uv; out vec2 v_b; out vec4 v_col;
void main() {
  v_uv = a_uv; v_b = a_b; v_col = a_col;
  gl_Position = vec4(a_pos.x * u_ndc.x + a_pos.z * u_ndc.z, a_pos.y * u_ndc.y + a_pos.z * u_ndc.w, 0.0, a_pos.z);
}`;
  const HEAD = `#version 300 es
precision highp float;
in vec2 v_uv; in vec2 v_b; in vec4 v_col;
out vec4 o;
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
`;
  // общее для пола и фигур: свет от эффектов, затемнение боя, дымка вдали
  const LIGHT = `
uniform vec3 u_L;
uniform sampler2D u_lm;
uniform vec4 u_lmR;
uniform vec2 u_lmPx;
uniform float u_lmK;
uniform vec4 u_dim;
uniform float u_S;
uniform vec4 u_haze;
uniform float u_bufH;
// освещение (день, вечер, ночь): рассеянный, основной и контровой свет, сила бликов и свечения
uniform vec3 u_amb; uniform vec3 u_key; uniform vec3 u_rimC;
uniform float u_specK; uniform float u_emiK;
uniform vec3 u_eye; // где зритель над доской: x, y и высота (блики смещаются, когда фигура идёт по доске)
vec3 viewDir(vec2 b) { return normalize(vec3((u_eye.xy - b) / u_eye.z, 1.0)); }
/* Свет от ярких эффектов в точке доски b: цвет, направление (откуда ярче) и блик. */
vec3 dynLight(vec2 b, vec3 N, float gloss, out float spec) {
  vec2 uv = (b - u_lmR.xy) * u_lmR.zw;
  vec3 c = texture(u_lm, uv).rgb;
  float l = lum(c);
  float gx = lum(texture(u_lm, uv + vec2(u_lmPx.x, 0.0)).rgb) - lum(texture(u_lm, uv - vec2(u_lmPx.x, 0.0)).rgb);
  float gy = lum(texture(u_lm, uv + vec2(0.0, u_lmPx.y)).rgb) - lum(texture(u_lm, uv - vec2(0.0, u_lmPx.y)).rgb);
  vec3 Ld = normalize(vec3(gx, gy, 0.0) * 5.0 / max(l, 0.03) + vec3(0.0, 0.0, 0.55));
  float d = max(dot(N, Ld), 0.0);
  spec = pow(max(dot(N, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0), 22.0) * gloss * l * 2.2 * u_lmK;
  return c * (0.3 + 0.7 * d) * u_lmK;
}
vec3 finish(vec3 c, float a, vec2 b) {
  if (u_dim.w > 0.0) {
    float t = clamp((distance(b, u_dim.xy) - u_dim.z) / (1.7 * u_S), 0.0, 1.0);
    c = mix(c, vec3(0.0235, 0.0196, 0.0392) * a, t * u_dim.w);
  }
  if (u_haze.z > 0.0) {
    float Y = (u_bufH - gl_FragCoord.y) / u_haze.w;
    float t = clamp((u_haze.y - Y) / max(1.0, u_haze.y - u_haze.x), 0.0, 1.0);
    c = mix(c, vec3(0.055, 0.063, 0.102) * a, t * u_haze.z);
  }
  return c;
}
`;
  const FS = {
    /* Слой-холст как есть; mode 1 — только яркое (источники света и свечения). */
    tex: HEAD + `
uniform sampler2D u_t; uniform float u_a; uniform int u_mode; uniform vec3 u_mul;
void main() {
  vec4 c = texture(u_t, v_uv);
  if (u_mode == 1) c *= smoothstep(0.5, 0.92, lum(c.rgb / max(c.a, 0.004)));
  // mode 2 — в сумерках и ночью темнеет всё, кроме яркого и насыщенного (огонь, магия, стрелки)
  if (u_mode == 2 && c.a > 0.003) { vec3 al = c.rgb / c.a; c.rgb *= mix(u_mul, vec3(1.0), smoothstep(0.6, 0.95, max(al.r, max(al.g, al.b)))); }
  o = c * u_a;
}`,
    /* Силуэт для теней: у опоры резкий, к голове размытый. */
    sil: HEAD + `
uniform sampler2D u_t; uniform float u_a; uniform float u_foot;
void main() {
  float bias = 0.2 + 1.7 * clamp((u_foot - v_uv.y) / 0.8, 0.0, 1.0);
  o = vec4(texture(u_t, v_uv, bias).a * u_a);
}`,
    /* Мягкое пятно (тень-касание, источник света): цвет u_c. */
    blob: HEAD + `
uniform vec4 u_c;
void main() {
  float d = length(v_uv * 2.0 - 1.0);
  o = u_c * pow(clamp(1.0 - d, 0.0, 1.0), 1.5);
}`,
    /* Размытие по Гауссу в одну сторону (9 точек за 5 выборок). */
    blur: HEAD + `
uniform sampler2D u_t; uniform vec2 u_d;
void main() {
  vec4 c = texture(u_t, v_uv) * 0.2270270270;
  c += (texture(u_t, v_uv + u_d * 1.3846153846) + texture(u_t, v_uv - u_d * 1.3846153846)) * 0.3162162162;
  c += (texture(u_t, v_uv + u_d * 3.2307692308) + texture(u_t, v_uv - u_d * 3.2307692308)) * 0.0702702703;
  o = c;
}`,
    /* Карта нормалей картинки: объём по размытому силуэту + рельеф по яркости. */
    normal: HEAD + `
uniform sampler2D u_t; uniform sampler2D u_b; uniform vec2 u_px; uniform float u_k; uniform float u_det;
float h(vec2 uv) {
  vec4 c = texture(u_t, uv);
  float l = c.a > 0.004 ? lum(c.rgb / c.a) : 0.0;
  return texture(u_b, uv).a + l * c.a * u_det;
}
void main() {
  float hx = h(v_uv + vec2(u_px.x, 0.0)) - h(v_uv - vec2(u_px.x, 0.0));
  float hy = h(v_uv + vec2(0.0, u_px.y)) - h(v_uv - vec2(0.0, u_px.y));
  o = vec4(normalize(vec3(-hx * u_k, -hy * u_k, 1.0)) * 0.5 + 0.5, 1.0);
}`,
    /* Пол: доска с рельефом и бликом, рамка, подсветка и прочее с холста, тени, свет эффектов. */
    floor: HEAD + LIGHT + `
uniform sampler2D u_bg; uniform sampler2D u_fr; uniform sampler2D u_ov; uniform sampler2D u_sh;
uniform float u_n; uniform vec2 u_bgPx; uniform float u_bump; uniform float u_gloss;
uniform vec4 u_frR; uniform float u_frOn; uniform vec4 u_ovR; uniform vec4 u_shR; uniform float u_shOn; uniform float u_shK;
void main() {
  vec2 b = v_b;
  vec3 col = vec3(0.0); float a = 0.0; float gloss = 0.0;
  vec3 N = vec3(0.0, 0.0, 1.0);
  if (b.x >= 0.0 && b.y >= 0.0 && b.x <= u_n && b.y <= u_n) {
    vec2 uv = b / u_n;
    col = texture(u_bg, uv).rgb; a = 1.0; gloss = u_gloss;
    float hl = lum(texture(u_bg, uv - vec2(u_bgPx.x, 0.0)).rgb), hr = lum(texture(u_bg, uv + vec2(u_bgPx.x, 0.0)).rgb);
    float hu = lum(texture(u_bg, uv - vec2(0.0, u_bgPx.y)).rgb), hd = lum(texture(u_bg, uv + vec2(0.0, u_bgPx.y)).rgb);
    N = normalize(vec3((hl - hr) * u_bump, (hu - hd) * u_bump, 1.0));
  } else if (u_frOn > 0.0) {
    vec2 fu = (b - u_frR.xy) * u_frR.zw;
    if (fu.x >= 0.0 && fu.y >= 0.0 && fu.x <= 1.0 && fu.y <= 1.0) { vec4 f = texture(u_fr, fu); col = f.rgb; a = f.a; gloss = 0.35; }
  }
  float sh = 1.0 + 0.5 * dot(N.xy / max(N.z, 0.2), u_L.xy);
  float sp = pow(max(dot(N, normalize(u_L + viewDir(b))), 0.0), 50.0) * gloss * 0.7 * u_specK;
  vec3 alb = col;
  col = col * (u_amb + u_key * sh) + sp * u_key * a;
  vec4 ov = texture(u_ov, (b - u_ovR.xy) * u_ovR.zw);
  col = ov.rgb + col * (1.0 - ov.a); a = ov.a + a * (1.0 - ov.a);
  if (u_shOn > 0.0) col *= 1.0 - texture(u_sh, (b - u_shR.xy) * u_shR.zw).a * u_shK;
  // свет эффектов и факелов ложится на собственный цвет клетки (ночью он заметнее всего)
  if (u_lmK > 0.0) { float s2; vec3 L = dynLight(b, N, gloss + 0.15, s2); col += alb * (1.0 - ov.a) * L * 1.4 + L * 0.22 * a + vec3(s2) * a; }
  o = vec4(finish(col, a, b), a);
}`,
    /* Фигура или спрайт: свет с рельефом и материалом; mode 1 — отражение, 2 — ореол (s.glow), 3 — без света (шлейф). */
    sprite: HEAD + LIGHT + `
uniform sampler2D u_t; uniform sampler2D u_nm; uniform sampler2D u_mt;
uniform float u_a; uniform float u_lod; uniform vec4 u_tint; uniform float u_flash;
uniform int u_mode; uniform vec4 u_glow; uniform float u_hasN;
uniform float u_hasM; uniform vec3 u_mdef; uniform float u_fxk; uniform float u_emiF;
uniform mat3 u_inv; uniform float u_n; uniform float u_dpr; uniform vec2 u_refl;
/* Материал точки: x — сила блика, y — гладкость, z — свечение (из карты материалов набора). */
vec3 material(vec4 c) {
  if (u_hasM > 0.0) {
    vec4 m = texture(u_mt, v_uv, u_lod);
    return mix(vec3(0.0, 0.2, 0.0), m.rgb / max(m.a, 0.004), clamp(m.a / max(c.a, 0.004), 0.0, 1.0));
  }
  vec3 M = u_mdef;
  // эффекты без карты: яркое и насыщенное светится само
  if (u_fxk > 0.0) { vec3 al = c.rgb / c.a; M.z = max(M.z, u_fxk * smoothstep(0.6, 0.95, max(al.r, max(al.g, al.b)))); }
  return M;
}
void main() {
  if (u_mode == 2) { o = vec4(u_glow.rgb, 1.0) * texture(u_t, v_uv, u_lod).a * u_glow.a * u_a; return; }
  vec4 c = texture(u_t, v_uv, u_lod);
  if (c.a < 0.003) discard;
  if (u_tint.a > 0.0) c.rgb = mix(c.rgb, u_tint.rgb * c.a, u_tint.a);
  if (u_mode == 3) { o = vec4(finish(c.rgb * (u_amb + u_key), c.a, v_b), c.a) * u_a; return; }
  vec3 own = c.rgb, M = material(c);
  if (u_mode == 0) {
    vec3 N = u_hasN > 0.0 ? normalize(texture(u_nm, v_uv).xyz * 2.0 - 1.0) : vec3(0.0, 0.0, 1.0);
    vec3 alb = c.rgb / c.a;
    float metal = smoothstep(0.55, 0.95, M.x);
    float shade = 1.0 + 0.5 * (max(dot(N, u_L), -0.25) - u_L.z);
    // блик: узкий и яркий у гладкого, у металла — цвета металла
    float sp = pow(max(dot(N, normalize(u_L + viewDir(v_b))), 0.0), mix(12.0, 90.0, M.y)) * M.x * (0.3 + 0.7 * M.y) * u_specK;
    vec3 spc = mix(vec3(1.0), min(alb * 1.7 + 0.1, vec3(1.0)), metal) * sp;
    // контровой свет по краю (сзади-справа): ярче у гладкого и металла, слабее у ткани и меха
    vec2 nd = N.xy / max(length(N.xy), 0.001);
    float rim = pow(1.0 - N.z, 2.0) * max(dot(nd, vec2(0.62, -0.78)), 0.0) * (0.45 + 0.8 * max(M.y, M.x * 0.8));
    c.rgb = c.rgb * (u_amb + u_key * shade) + (spc * u_key + rim * u_rimC) * c.a;
    if (u_lmK > 0.0) { float s2; vec3 L = dynLight(v_b, N, 0.15 + M.x * M.y, s2); c.rgb += own * L * 1.4 + L * 0.12 * c.a + s2 * c.a; }
  } else c.rgb *= u_amb + u_key;
  // светящиеся детали (факелы, руны, глаза): свой цвет при любом свете, ночью ярче
  c.rgb = mix(c.rgb, own * (1.0 + 0.4 * u_emiK) * u_emiF, clamp(M.z, 0.0, 1.0));
  if (u_flash > 0.0) c.rgb = mix(c.rgb, vec3(c.a), u_flash);
  if (u_mode == 1) {
    vec2 P = vec2(gl_FragCoord.x, u_bufH - gl_FragCoord.y) / u_dpr;
    vec3 q = u_inv * vec3(P, 1.0);
    vec2 bb = q.xy / q.z;
    if (bb.x < 0.0 || bb.y < 0.0 || bb.x > u_n || bb.y > u_n) discard;
    c *= clamp((v_uv.y - (u_refl.x - u_refl.y)) / u_refl.y, 0.0, 1.0);
    o = vec4(finish(c.rgb, c.a, v_b), c.a) * u_a;
    return;
  }
  o = vec4(finish(c.rgb, c.a, v_b), c.a) * u_a;
}`,
    /* Выпуклый четырёхугольник с мягким краем (тень доски, торец): цвет — градиент по высоте экрана. */
    poly: HEAD + `
uniform vec3 u_e[4]; uniform float u_blur; uniform vec4 u_c0; uniform vec4 u_c1; uniform vec4 u_c2; uniform vec3 u_g;
uniform float u_bufH; uniform float u_dpr;
void main() {
  vec2 P = vec2(gl_FragCoord.x, u_bufH - gl_FragCoord.y) / u_dpr;
  float sd = -1e9;
  for (int i = 0; i < 4; i++) sd = max(sd, dot(u_e[i].xy, P) - u_e[i].z);
  float cov = 1.0 - smoothstep(-u_blur, u_blur, sd);
  float t = clamp((P.y - u_g.x) / max(0.001, u_g.y - u_g.x), 0.0, 1.0);
  vec4 c = t < u_g.z ? mix(u_c0, u_c1, t / u_g.z) : mix(u_c1, u_c2, (t - u_g.z) / (1.0 - u_g.z));
  o = c * cov;
}`,
    /* Свечение: уменьшение и увеличение (двойной фильтр Кавасе). */
    down: HEAD + `
uniform sampler2D u_t; uniform vec2 u_px;
void main() {
  vec2 h = u_px * 0.5;
  o = (texture(u_t, v_uv) * 4.0 + texture(u_t, v_uv - h) + texture(u_t, v_uv + h) +
       texture(u_t, v_uv + vec2(h.x, -h.y)) + texture(u_t, v_uv - vec2(h.x, -h.y))) / 8.0;
}`,
    up: HEAD + `
uniform sampler2D u_t; uniform vec2 u_px;
void main() {
  vec2 h = u_px * 0.5;
  vec4 c = texture(u_t, v_uv + vec2(-h.x * 2.0, 0.0)) + texture(u_t, v_uv + vec2(h.x * 2.0, 0.0)) +
           texture(u_t, v_uv + vec2(0.0, -h.y * 2.0)) + texture(u_t, v_uv + vec2(0.0, h.y * 2.0));
  c += (texture(u_t, v_uv + vec2(-h.x, h.y)) + texture(u_t, v_uv + vec2(h.x, h.y)) +
        texture(u_t, v_uv + vec2(h.x, -h.y)) + texture(u_t, v_uv + vec2(-h.x, -h.y))) * 2.0;
  o = c / 12.0;
}`,
    /* Итог: свечение, ударные волны, сдвиг цвета, виньетка боя, вспышки на весь экран. */
    post: HEAD + `
uniform sampler2D u_t; uniform sampler2D u_bl; uniform float u_bk;
uniform vec4 u_w[4]; uniform float u_ca; uniform float u_vig; uniform vec4 u_flash;
uniform vec2 u_css; uniform float u_dpr; uniform float u_bufH;
vec4 at(vec2 P) { return texture(u_t, vec2(P.x / u_css.x, 1.0 - P.y / u_css.y)); }
void main() {
  vec2 P = vec2(gl_FragCoord.x, u_bufH - gl_FragCoord.y) / u_dpr;
  vec2 Q = P;
  for (int i = 0; i < 4; i++) {
    vec4 w = u_w[i];
    if (w.w <= 0.0) continue;
    vec2 d = P - w.xy; float r = length(d);
    float k = exp(-pow((r - w.z) / (0.18 * w.z + 6.0), 2.0)) * w.w;
    Q -= d / max(r, 0.001) * k;
  }
  vec4 c = at(Q);
  if (u_ca > 0.0) {
    vec2 dir = (P - u_css * 0.5) / max(length(u_css), 1.0) * u_ca;
    vec4 cr = at(Q + dir), cb = at(Q - dir);
    c = vec4(cr.r, c.g, cb.b, max(c.a, max(cr.a, cb.a)));
  }
  if (u_bk > 0.0) { vec4 b = texture(u_bl, vec2(P.x / u_css.x, 1.0 - P.y / u_css.y)) * u_bk; c.rgb += b.rgb; c.a = max(c.a, min(1.0, b.a)); }
  if (u_vig > 0.0) { vec2 q = (P / u_css - 0.5) * 2.0; c.rgb *= 1.0 - u_vig * smoothstep(0.35, 1.25, length(q)); }
  c = u_flash + c * (1.0 - u_flash.a);
  o = c;
}`
  };

  /* ------------------------- Матрицы 2×3 (как у canvas) ------------------------- */
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const tr = (x, y) => [1, 0, 0, 1, x, y];
  const scl = (x, y) => [x, 0, 0, y, 0, 0];
  const rot = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; };
  const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /** Перспектива пола (как BoardView.proj) с камерой, одной матрицей 3×3: доска (x, y, 1) → экран (X·q, Y·q, q). */
  function tiltMatrix(T, tc) {
    const { p, c, G, Xc, Yn, n } = T;
    const k = G * c * n / p, B = Yn - k;
    const r0 = [G, -Xc * p / n, Xc * (1 + p) - G * n / 2];
    const r1 = [0, -B * p / n, B * (1 + p) + k];
    const r2 = [0, -p / n, 1 + p];
    const z = tc.z;
    return [z * r0[0] + tc.ox * r2[0], z * r0[1] + tc.ox * r2[1], z * r0[2] + tc.ox * r2[2],
      z * r1[0] + tc.oy * r2[0], z * r1[1] + tc.oy * r2[1], z * r1[2] + tc.oy * r2[2],
      r2[0], r2[1], r2[2]];
  }
  function inv3(m) {
    const [a, b, c, d, e, f, g, h, i] = m;
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C || 1e-9;
    return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det,
      B / det, (a * i - c * g) / det, -(a * f - c * d) / det,
      C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
  }
  const hp = (H, x, y) => [H[0] * x + H[1] * y + H[2], H[3] * x + H[4] * y + H[5], H[6] * x + H[7] * y + H[8]];

  /* ------------------------------ Цвета ------------------------------ */
  const colorCache = new Map();
  let colorCtx = null;
  /** CSS-цвет → [r, g, b, a] (0..1). */
  function rgba(css) {
    let c = colorCache.get(css);
    if (c) return c;
    if (!colorCtx) { const cv = document.createElement('canvas'); cv.width = cv.height = 1; colorCtx = cv.getContext('2d', { willReadFrequently: true }); }
    colorCtx.clearRect(0, 0, 1, 1);
    colorCtx.fillStyle = '#000'; colorCtx.fillStyle = String(css);
    colorCtx.fillRect(0, 0, 1, 1);
    const d = colorCtx.getImageData(0, 0, 1, 1).data;
    c = d[3] ? [d[0] / d[3], d[1] / d[3], d[2] / d[3], d[3] / 255] : [0, 0, 0, 0];
    if (colorCache.size > 300) colorCache.clear();
    colorCache.set(css, c);
    return c;
  }

  /* --------- Холст-«развилка»: что рисуется режимом 'lighter', уходит на яркий слой --------- */
  // Эффекты наборов рисуют свечение режимом 'lighter' прямо на кадр. На прозрачном слое
  // такое сложение теряется (слой ложится поверх обычным наложением), поэтому рисование
  // в этом режиме уходит на второй холст, который потом прибавляется к кадру. Состояние
  // (преобразование, стили, путь) ведётся на обоих холстах одинаково.
  const QUERY = new Set(['getTransform', 'measureText', 'isPointInPath', 'isPointInStroke', 'getImageData', 'getLineDash',
    'createImageData', 'createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern', 'getContextAttributes']);
  const DRAW = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage', 'fillText', 'strokeText', 'putImageData']);
  function splitCtx(gN, gA) {
    const st = { bright: false };
    const fns = new Map();
    const px = new Proxy(gN, {
      get(t, k) {
        if (k === 'canvas') return gN.canvas;
        const v = gN[k];
        if (typeof v !== 'function') return v;
        let f = fns.get(k);
        if (f) return f;
        if (QUERY.has(k)) f = (...a) => gN[k](...a);
        else if (DRAW.has(k)) f = (...a) => {
          if (gN.globalCompositeOperation === 'lighter') { st.bright = true; return gA[k](...a); }
          return gN[k](...a);
        };
        else f = (...a) => { const r = gN[k](...a); gA[k](...a); return r; };
        fns.set(k, f);
        return f;
      },
      set(t, k, val) { gN[k] = val; try { gA[k] = val; } catch (e) { /* только у основного */ } return true; }
    });
    return { g: px, st };
  }

  const FLOATS = 11;
  const KEY = (() => { const v = [-0.45, -0.55, 0.7], l = Math.hypot(...v); return v.map(x => x / l); })();
  // рельеф текстуры доски: сила на клетку
  const BUMP = { wood: 0.035, stone: 0.05, marble: 0.018, plain: 0.01, snow: 0.022 };
  const WAVE_MS = 520;
  // материал фигуры без карты: [блик, гладкость, свечение]
  const DEF_MAT = [0.2, 0.35, 0];
  /* Освещение: amb — рассеянный свет, key — основной (сверху-слева), rim — контровой (сзади-справа),
   * spec — сила бликов, emi — как сильно светящиеся детали фигур светят вокруг, sh — плотность теней. */
  const MOODS = {
    day: { amb: [0, 0, 0], key: [1, 1, 1], rim: [0.2, 0.22, 0.26], spec: 1.3, emi: 0, sh: 1 },
    dusk: { amb: [0.13, 0.12, 0.17], key: [0.86, 0.72, 0.58], rim: [0.55, 0.36, 0.18], spec: 1.15, emi: 0.6, sh: 0.9 },
    night: { amb: [0.08, 0.09, 0.15], key: [0.25, 0.31, 0.49], rim: [0.24, 0.32, 0.58], spec: 0.8, emi: 1, sh: 0.45 }
  };
  for (const k in MOODS) { const m = MOODS[k]; m.mul = m.amb.map((x, i) => x + m.key[i]); m.id = k; }

  class GLRenderer {
    static supported() {
      try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
    }

    constructor(view) {
      this.view = view;
      const c = this.canvas = document.createElement('canvas');
      c.className = 'board-gl';
      c.setAttribute('aria-hidden', 'true');
      view.canvas.parentElement.insertBefore(c, view.canvas);
      const gl = this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) { c.remove(); throw new Error('WebGL 2 недоступен'); }
      this.lost = false;
      this.frame = 0;
      this.waves = [];
      this._onLost = e => { e.preventDefault(); this.lost = true; this.view.requestRender(); };
      this._onRestored = () => { this.lost = false; this._init(); this.view.requestRender(); };
      c.addEventListener('webglcontextlost', this._onLost);
      c.addEventListener('webglcontextrestored', this._onRestored);
      // мерцание огня в свёрнутой вкладке не нужно; вернулись — кадр заново
      this._onVis = () => { if (!document.hidden) this.view.requestRender(); };
      document.addEventListener('visibilitychange', this._onVis);
      this.lights = []; this.glows = []; this.lightBy = new Map();
      try { this._init(); } catch (e) { this.destroy(); throw e; }
    }

    destroy() {
      const c = this.canvas;
      c.removeEventListener('webglcontextlost', this._onLost);
      c.removeEventListener('webglcontextrestored', this._onRestored);
      document.removeEventListener('visibilitychange', this._onVis);
      clearTimeout(this._tick);
      const ext = this.gl && this.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      c.remove();
      this.lost = true;
    }

    /* ---------------------------- Ресурсы ---------------------------- */
    _init() {
      const gl = this.gl;
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      // буферы с плавающей точкой: карта света без ступенек и без обрезки ярких мест
      this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
      this.vao = gl.createVertexArray();
      this.vbo = gl.createBuffer();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      const st = FLOATS * 4;
      [[0, 3, 0], [1, 2, 12], [2, 2, 20], [3, 4, 28]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, off); });
      this.buf = new Float32Array(FLOATS * 6);
      this.P = {};
      for (const k in FS) this.P[k] = this._prog(FS[k], k);
      this.tex = new Map();      // холст → текстура (и карта нормалей)
      this.rts = {};             // именованные буферы
      this.pool = [];            // холсты для эффектов, привязанных к спрайтам (объёмный вид)
      this.none = this._solid([0, 0, 0, 0]);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    }
    _prog(fs, name) {
      const gl = this.gl;
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Шейдер ' + name + ': ' + gl.getShaderInfoLog(s));
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Программа ' + name + ': ' + gl.getProgramInfoLog(p));
      return { p, loc: {}, name, stamp: -1 };
    }
    _solid(c) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      return t;
    }
    /** Буфер для рисования (текстура + кадр); mips — с уровнями для размытия. */
    _rt(name, w, h, mips, hdr) {
      const gl = this.gl;
      w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      let r = typeof name === 'string' ? this.rts[name] : name;
      if (r && r.w === w && r.h === h) return r;
      if (!r) { r = { t: gl.createTexture(), f: gl.createFramebuffer(), w: 0, h: 0, mips }; if (typeof name === 'string') this.rts[name] = r; }
      r.w = w; r.h = h;
      gl.bindTexture(gl.TEXTURE_2D, r.t);
      if (hdr && this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.t, 0);
      return r;
    }
    _freeRt(r) { if (r) { this.gl.deleteTexture(r.t); this.gl.deleteFramebuffer(r.f); } }

    /** Текстура холста. ver — версия содержимого: другая версия — холст загружается заново. */
    _texOf(cv, ver, mips) {
      const gl = this.gl;
      let t = this.tex.get(cv);
      if (!t) { t = { t: gl.createTexture(), ver: NaN, w: 0, h: 0, n: null, nver: NaN, used: 0 }; this.tex.set(cv, t); }
      t.used = this.frame;
      if (t.ver !== ver || t.w !== cv.width || t.h !== cv.height || t.mips !== !!mips) {
        gl.bindTexture(gl.TEXTURE_2D, t.t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        if (mips) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        t.ver = ver; t.w = cv.width; t.h = cv.height; t.mips = !!mips;
      }
      return t;
    }
    /** Убрать текстуры холстов, которые давно не рисовались. */
    _evict() {
      if (this.frame % 240) return;
      for (const [cv, t] of this.tex) {
        if (this.frame - t.used < 240) continue;
        this.gl.deleteTexture(t.t);
        if (t.n) this._freeRt(t.n);
        this.tex.delete(cv);
      }
    }

    /** Карта нормалей для текстуры картинки (строится на видеокарте, пока картинка не изменится). */
    _normals(t) {
      if (t.n && t.nver === t.ver) return t.n;
      const gl = this.gl, w = t.w, h = t.h;
      t.n = this._rt(t.n || null, w, h, true);
      const key = w + 'x' + h;
      const tmp = this._tmpRts || (this._tmpRts = new Map());
      let pair = tmp.get(key);
      if (!pair) {
        if (tmp.size > 12) { for (const p of tmp.values()) p.forEach(r => this._freeRt(r)); tmp.clear(); }
        pair = [this._rt(null, w, h), this._rt(null, w, h)];
        tmp.set(key, pair);
      }
      const r = Math.max(1.5, Math.min(w, h) * 0.045);
      gl.disable(gl.BLEND);
      this._full(pair[0], 'blur', p => { this._bind(p, 'u_t', 0, t.t); this._u2(p, 'u_d', r * 0.5 / w, 0); });
      this._full(pair[1], 'blur', p => { this._bind(p, 'u_t', 0, pair[0].t); this._u2(p, 'u_d', 0, r * 0.5 / h); });
      const k = r * 1.5;
      this._full(t.n, 'normal', p => {
        this._bind(p, 'u_t', 0, t.t); this._bind(p, 'u_b', 1, pair[1].t);
        this._u2(p, 'u_px', 1 / w, 1 / h); this._u1(p, 'u_k', k); this._u1(p, 'u_det', 0.55 / k);
      });
      gl.bindTexture(gl.TEXTURE_2D, t.n.t);
      gl.generateMipmap(gl.TEXTURE_2D);
      t.nver = t.ver;
      return t.n;
    }

    /* ----------------------------- Рисование ----------------------------- */
    _loc(p, n) { let l = p.loc[n]; if (l === undefined) l = p.loc[n] = this.gl.getUniformLocation(p.p, n); return l; }
    _u1(p, n, x) { this.gl.uniform1f(this._loc(p, n), x); }
    _u2(p, n, x, y) { this.gl.uniform2f(this._loc(p, n), x, y); }
    _u3(p, n, x, y, z) { this.gl.uniform3f(this._loc(p, n), x, y, z); }
    _u4(p, n, x, y, z, w) { this.gl.uniform4f(this._loc(p, n), x, y, z, w); }
    _ui(p, n, x) { this.gl.uniform1i(this._loc(p, n), x); }
    _bind(p, n, unit, tex) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex || this.none);
      gl.uniform1i(this._loc(p, n), unit);
    }
    _use(name) {
      const p = this.P[name];
      this.gl.useProgram(p.p);
      const n = this.ndc;
      this.gl.uniform4f(this._loc(p, 'u_ndc'), n[0], n[1], n[2], n[3]);
      return p;
    }
    /** Куда рисовать: rt (или экран) и как переводить координаты вершин в NDC. */
    _target(rt, ndc) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt ? rt.f : null);
      gl.viewport(0, 0, rt ? rt.w : this.canvas.width, rt ? rt.h : this.canvas.height);
      this.ndc = ndc;
    }
    /** NDC для области доски R = [x0, y0, x1, y1] (без переворота: y0 — v = 0). */
    static boardNdc(R) {
      const sx = 2 / (R[2] - R[0]), sy = 2 / (R[3] - R[1]);
      return [sx, sy, -1 - R[0] * sx, -1 - R[1] * sy];
    }
    /** Четырёхугольник: p — 4 вершины [X, Y, q?], uv, b — точки доски, col — цвет вершин. */
    _quad(p, uv, b, col) {
      const gl = this.gl, f = this.buf;
      let k = 0;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const P = p[i], U = uv ? uv[i] : P, B = b ? b[i] : P, C = col || [1, 1, 1, 1];
        f[k++] = P[0]; f[k++] = P[1]; f[k++] = P[2] === undefined ? 1 : P[2];
        f[k++] = U[0]; f[k++] = U[1]; f[k++] = B[0]; f[k++] = B[1];
        f[k++] = C[0]; f[k++] = C[1]; f[k++] = C[2]; f[k++] = C[3];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, f, gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    /** Проход на весь буфер (координаты 0..1). */
    _full(rt, prog, setup) {
      this._target(rt, [2, 2, -1, -1]);
      const p = this._use(prog);
      setup(p);
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]];
      this._quad(q, q, q);
    }
    _blend(mode) {
      const gl = this.gl;
      if (mode === 'none') { gl.disable(gl.BLEND); return; }
      gl.enable(gl.BLEND);
      if (mode === 'max') { gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); return; }
      gl.blendEquation(gl.FUNC_ADD);
      if (mode === 'add') gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    /** Прямоугольник rect = [x0, y0, x1, y1] в системе M (→ экран); B — та же система → доска (для света). */
    _rect(M, rect, B, uv) {
      const c = [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]];
      this._quad(c.map(q => ap(M, q[0], q[1])), uv || [[0, 0], [1, 0], [1, 1], [0, 1]], B ? c.map(q => ap(B, q[0], q[1])) : null);
    }
    /** Слой-холст в координатах доски (область V) — на пол в перспективе. */
    _layer(F, mode, alpha, H) {
      const V = F.V, cw = F.c.width, ch = F.c.height, t = this._texOf(F.c, this.frame, false);
      const p = this._use('tex');
      this._bind(p, 'u_t', 0, t.t); this._u1(p, 'u_a', alpha); this._ui(p, 'u_mode', mode);
      this._u3(p, 'u_mul', ...this.mood.mul);
      const bc = [[V.x0, V.y0], [V.x1, V.y0], [V.x1, V.y1], [V.x0, V.y1]];
      const uv = [[0, 0], [F.w / cw, 0], [F.w / cw, F.h / ch], [0, F.h / ch]];
      this._quad(bc.map(q => H ? hp(H, q[0], q[1]) : q), uv, bc);
    }

    /* ----------------------------- Общий кадр ----------------------------- */
    /** Ударная волна в точке доски (x, y). */
    wave(x, y, power) {
      this.waves.push({ x, y, p: power === undefined ? 1 : power, t0: this.view.clock });
      if (this.waves.length > 4) this.waves.shift();
    }
    busy() { const c = this.view.clock; return this.waves.some(w => c - w.t0 < WAVE_MS); }

    render() {
      if (this.lost) return false;
      const v = this.view, gl = this.gl;
      const cw = v.canvas.width, ch = v.canvas.height;
      if (!cw || !ch) return true;
      if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
      this.frame++;
      this._poolI = 0;
      this._evict();
      const th = v.theme, S = v.sq, n = v.size, dpr = v.dpr, tilt = v.tilt;
      const W = v.W || n, Hc = v.H || n;
      this.css = [cw / dpr, ch / dpr];
      const fx = v.fx, K = LC.BoardView.K;
      const mood = this.mood = MOODS[v.lightMood] || MOODS.day;
      this.moodDim = mood !== MOODS.day;
      this.glows = [];

      /* камера и пол: H — доска → экран (с перспективой), cam — 2×3 для фигур */
      const sh = v._shake(), cam0 = v.cam, cz = cam0.z * (1 + v.camPunch);
      let H, cam, V, tc = null;
      if (tilt) {
        v._tparams(); v._vt = null;
        let z = 1, cx = W / 2, cy = Hc / 2;
        if (cz > 1.0005) {
          const fp = v.proj(cam0.x, cam0.y), hw = W / (2 * cz), hh = Hc / (2 * cz);
          z = cz; cx = clamp(fp.x, hw, W - hw); cy = clamp(fp.y, hh, Hc - hh);
        }
        tc = v._tc = { z, ox: (sh ? sh.x : 0) + W / 2 - cx * z, oy: (sh ? sh.y : 0) + Hc / 2 - cy * z };
        H = tiltMatrix(v._T, tc);
        cam = [z, 0, 0, z, tc.ox, tc.oy];
        V = v._visible();
      } else {
        v._tc = null;
        let z = 1, cx = n / 2, cy = n / 2;
        if (cz > 1.0005) {
          const half = n / (2 * cz);
          z = cz; cx = clamp(cam0.x, half, n - half); cy = clamp(cam0.y, half, n - half);
          v._vt = { z: cz, cx, cy };
        } else v._vt = null;
        const ox = (sh ? sh.x : 0) + n / 2 - cx * z, oy = (sh ? sh.y : 0) + n / 2 - cy * z;
        H = [z, 0, ox, 0, z, oy, 0, 0, 1];
        cam = [z, 0, 0, z, ox, oy];
        const half = n / (2 * z), pad = S * 0.15;
        const x0 = Math.max(-pad, cx - half - pad), x1 = Math.min(n + pad, cx + half + pad);
        const y0 = Math.max(-pad, cy - half - pad), y1 = Math.min(n + pad, cy + half + pad);
        V = { x0, y0, x1, y1, r: Math.min(dpr * z, 4096 / (x1 - x0), 4096 / (y1 - y0)) };
      }
      this.H = H; this.Hinv = inv3(H); this.cam = cam;
      this.bill = tilt ? (gx, gy) => { const p = v.proj(gx, gy), k = v.bscale(gy); return mul(cam, [k, 0, 0, k, p.x - k * gx, p.y - k * gy]); } : null;

      /* 1. холсты: пол (подсветка, подписи, следы, ходы, эффекты под фигурами), поверх, яркое */
      const items = v._items();
      const bgPx = Math.round(n * dpr * (tilt && V && V.r > dpr * 1.3 ? 2 : 1));
      let FL = null, OV = null, AD = null, bright = false;
      if (V) {
        FL = v._flat('floor', V);
        v._floor(FL.g, th, bgPx, tilt, null, true);
        if (v.scenes.length || v.arrows.length) {
          OV = v._flat('over', V); AD = v._flat('add', V);
          const own = x => !tilt || !x.bb, X = splitCtx(OV.g, AD.g);
          for (const sc of v.scenes) sc.drawFrags(X.g, tilt ? own : null);
          for (const sc of v.scenes) sc.drawEffects(X.g, 'over', tilt ? null : undefined);
          for (const sc of v.scenes) sc.drawParticles(X.g, own);
          for (const a of v.arrows) v._arrow(OV.g, a.from, a.to, a.color || th.arrow);
          bright = X.st.bright;
        }
      }

      /* 2. тени фигур и свет от эффектов — в координатах доски */
      const shadowOn = fx.shadows !== false;
      if (shadowOn) this._shadowPass(items, tilt);
      this.lights = this._lights(items, tilt);
      this.fxGlow = th.fxGlow === undefined ? 1 : th.fxGlow;
      this.lightBy = new Map(this.lights.map(L => [L.key, L]));
      this._lightPass(OV, AD, bright);

      /* 3. сцена */
      const scene = this._rt('scene', cw, ch);
      this.sceneNdc = [2 / this.css[0], -2 / this.css[1], -1, 1];
      this._target(scene, this.sceneNdc);
      if (tilt) gl.clearColor(0, 0, 0, 0);
      else { const f = rgba(th.frame), m = mood.mul; gl.clearColor(f[0] * m[0], f[1] * m[1], f[2] * m[2], 1); }
      gl.clear(gl.COLOR_BUFFER_BIT);
      this._blend('over');
      this.dim = cam0.dim > 0.01 ? [cam0.dx, cam0.dy, cam0.dr, 0.58 * cam0.dim] : [0, 0, 0, 0];
      this.haze = [0, 0, 0, dpr];
      if (tilt && fx.haze) {
        const top = v.proj(0, -S * K.FRAME).y, mid = v.proj(0, n * 0.55).y;
        this.haze = [(top - S * 0.8) * tc.z + tc.oy, mid * tc.z + tc.oy, 0.34, dpr];
      }
      if (tilt) this._slab(th, tc);
      if (V) this._floorPass(th, V, FL, bgPx, tilt, shadowOn);
      if (tilt && fx.reflections) this._reflections(items, th);
      this._items(items, tilt);
      this._target(scene, this.sceneNdc);
      this._blend('over');
      if (OV) this._layer(OV, this.moodDim ? 2 : 0, 1, H);
      if (bright) { this._blend('add'); this._layer(AD, 0, 1, H); this._blend('over'); }
      if (tilt && v.scenes.length) this._anchoredGroups();
      this._drag(tilt);

      /* 4. свечение и итог */
      const bloom = fx.bloom !== false && (bright || OV || this.glows.length) ? this._bloom(OV, AD, bright, H) : null;
      this._post(scene, bloom);
      // огонь мерцает: кадр примерно 12 раз в секунду, пока горят факелы (в свёрнутой вкладке — нет)
      if (this.lights.some(L => L.live)) this._tickLater();
      return true;
    }
    _tickLater() {
      if (this._tick || document.hidden) return;
      this._tick = setTimeout(() => { this._tick = 0; if (!this.lost && !this.view.running) this.view.requestRender(); }, 83);
    }

    /* ------------------------------ Тени ------------------------------ */
    _shadowPass(items, tilt) {
      const v = this.view, S = v.sq, n = v.size, K = LC.BoardView.K;
      const P = tilt ? K.SHADOW.tilt : K.SHADOW.flat, foot = (tilt ? K.GROUND : K.PIECE_FOOT) * S, big = tilt ? K.FIG : 1;
      const R = this.shR = [-S * 1.2, -S * 2.6, n + S * 2.6, n + S * 1.2];
      const w = Math.min(1024, Math.round((R[2] - R[0]) * v.dpr * 0.5)), h = Math.round(w * (R[3] - R[1]) / (R[2] - R[0]));
      const A = this._rt('shA', w, h), B = this._rt('shB', w, h), gl = this.gl;
      this._target(A, GLRenderer.boardNdc(R));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      this._blend('max');
      // силуэты: наклонены вправо-назад, как у Canvas
      let p = this._use('sil');
      const blobs = [];
      for (const it of items) {
        const L = v._look(it, tilt);
        if (!L) continue;
        // чуть плотнее, чем у Canvas: размытие на видеокарте делает тень светлее
        const al = 1.25 * P.alpha * Math.min(1, L.alpha) * Math.max(0, 1 - Math.max(0, L.z) / (S * 1.6));
        if (al < 0.01) continue;
        const E = S * L.ext, t = this._texOf(L.img, L.live ? this._liveVer(it.s) : 0, true);
        let M = tr(L.x, L.y + foot * L.ky);
        M = mul(M, [1, 0, -P.kx, P.sy, 0, 0]);
        M = mul(M, scl(big * L.kx, big * L.ky));
        this._bind(p, 'u_t', 0, t.t); this._u1(p, 'u_a', al); this._u1(p, 'u_foot', 0.5 + foot / E);
        this._rect(M, [-E / 2, -E / 2 - foot, E / 2, E / 2 - foot]);
        // тень-касание у опоры: фигура «стоит», а не висит над доской
        const lift = Math.max(0, L.z);
        const ka = Math.max(0, 1 - lift / (S * 0.45));
        if (ka > 0.02) blobs.push([L.x, L.y + foot * L.ky, S * 0.33 * big * Math.abs(L.kx), S * (tilt ? 0.13 : 0.1), 0.34 * ka * Math.min(1, L.alpha)]);
      }
      // спрайты в прыжке: пятно на полу под ними (как в Canvas)
      for (const sc of v.scenes) for (const s of sc.sprites) {
        if (!s.visible || !s.shadow || s.z <= 1) continue;
        const size = S * s.scale, k = clamp(1 - s.z / (S * 2.5), 0.3, 1);
        blobs.push([s.x, s.y + S * 0.4, size * 0.3 * k, size * 0.07 * k * (tilt ? 1.6 : 1), 0.28 * k * s.alpha]);
      }
      p = this._use('blob');
      for (const [x, y, rx, ry, a] of blobs) { this._u4(p, 'u_c', a, a, a, a); this._rect(tr(x, y), [-rx, -ry, rx, ry]); }
      this._blend('none');
      const r = Math.max(0.6, S * v.dpr * 0.5 * 0.018);
      this._full(B, 'blur', q => { this._bind(q, 'u_t', 0, A.t); this._u2(q, 'u_d', r / w, 0); });
      this._full(A, 'blur', q => { this._bind(q, 'u_t', 0, B.t); this._u2(q, 'u_d', 0, r / h); });
      this.shadowTex = A;
    }
    _liveVer(s) { return s && s.puppet && !s.image ? s.puppet.drawn : 0; }

    /* --------------------- Светящиеся детали фигур --------------------- */
    /** Где на картинке фигуры светящиеся детали (по карте материалов), их цвет и сколько их. */
    _emission(cv) {
      if (!this.emi) this.emi = new WeakMap();
      let e = this.emi.get(cv);
      if (e !== undefined) return e;
      e = null;
      const mc = LC.Sets.materialOf(cv);
      if (mc) {
        const N = 24;
        if (!this._ec) { const c = document.createElement('canvas'); c.width = c.height = N; this._ec = c.getContext('2d', { willReadFrequently: true }); }
        const g = this._ec;
        const read = src => { g.clearRect(0, 0, N, N); g.drawImage(src, 0, 0, N, N); return g.getImageData(0, 0, N, N).data; };
        const m = read(mc), c = read(cv);
        let W = 0, X = 0, Y = 0, R = 0, G = 0, B = 0;
        for (let i = 0; i < N * N; i++) {
          const w = (m[i * 4 + 2] / 255) * (m[i * 4 + 3] / 255);
          if (w < 0.03) continue;
          X += (i % N + 0.5) * w; Y += (Math.floor(i / N) + 0.5) * w; W += w;
          R += c[i * 4] * w; G += c[i * 4 + 1] * w; B += c[i * 4 + 2] * w;
        }
        if (W > 0.15) {
          const mx = Math.max(R, G, B) || 1, col = [R / mx, G / mx, B / mx];
          // огонь (жёлтое, оранжевое, красное) мерцает, магия — медленно дышит
          e = { x: X / W / N, y: Y / W / N, p: W / (N * N), col, fire: col[1] < 0.95 && col[2] < 0.62 };
        }
      }
      this.emi.set(cv, e);
      return e;
    }
    /** Источники света от светящихся деталей фигур (в сумерках и ночью). */
    _lights(items, tilt) {
      const v = this.view, S = v.sq, K = LC.BoardView.K, m = this.mood, out = [];
      if (!(m.emi > 0) || v.fx.lights === false) return out;
      const t = performance.now() / 1000;
      for (const it of items) {
        let img, x, y, foot, kx = 1, ky = 1, a = 1, seed, key;
        if (it.s) {
          const s = it.s;
          if (!s.visible || s.alpha < 0.05 || s.draw || !s.type || !s.color) continue;
          img = v.pieceImage(s.type, s.color);
          x = s.x + s.ox; y = s.y - s.z + s.oy; foot = s.y + K.GROUND * S;
          kx = s.sx * s.scale; ky = s.sy * s.scale; a = clamp(s.alpha, 0, 1);
          seed = s._ls || (s._ls = Math.random() * 100); key = s;
        } else {
          if (it.sq === v.fallen) continue;
          const info = LC.pieceInfo(it.p), c = v.center(it.sq);
          img = v.pieceImage(info.type, info.color);
          x = c.x; y = c.y; foot = c.y + K.GROUND * S; seed = it.sq * 1.37; key = it.sq;
        }
        const e = this._emission(img);
        if (!e) continue;
        const live = v.fx.flicker !== false;
        const f = !live ? 1 : e.fire
          ? 0.84 + 0.09 * Math.sin(t * 9.7 + seed) + 0.05 * Math.sin(t * 23.3 + seed * 2.1) + 0.03 * Math.sin(t * 41 + seed * 0.7)
          : 0.93 + 0.07 * Math.sin(t * 2.1 + seed);
        // сила света — по площади светящегося (глазки светят чуть-чуть, посох и призрак — сильно)
        const k = (1 - Math.exp(-e.p * 45)) * a;
        if (k < 0.02) continue;
        out.push({ key, e, f, k, live,
          bx: x + (e.x - 0.5) * S * kx, by: tilt ? foot : y + (e.y - 0.5) * S * ky,
          r: S * (0.8 + 1.5 * k) });
      }
      return out;
    }
    /** Ореол светящихся деталей для свечения (точка рисунка → экран через M). */
    _glowAt(L, M) {
      const S = this.view.sq, z = Math.hypot(M[0], M[1]);
      this.glows.push({ p: ap(M, (L.e.x - 0.5) * S, (L.e.y - 0.5) * S), r: S * z * (0.18 + 0.35 * L.k), c: L.e.col, I: Math.min(1, 0.25 + L.k) * L.f });
    }

    /* --------------------------- Свет от эффектов --------------------------- */
    _lightPass(OV, AD, bright) {
      const v = this.view, S = v.sq, n = v.size, gl = this.gl;
      const check = v.checkSq >= 0, lights = this.lights;
      this.lmOn = !!(OV || bright || check || lights.length);
      if (!this.lmOn) return;
      const R = this.lmR = [-S * 2, -S * 2, n + S * 2, n + S * 2];
      const N = 192, A = this._rt('lmA', N, N, false, true), B = this._rt('lmB', N, N, false, true);
      this._target(A, GLRenderer.boardNdc(R));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      this._blend('add');
      // мелкие яркие частицы после размытия становятся слабыми — усиление
      const gain = this.hdr ? 4 : 1.5;
      if (bright) this._layer(AD, 0, gain, null);
      if (OV) this._layer(OV, 1, gain * 0.7 * this.fxGlow, null);
      if (check) {
        const c = v.center(v.checkSq), r = S * 1.5, p = this._use('blob');
        this._u4(p, 'u_c', 0.55, 0.06, 0.04, 0.55);
        this._rect(tr(c.x, c.y), [-r, -r, r, r]);
      }
      // факелы, руны, лампочки: пятно света вокруг фигуры
      if (lights.length) {
        const p = this._use('blob'), gain = (this.hdr ? 1.6 : 1) * this.mood.emi;
        for (const L of lights) {
          const I = L.k * L.f * gain, c = L.e.col;
          this._u4(p, 'u_c', c[0] * I, c[1] * I, c[2] * I, I);
          this._rect(tr(L.bx, L.by), [-L.r, -L.r, L.r, L.r]);
        }
      }
      this._blend('none');
      const st = S * 0.3 * N / (R[2] - R[0]);
      for (let i = 0; i < 2; i++) {
        this._full(B, 'blur', q => { this._bind(q, 'u_t', 0, A.t); this._u2(q, 'u_d', st / N, 0); });
        this._full(A, 'blur', q => { this._bind(q, 'u_t', 0, B.t); this._u2(q, 'u_d', 0, st / N); });
      }
      this.lmTex = A;
    }
    /** Общие для пола и фигур параметры света (один раз за кадр на программу). */
    _lightUniforms(p) {
      if (p.stamp === this.frame) return;
      p.stamp = this.frame;
      const v = this.view, R = this.lmR || [0, 0, 1, 1];
      this._u3(p, 'u_L', KEY[0], KEY[1], KEY[2]);
      this._u4(p, 'u_lmR', R[0], R[1], 1 / (R[2] - R[0]), 1 / (R[3] - R[1]));
      this._u2(p, 'u_lmPx', 1.5 / 192, 1.5 / 192);
      this._u1(p, 'u_lmK', this.lmOn ? 1 : 0);
      this._u4(p, 'u_dim', ...this.dim);
      this._u1(p, 'u_S', v.sq);
      this._u4(p, 'u_haze', ...this.haze);
      this._u1(p, 'u_bufH', this.canvas.height);
      const m = this.mood, n = v.size;
      this._u3(p, 'u_amb', ...m.amb); this._u3(p, 'u_key', ...m.key); this._u3(p, 'u_rimC', ...m.rim);
      this._u1(p, 'u_specK', m.spec); this._u1(p, 'u_emiK', m.emi);
      this._u3(p, 'u_eye', n / 2, v.tilt ? n * 1.5 : n / 2, n * 1.2);
    }

    /* ------------------------------ Пол ------------------------------ */
    _floorPass(th, V, FL, bgPx, tilt, shadowOn) {
      const v = this.view, S = v.sq, n = v.size, K = LC.BoardView.K;
      const bg = this._texOf(v._bg, 0, true);
      if (!bg.aniso && this.aniso) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, bg.t);
        gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        bg.aniso = true;
      }
      const ov = this._texOf(FL.c, this.frame, tilt);
      const p = this._use('floor');
      this._lightUniforms(p);
      this._bind(p, 'u_bg', 0, bg.t);
      this._bind(p, 'u_ov', 2, ov.t);
      this._bind(p, 'u_sh', 3, shadowOn ? this.shadowTex.t : null);
      this._bind(p, 'u_lm', 4, this.lmOn ? this.lmTex.t : null);
      this._u1(p, 'u_n', n);
      this._u2(p, 'u_bgPx', 1.2 / v._bg.width, 1.2 / v._bg.height);
      this._u1(p, 'u_bump', (BUMP[th.texture] || BUMP.plain) * v._bg.width / 16);
      this._u1(p, 'u_gloss', th.gloss !== undefined ? th.gloss : (K.GLOSS[th.texture] || 0));
      this._u4(p, 'u_ovR', V.x0, V.y0, V.r / FL.c.width, V.r / FL.c.height);
      const R = this.shR || [0, 0, 1, 1];
      this._u4(p, 'u_shR', R[0], R[1], 1 / (R[2] - R[0]), 1 / (R[3] - R[1]));
      this._u1(p, 'u_shOn', shadowOn ? 1 : 0);
      this._u1(p, 'u_shK', this.mood.sh);
      if (tilt) {
        const fr = this._frameCanvas(th);
        this._bind(p, 'u_fr', 1, this._texOf(fr.c, 0, true).t);
        this._u4(p, 'u_frR', fr.R[0], fr.R[1], 1 / (fr.R[2] - fr.R[0]), 1 / (fr.R[3] - fr.R[1]));
        this._u1(p, 'u_frOn', 1);
      } else { this._bind(p, 'u_fr', 1, null); this._u1(p, 'u_frOn', 0); }
      const bc = [[V.x0, V.y0], [V.x1, V.y0], [V.x1, V.y1], [V.x0, V.y1]];
      this._quad(bc.map(q => hp(this.H, q[0], q[1])), null, bc);
    }
    /** Рамка объёмной доски (рисуется один раз на тему и размер). */
    _frameCanvas(th) {
      const v = this.view, S = v.sq, n = v.size, F = S * LC.BoardView.K.FRAME;
      const r = Math.min(v.dpr * 2, 2048 / (n + 2 * F)), pad = 2 / r;
      const key = [th.frame, th.frameTexture, n, r].join('|');
      if (this._fr && this._fr.key === key) return this._fr;
      const R = [-F - pad, -F - pad, n + F + pad, n + F + pad];
      const c = document.createElement('canvas');
      c.width = Math.ceil((R[2] - R[0]) * r); c.height = Math.ceil((R[3] - R[1]) * r);
      const g = c.getContext('2d');
      g.setTransform(r, 0, 0, r, -R[0] * r, -R[1] * r);
      v._frameFlat(g, th);
      R[2] = R[0] + c.width / r; R[3] = R[1] + c.height / r;
      return (this._fr = { key, c, R });
    }
    /** Торец объёмной доски и её тень на столе. */
    _slab(th, tc) {
      const v = this.view, S = v.sq, n = v.size, F = S * LC.BoardView.K.FRAME, z = tc.z;
      const C = (pt, dy) => [pt.x * z + tc.ox, (pt.y + (dy || 0)) * z + tc.oy];
      const a = v.proj(-F, -F), b = v.proj(n + F, -F), c = v.proj(n + F, n + F), d = v.proj(-F, n + F);
      const T = S * LC.BoardView.K.SLAB * v._fs(n + F);
      const sy = S * 0.2;
      // тень: размытый четырёхугольник ниже доски
      this._poly([C(a, sy), C(b, sy), C(c, T + sy), C(d, T + sy)], S * 0.3 * z, [0, 0, 0, 0.6], [0, 0, 0, 0.6], [0, 0, 0, 0.6], 0, 1);
      const fr = rgba(th.frame), L = this.mood.mul;
      const sh = k => { const m = x => k >= 0 ? x + (1 - x) * k : x * (1 + k); return [m(fr[0]) * L[0], m(fr[1]) * L[1], m(fr[2]) * L[2], 1]; };
      const top = C(d)[1], bot = C(d, T)[1];
      this._poly([C(d, -1), C(c, -1), C(c, T), C(d, T)], 0.6, sh(0.25), sh(-0.05), sh(-0.6), top, bot, 0.12);
    }
    /** Выпуклый четырёхугольник pts (экран) с краем blur; цвет — градиент c0 → c1 → c2 по высоте от y0 до y1 (c1 в доле mid). */
    _poly(pts, blur, c0, c1, c2, y0, y1, mid) {
      const p = this._use('poly');
      // края: внешняя нормаль и сдвиг (обход по часовой стрелке на экране, y вниз)
      const cx = pts.reduce((s, q) => s + q[0], 0) / 4, cy = pts.reduce((s, q) => s + q[1], 0) / 4;
      const e = [];
      for (let i = 0; i < 4; i++) {
        const A = pts[i], B = pts[(i + 1) % 4];
        let nx = B[1] - A[1], ny = A[0] - B[0];
        const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        if (nx * (cx - A[0]) + ny * (cy - A[1]) > 0) { nx = -nx; ny = -ny; }
        e.push(nx, ny, nx * A[0] + ny * A[1]);
      }
      this.gl.uniform3fv(this._loc(p, 'u_e'), e);
      this._u1(p, 'u_blur', blur);
      const pm = c => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]];
      this._u4(p, 'u_c0', ...pm(c0)); this._u4(p, 'u_c1', ...pm(c1)); this._u4(p, 'u_c2', ...pm(c2));
      this._u3(p, 'u_g', y0, y1, mid || 0.5);
      this._u1(p, 'u_bufH', this.canvas.height); this._u1(p, 'u_dpr', this.view.dpr);
      const m = blur * 2 + 2;
      const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
      const x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0b = Math.min(...ys) - m, y1b = Math.max(...ys) + m;
      this._quad([[x0, y0b], [x1, y0b], [x1, y1b], [x0, y1b]]);
    }

    /* ------------------------------ Фигуры ------------------------------ */
    /** Картинка со светом: M — система рисунка → экран, B — та же система → доска, rect — где картинка. */
    _lit(cv, ver, M, B, rect, o) {
      o = o || {};
      const t = this._texOf(cv, ver, true), fx = this.view.fx;
      const nm = fx.normals !== false && o.mode !== 3 ? this._normals(t) : null;
      // материал: карта набора (металл блестит, ткань матовая, руны светятся) или общий для картинки.
      // Текстура загружается до привязки остальных: загрузка занимает активный блок и вытеснила бы карту света
      let mt = null;
      if (!o.mode || o.mode === 1) { const mc = LC.Sets.materialOf(cv); if (mc) mt = this._texOf(mc, ver, true); }
      this._target(this.rts.scene, this.sceneNdc);
      this._blend('over');
      const p = this._use('sprite');
      this._lightUniforms(p);
      this._bind(p, 'u_t', 0, t.t);
      this._bind(p, 'u_nm', 1, nm ? nm.t : null);
      this._bind(p, 'u_lm', 4, this.lmOn ? this.lmTex.t : null);
      this._u1(p, 'u_hasN', nm ? 1 : 0);
      this._u1(p, 'u_a', o.alpha === undefined ? 1 : o.alpha);
      this._u1(p, 'u_lod', o.lod || 0);
      const tn = o.tint;
      this._u4(p, 'u_tint', tn ? tn[0] : 0, tn ? tn[1] : 0, tn ? tn[2] : 0, tn ? tn[3] : 0);
      this._u1(p, 'u_flash', o.flash || 0);
      this._ui(p, 'u_mode', o.mode || 0);
      this._bind(p, 'u_mt', 2, mt ? mt.t : null);
      this._u1(p, 'u_hasM', mt ? 1 : 0);
      const md = cv._md || DEF_MAT;
      this._u3(p, 'u_mdef', md[0], md[1], md[2] || 0);
      this._u1(p, 'u_fxk', o.fx ? 1 : 0);
      this._u1(p, 'u_emiF', o.emiF || 1);
      if (o.mode === 2) this._u4(p, 'u_glow', ...o.glow);
      if (o.mode === 1) {
        const I = this.Hinv;
        this.gl.uniformMatrix3fv(this._loc(p, 'u_inv'), false, [I[0], I[3], I[6], I[1], I[4], I[7], I[2], I[5], I[8]]);
        this._u1(p, 'u_n', this.view.size); this._u1(p, 'u_dpr', this.view.dpr);
        this._u2(p, 'u_refl', o.refl[0], o.refl[1]);
      }
      this._rect(M, rect, B, o.uv);
    }
    _items(items, tilt) {
      const v = this.view, S = v.sq, K = LC.BoardView.K;
      const drawn = new Set();
      for (const it of items) {
        if (it.s) {
          const s = it.s;
          let A = this.cam;
          if (tilt) { const g = v._ground(s); A = this.bill(g.x, g.y); this._anchored(it.sc, s, 'under', g); }
          this._sprite(it.sc, s, A);
          if (tilt) { this._anchored(it.sc, s, 'over', v._ground(s)); drawn.add(s); }
        } else {
          let A = this.cam;
          if (tilt) { const c = v.center(it.sq); A = this.bill(c.x, c.y + K.GROUND * S); }
          this._piece(it, A);
        }
      }
      // слои, привязанные к спрайту, которого уже нет на сцене
      if (tilt) for (const sc of v.scenes) {
        const rest = new Set();
        for (const e of sc.effects) if (e.anchor && !drawn.has(e.anchor)) rest.add(e.anchor);
        for (const s of rest) { const g = v._ground(s); this._anchored(sc, s, 'under', g); this._anchored(sc, s, 'over', g); }
      }
    }
    _piece(it, A) {
      const v = this.view, S = v.sq, info = LC.pieceInfo(it.p), c = v.center(it.sq);
      let img = v.pieceImage(info.type, info.color), T, rect = [-S / 2, -S / 2, S / 2, S / 2], o;
      const fi = it.sq === v.fallen && v.fallenPiece ? v.fallenPiece(info.type, info.color) : null;
      if (fi && !fi._lie) {
        // набор нарисовал павшего короля сам (лужица): рисунок стоит на клетке как есть
        img = fi; T = tr(c.x, c.y);
      } else if (it.sq === v.fallen) {
        // король, получивший мат: лежит и посерел, как в конце анимации мата
        if (fi) img = fi;
        T = mul(tr(c.x, c.y + S * 0.4), rot(v.fallenRot(info.color))); rect = [-S / 2, -S * 0.9, S / 2, S * 0.1];
        const F = LC.Anim && LC.Anim.FALLEN;
        if (F) o = { tint: [...rgba(F.tint).slice(0, 3), F.amount] };
      }
      else if (it.sq === v.selected) T = tr(c.x, c.y - S * 0.06);
      else T = tr(c.x, c.y);
      const M = mul(A, T), L = this.lightBy.get(it.sq);
      if (L) this._glowAt(L, M);
      this._lit(img, 0, M, T, rect, Object.assign({ emiF: L ? L.f : 1 }, o));
    }
    /** Спрайт анимации (как Scene.drawSprite): шлейф, ореол, картинка с оттенком и вспышкой. */
    _sprite(sc, s, A) {
      if (!s.visible || s.alpha <= 0.001) return;
      const v = this.view, S = v.sq, size = S * s.scale;
      let T = tr(s.x + s.ox, s.y - s.z + s.oy + s.pivotY * size);
      if (s.rot) T = mul(T, rot(s.rot));
      T = mul(T, scl(s.sx * s.scale, s.sy * s.scale));
      T = mul(T, tr(0, -s.pivotY * S));
      const E = S * (1 + 2 * (s.pad || 0));
      const alpha = clamp(s.alpha, 0, 1);
      const tint = s.tint && s.tintAmount > 0 ? [...rgba(s.tint).slice(0, 3), clamp(s.tintAmount, 0, 1)] : null;
      if (s.trail && s._hist && s._hist.length > 2 && !s.draw && !s.clip) this._trail(sc, s, A, E, tint);
      let cv, ver, rect = [-E / 2, -E / 2, E / 2, E / 2];
      if (s.draw || s.clip) { const r = this._custom(sc, s, A, E); cv = r.c; ver = this.frame; rect = r.rect; }
      else { cv = sc.spriteImage(s); ver = this._liveVer(s); }
      if (!cv || !cv.width) return;
      const M = mul(A, T);
      if (s.glow && s.glowSize > 0) {
        const g = rgba(s.glow), k = s.glowSize * 0.6;
        const scale = Math.hypot(M[0], M[1]) || 1, pad = k / scale;
        const big = [rect[0] - pad, rect[1] - pad, rect[2] + pad, rect[3] + pad];
        const fu = pad / (rect[2] - rect[0]), fv = pad / (rect[3] - rect[1]);
        this._lit(cv, ver, M, T, big, { mode: 2, glow: [g[0] * g[3], g[1] * g[3], g[2] * g[3], 1], alpha, lod: Math.log2(Math.max(1, s.glowSize * v.dpr * 0.5)),
          uv: [[-fu, -fv], [1 + fu, -fv], [1 + fu, 1 + fv], [-fu, 1 + fv]] });
      }
      const L = this.lightBy.get(s);
      if (L) this._glowAt(L, M);
      this._lit(cv, ver, M, T, rect, { alpha, tint, flash: s.flash > 0.01 ? s.flash : 0, fx: !!s.draw, emiF: L ? L.f : 1 });
    }
    /** Спрайт, который рисует себя сам (draw) или обрезан (clip): кадр на свой холст. */
    _custom(sc, s, A, E) {
      const v = this.view, S = v.sq;
      const half = s.draw ? E : E / 2;
      const k0 = Math.hypot(A[0], A[1]) * Math.max(Math.abs(s.sx * s.scale), Math.abs(s.sy * s.scale), 0.05) * v.dpr;
      const px = Math.max(8, Math.min(1024, Math.ceil(2 * half * k0)));
      const c = s._glc || (s._glc = document.createElement('canvas'));
      if (c.width !== px || c.height !== px) { c.width = px; c.height = px; }
      const g = c.getContext('2d'), k = px / (2 * half);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, px, px);
      g.save();
      g.setTransform(k, 0, 0, k, px / 2, px / 2);
      if (s.clip) { g.beginPath(); s.clip(g, S); g.clip(); }
      try {
        if (s.draw) s.draw(g, S, s);
        else { const img = sc.spriteImage(s); if (img) g.drawImage(img, -E / 2, -E / 2, E, E); }
      } catch (e) { console.error(e); }
      g.restore();
      return { c, rect: [-half, -half, half, half] };
    }
    /** Шлейф быстрого спрайта (как Scene.drawTrail). */
    _trail(sc, s, A, E, tint) {
      const h = s._hist, now = sc.time, S = this.view.sq;
      const cx = s.x + s.ox, cy = s.y - s.z + s.oy;
      let img = null, ver = 0;
      for (const [lag, al] of [[70, 0.1], [45, 0.17], [22, 0.27]]) {
        let best = null;
        for (const e of h) if (!best || Math.abs(now - lag - e.t) < Math.abs(now - lag - best.t)) best = e;
        const dt = now - best.t;
        if (dt < lag * 0.5) continue;
        const d = Math.hypot(cx - best.x, cy - best.y);
        const speed = d / S / dt * 1000;
        const k = clamp((speed - 3) / 4, 0, 1);
        if (k <= 0 || d < S * 0.05) continue;
        if (!img) { img = sc.spriteImage(s); ver = this._liveVer(s); }
        if (!img) return;
        let T = tr(best.x, best.y + best.pivotY * S * best.scale);
        if (best.rot) T = mul(T, rot(best.rot));
        T = mul(T, scl(best.sx * best.scale, best.sy * best.scale));
        T = mul(T, tr(0, -best.pivotY * S));
        this._lit(img, ver, mul(A, T), T, [-E / 2, -E / 2, E / 2, E / 2], { mode: 3, alpha: clamp(s.alpha, 0, 1) * al * k, tint });
      }
    }
    /** Отражения фигур в блестящей доске (объёмный вид). */
    _reflections(items, th) {
      const v = this.view, S = v.sq, K = LC.BoardView.K;
      const gloss = th.gloss !== undefined ? th.gloss : (K.GLOSS[th.texture] || 0);
      if (gloss < 0.03) return;
      for (const it of items) {
        const L = v._look(it, true);
        if (!L) continue;
        const s = it.s, gx = s ? s.x + s.ox : L.x, gy = (s ? s.y : L.y) + K.GROUND * S;
        const E = S * L.ext;
        let M = mul(this.bill(gx, gy), [1, 0, 0, -1, 0, 2 * gy]);
        let B = [1, 0, 0, 1, 0, 0], rect;
        if (s) {
          let T = tr(s.x + s.ox, s.y - s.z + s.oy + s.pivotY * S * s.scale);
          if (s.rot) T = mul(T, rot(s.rot));
          T = mul(T, scl(s.sx * s.scale, s.sy * s.scale));
          T = mul(T, tr(0, -s.pivotY * S));
          M = mul(M, T); B = T; rect = [-E / 2, -E / 2, E / 2, E / 2];
        } else rect = [L.x - S / 2, L.y - S / 2, L.x + S / 2, L.y + S / 2];
        const ext = s ? L.ext : 1;
        this._lit(L.img, L.live ? this._liveVer(s) : 0, M, B, rect,
          { mode: 1, alpha: gloss * Math.min(1, L.alpha), lod: 1, refl: [0.5 + K.GROUND / ext, 0.6 / ext] });
      }
    }
    /** Эффекты, привязанные к спрайту (объёмный вид): рисуются на холст вокруг его опоры и встают вместе с ним. */
    _anchored(sc, s, layer, g) {
      if (!sc.effects.some(e => e.layer === layer && e.anchor === s)) return;
      this._billboard(g, c => sc.drawEffects(c, layer, s));
    }
    /** Осколки и частицы с опорой (объёмный вид). */
    _anchoredGroups() {
      for (const sc of this.view.scenes) {
        const groups = new Set();
        for (const f of sc.frags) if (f.bb) groups.add(f.bb);
        for (const p of sc.particles) if (p.bb) groups.add(p.bb);
        for (const bb of groups) {
          this._billboard(bb, c => { sc.drawFrags(c, f => f.bb === bb); sc.drawParticles(c, p => p.bb === bb && p.blend !== 'lighter'); });
          if (sc.particles.some(p => p.bb === bb && p.blend === 'lighter')) {
            this._blend('add');
            this._billboard(bb, c => sc.drawParticles(c, p => p.bb === bb && p.blend === 'lighter'), true);
            this._blend('over');
          }
        }
      }
    }
    /** Холст в координатах доски вокруг опоры g; на экран — тем же преобразованием, что и спрайт на этой опоре. */
    _billboard(g, draw, keepBlend) {
      const v = this.view, S = v.sq, A = this.bill(g.x, g.y);
      const R = [g.x - S * 3, g.y - S * 4.5, g.x + S * 3, g.y + S * 1.5];
      const r = Math.min(Math.hypot(A[0], A[1]) * v.dpr, 1536 / (R[2] - R[0]));
      const i = this._poolI++;
      const c = this.pool[i] || (this.pool[i] = document.createElement('canvas'));
      const w = Math.ceil((R[2] - R[0]) * r), h = Math.ceil((R[3] - R[1]) * r);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const x = c.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      x.clearRect(0, 0, w, h);
      x.setTransform(r, 0, 0, r, -R[0] * r, -R[1] * r);
      try { draw(x); } catch (e) { console.error(e); }
      const t = this._texOf(c, this.frame, false);
      this._target(this.rts.scene, this.sceneNdc);
      if (!keepBlend) this._blend('over');
      const p = this._use('tex');
      this._bind(p, 'u_t', 0, t.t); this._u1(p, 'u_a', 1); this._ui(p, 'u_mode', this.moodDim && !keepBlend ? 2 : 0);
      this._u3(p, 'u_mul', ...this.mood.mul);
      this._rect(A, R);
    }
    _drag(tilt) {
      const v = this.view, d = v.drag;
      if (!d || !d.started) return;
      const p = v.display()[d.from];
      if (!p) return;
      const S = v.sq, info = LC.pieceInfo(p), img = v.pieceImage(info.type, info.color), k = S * 1.15;
      const A = tilt ? this.bill(d.x, d.y + LC.BoardView.K.GROUND * S) : this.cam;
      const rect = [d.x - k / 2, d.y - k * 0.62, d.x + k / 2, d.y + k * 0.38];
      this._lit(img, 0, A, [1, 0, 0, 1, 0, 0], rect);
    }

    /* ------------------------- Свечение и итог ------------------------- */
    _bloom(OV, AD, bright, H) {
      const gl = this.gl;
      const w0 = Math.ceil(this.canvas.width / 2), h0 = Math.ceil(this.canvas.height / 2);
      const E = this._rt('bl0', w0, h0);
      this._target(E, this.sceneNdc);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      this._blend('add');
      if (bright) this._layer(AD, 0, 1.1, H);
      if (OV) this._layer(OV, 1, 0.9 * this.fxGlow, H);
      if (this.glows.length) {
        const p = this._use('blob'), k = 0.8 * this.mood.emi;
        for (const g of this.glows) { const I = g.I * k; this._u4(p, 'u_c', g.c[0] * I, g.c[1] * I, g.c[2] * I, I); this._rect(tr(g.p[0], g.p[1]), [-g.r, -g.r, g.r, g.r]); }
      }
      this._blend('none');
      const down = [E];
      for (let i = 1; i <= 4; i++) {
        const prev = down[i - 1], r = this._rt('bd' + i, prev.w / 2, prev.h / 2);
        this._full(r, 'down', p => { this._bind(p, 'u_t', 0, prev.t); this._u2(p, 'u_px', 1 / prev.w, 1 / prev.h); });
        down.push(r);
      }
      let cur = down[4];
      for (let i = 3; i >= 0; i--) {
        const tgt = this._rt('bu' + i, down[i].w, down[i].h), src = cur;
        this._full(tgt, 'up', p => { this._bind(p, 'u_t', 0, src.t); this._u2(p, 'u_px', 1 / src.w, 1 / src.h); });
        cur = tgt;
      }
      return cur;
    }
    _post(scene, bloom) {
      const v = this.view, gl = this.gl;
      this._blend('none');
      this._target(null, [2, 2, -1, -1]);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const p = this._use('post');
      this._bind(p, 'u_t', 0, scene.t);
      this._bind(p, 'u_bl', 1, bloom ? bloom.t : null);
      this._u1(p, 'u_bk', bloom ? 1.25 : 0);
      // ударные волны: экранные координаты, радиус растёт, сила гаснет
      const S = v.sq, z = this.cam[0], ws = [];
      this.waves = this.waves.filter(w => v.clock - w.t0 < WAVE_MS);
      for (let i = 0; i < 4; i++) {
        const w = this.waves[i];
        if (!w) { ws.push(0, 0, 0, 0); continue; }
        const t = (v.clock - w.t0) / WAVE_MS, q = hp(this.H, w.x, w.y);
        const pw = 0.6 + 0.4 * Math.min(2, w.p);
        ws.push(q[0] / q[2], q[1] / q[2], S * z * (0.12 + 1.5 * t) * pw, S * z * 0.07 * pw * (1 - t) * (1 - t));
      }
      gl.uniform4fv(this._loc(p, 'u_w'), ws);
      this._u1(p, 'u_ca', v.camPunch > 0.002 ? v.camPunch * S * z * 1.2 : 0);
      this._u1(p, 'u_vig', 0.35 * clamp(v.cam.dim, 0, 1));
      // вспышки на весь экран (как drawFlashes): по очереди поверх друг друга
      let F = [0, 0, 0, 0];
      for (const sc of v.scenes) for (const f of sc.flashes) {
        const t = (sc.time - f.start) / f.dur, a = clamp(f.alpha * (1 - t), 0, 1), c = rgba(f.color);
        F = [c[0] * a + F[0] * (1 - a), c[1] * a + F[1] * (1 - a), c[2] * a + F[2] * (1 - a), a + F[3] * (1 - a)];
      }
      this._u4(p, 'u_flash', ...F);
      this._u2(p, 'u_css', this.css[0], this.css[1]);
      this._u1(p, 'u_dpr', v.dpr); this._u1(p, 'u_bufH', this.canvas.height);
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]];
      this._quad(q, q, q);
    }
  }

  LC.GLRenderer = GLRenderer;
  LC.GLMath = { tiltMatrix, inv3, hp, mul, ap };
})(typeof window !== 'undefined' ? window : globalThis);
