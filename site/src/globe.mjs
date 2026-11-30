// The orthographic surface renderer is adapted from the Anabasis Visualizer.
import { eraGrade } from './era-grade.mjs';

const RADIANS = Math.PI / 180;
// Both textures use Natural Earth shorelines. The regional crop adds slopes
// derived from the ETOPO 2022 15 arc-second elevation model.
const TEXTURE_URL = new URL('../assets/globe-relief.webp', import.meta.url).href;
const REGIONAL_TEXTURE_URL = new URL('../assets/globe-detail.webp', import.meta.url).href;
// West, south, east, north of the Punjab area crop of the relief raster.
const REGIONAL_BOUNDS = [59, 21, 93, 42];
const DETAIL_MIN_RADIUS = 450;
const DETAIL_FULL_RADIUS = 800;
const DETAIL_BLEND_DEGREES = 2.2;
const DETAIL_FRAME_MIN = .52;
const DETAIL_FRAME_FULL = .68;
const HALO_RATIO = .046;
const HALO_PIXELS = 22;
const RELIEF_DARK = .54;
const RELIEF_LIGHT = .96;
const SHADE = {
  air: [87, 105, 115],
  airLight: [40, 37, 32],
  water: [16, 30, 45],
  waterLight: [11, 17, 21],
  waterGlint: [10, 14, 16],
  waterRim: [9, 16, 20],
  stone: [59, 53, 43],
  stoneLight: [178, 167, 142],
};

const shaderColor = values => `vec3(${values.map(channel => (channel / 255).toFixed(6)).join(', ')})`;
const shaderVector = values => `vec3(${values.map(value => value.toFixed(6)).join(', ')})`;
function unitVector(vector) {
  const length = Math.hypot(...vector);
  return vector.map(component => component / length);
}
const keyLight = unitVector([-.46, .57, .68]);
const waterHalfVector = unitVector([keyLight[0], keyLight[1], keyLight[2] + 1]);

function detailAmount(camera) {
  // Detail follows the display scale even when the Canvas fallback reduces its
  // internal raster resolution. Both renderers blend the same geography.
  const framing = camera.radius / Math.min(camera.width, camera.height);
  const displayScale = Math.min(globalThis.devicePixelRatio || 1, 2);
  return smoothstep((camera.radius * displayScale - DETAIL_MIN_RADIUS) / (DETAIL_FULL_RADIUS - DETAIL_MIN_RADIUS))
    * smoothstep((framing - DETAIL_FRAME_MIN) / (DETAIL_FRAME_FULL - DETAIL_FRAME_MIN));
}

function haloFraction(camera) {
  return Math.min(HALO_RATIO, HALO_PIXELS / camera.radius);
}

function projectPoint([longitude, latitude], lon, sinCenter, cosCenter, x, y, radius) {
  const lat = latitude * RADIANS;
  const lonDelta = (longitude - lon) * RADIANS;
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const meridian = cosLat * Math.cos(lonDelta);
  const depth = sinCenter * sinLat + cosCenter * meridian;

  return {
    x: x + radius * cosLat * Math.sin(lonDelta),
    y: y - radius * (cosCenter * sinLat - sinCenter * meridian),
    visible: depth > 0,
    depth,
  };
}

export function project(point, { lon, lat, x, y, radius }) {
  const center = lat * RADIANS;
  return projectPoint(point, lon, Math.sin(center), Math.cos(center), x, y, radius);
}

export function createProjector({ lon, lat, x, y, radius }) {
  const center = lat * RADIANS;
  const sinCenter = Math.sin(center);
  const cosCenter = Math.cos(center);
  return point => projectPoint(point, lon, sinCenter, cosCenter, x, y, radius);
}

const [WEST, SOUTH, EAST, NORTH] = REGIONAL_BOUNDS;
const regionCenter = { lon: (WEST + EAST) / 2, lat: (SOUTH + NORTH) / 2 };
const regionProject = createProjector({ ...regionCenter, x: 0, y: 0, radius: 1 });
const regionAngularRadius = Math.max(...[
  [WEST, SOUTH], [WEST, NORTH], [EAST, SOUTH], [EAST, NORTH],
].map(point => Math.acos(regionProject(point).depth)));

function needsRegionalTexture(camera) {
  // Fetch ahead of the detail transition while zooming. A globe fully inside
  // the viewport and a close view on the other side of Earth use the base map.
  const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
  if (camera.radius * scale < DETAIL_MIN_RADIUS * .72
      || camera.radius <= Math.min(camera.width, camera.height) * DETAIL_FRAME_MIN) return false;
  const maxOffsetX = Math.max(Math.abs(camera.x), Math.abs(camera.width - camera.x));
  const maxOffsetY = Math.max(Math.abs(camera.y), Math.abs(camera.height - camera.y));
  const viewingAngle = Math.asin(Math.min(1, Math.hypot(maxOffsetX, maxOffsetY) / camera.radius));
  const cropCenter = project([regionCenter.lon, regionCenter.lat], camera);
  return cropCenter.depth >= Math.cos(viewingAngle + regionAngularRadius);
}

function basis({ lon, lat }) {
  const longitude = lon * RADIANS;
  const latitude = lat * RADIANS;
  const cosLon = Math.cos(longitude);
  const sinLon = Math.sin(longitude);
  const cosLat = Math.cos(latitude);
  const sinLat = Math.sin(latitude);
  return {
    east: [-sinLon, 0, cosLon],
    north: [-sinLat * cosLon, cosLat, -sinLat * sinLon],
    center: [cosLat * cosLon, sinLat, cosLat * sinLon],
  };
}

const vertexShaderSource = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentShaderSource = `
precision highp float;
uniform sampler2D earth;
uniform sampler2D regionalEarth;
uniform bool regionalLoaded;
uniform bool terrainEnabled;
uniform vec4 regionalBounds;
uniform float height;
uniform float detailZoom;
uniform float haloWidth;
uniform float centerU;
uniform vec2 origin;
uniform vec2 radius;
uniform vec3 east;
uniform vec3 north;
uniform vec3 center;
uniform vec4 eraTint;

const float PI = 3.141592653589793;
const vec3 atmosphere = ${shaderColor(SHADE.air)};
const vec3 atmosphereLight = ${shaderColor(SHADE.airLight)};
const vec3 incidentLight = ${shaderVector(keyLight)};
const vec3 halfVector = ${shaderVector(waterHalfVector)};

void main() {
  vec2 point = (vec2(gl_FragCoord.x, height - gl_FragCoord.y) - origin) / radius;
  point.y *= -1.0;
  float edge = length(point);
  point /= max(1.0, edge);
  float z = sqrt(max(0.0, 1.0 - dot(point, point)));
  vec3 normal = vec3(point, z);
  vec3 world = east * point.x + north * point.y + center * z;
  float longitude = atan(world.z, world.x);
  float latitude = asin(clamp(world.y, -1.0, 1.0));
  vec2 uv = vec2(0.5 + longitude / (2.0 * PI), 0.5 - latitude / PI);
#ifdef EXPLICIT_GRADIENT
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  // Longitude wraps at the antimeridian. Unwrap local derivatives before
  // choosing a mip level so adjacent fragments don't sample the entire globe.
  dx.x -= floor(dx.x + 0.5);
  dy.x -= floor(dy.x + 0.5);
#else
  // Place the implicit-LOD seam opposite the camera so the center does not
  // visibly lose detail when it crosses the antimeridian.
  uv.x += floor(centerU - uv.x + 0.5);
#endif
  float skyLight = max(0.0, dot(point, incidentLight.xy));
  vec3 sky = mix(atmosphere + skyLight * atmosphereLight, eraTint.rgb, eraTint.a);
  float edgePixels = (edge - 1.0) * min(radius.x, radius.y);
  float coverage = 1.0 - smoothstep(-0.75, 0.55, edgePixels);
  float airFalloff = max(0.0, 1.0 - max(0.0, edge - 1.0) / haloWidth);
  float halo = (0.15 + 0.22 * skyLight) * airFalloff * airFalloff * airFalloff;

#ifdef EXPLICIT_GRADIENT
  vec4 sampleColor = texture2DGradEXT(earth, uv, dx, dy);
#else
  vec4 sampleColor = texture2D(earth, uv);
#endif
  if (regionalLoaded && detailZoom > 0.0) {
    vec2 geographic = vec2(longitude, latitude) * (180.0 / PI);
    vec2 local = geographic - regionalBounds.xy;
    vec2 span = regionalBounds.zw - regionalBounds.xy;
    vec2 toEdge = min(local, span - local);
    vec2 detailUV = vec2(local.x / span.x, 1.0 - local.y / span.y);
    float blend = detailZoom * smoothstep(0.0, ${DETAIL_BLEND_DEGREES}, min(toEdge.x, toEdge.y));
#ifdef EXPLICIT_GRADIENT
    if (blend > 0.0) {
      vec2 scale = vec2(360.0, 180.0) / span;
      sampleColor = mix(sampleColor, texture2DGradEXT(regionalEarth, detailUV, dx * scale, dy * scale), blend);
    }
#else
    // Implicit mip gradients must be evaluated before the divergent limb and
    // crop-edge branches when explicit gradients are unavailable.
    sampleColor = mix(sampleColor, texture2D(regionalEarth, detailUV), blend);
#endif
  }
  if (coverage <= 0.0) {
    gl_FragColor = vec4(sky * halo, halo);
    return;
  }

  float illumination = max(0.0, dot(normal, incidentLight));
  float gray = terrainEnabled && sampleColor.a > 0.0 ? sampleColor.r / sampleColor.a : 206.0 / 255.0;
  float landTone = clamp((gray - ${RELIEF_DARK}) / (${RELIEF_LIGHT} - ${RELIEF_DARK}), 0.0, 1.0);
  landTone *= 0.7 + 0.3 * landTone;
  vec3 stone = mix(${shaderColor(SHADE.stone)}, ${shaderColor(SHADE.stoneLight)}, landTone)
    * (0.69 + 0.36 * illumination);
  stone = mix(stone, eraTint.rgb, eraTint.a);
  float grazing = 1.0 - z;
  float fresnel = grazing * grazing;
  float glint = pow(max(0.0, dot(normal, halfVector)), 16.0);
  vec3 ocean = ${shaderColor(SHADE.water)} + illumination * ${shaderColor(SHADE.waterLight)}
    + glint * ${shaderColor(SHADE.waterGlint)} + fresnel * ${shaderColor(SHADE.waterRim)};
  vec3 surface = mix(ocean, stone, sampleColor.a);
  vec3 color = mix(surface, sky, fresnel * grazing * (0.13 + 0.21 * skyLight));
  float outerAir = (1.0 - coverage) * halo;
  gl_FragColor = vec4(color * coverage + sky * outerAir, coverage + outerAir);
}`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function drawGlobePixels(gl, width, height, x, y, radiusX, radiusY, haloWidth) {
  const halo = 1 + Math.max(haloWidth, .55 / Math.min(radiusX, radiusY));
  const left = Math.max(0, Math.floor(x - radiusX * halo));
  const right = Math.min(width, Math.ceil(x + radiusX * halo));
  const bottom = Math.max(0, Math.floor(height - y - radiusY * halo));
  const top = Math.min(height, Math.ceil(height - y + radiusY * halo));
  if (left === 0 && right === width && bottom === 0 && top === height) {
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return;
  }

  // At globe scale the rest of the viewport is entirely transparent. Skip it
  // rather than running the relief shader and writing all four channels there.
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (right <= left || top <= bottom) return;
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(left, bottom, right - left, top - bottom);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.SCISSOR_TEST);
}

function globeClip({ width, height, x, y, radius }, scale) {
  const farX = Math.max(Math.abs(x), Math.abs(width - x));
  const farY = Math.max(Math.abs(y), Math.abs(height - y));
  if (radius >= Math.hypot(farX, farY)) return 'none';

  // The page's clip is independent of the canvas alpha channel. It prevents a
  // compositor from exposing the rectangular framebuffer around the globe.
  const extent = radius + Math.min(radius * HALO_RATIO, HALO_PIXELS) + 1 / scale;
  return `circle(${extent.toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)`;
}

function createWebGLRenderer(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
  });
  const attributes = gl?.getContextAttributes();
  if (!(attributes?.alpha && attributes.premultipliedAlpha)) return null;

  const explicitGradient = gl.getExtension('OES_standard_derivatives') && gl.getExtension('EXT_shader_texture_lod');
  const extensions = explicitGradient ? `#extension GL_OES_standard_derivatives : enable
#extension GL_EXT_shader_texture_lod : enable
#define EXPLICIT_GRADIENT 1
` : '';
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, extensions + fragmentShaderSource);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.clearColor(0, 0, 0, 0);

  const uniforms = Object.fromEntries(
    ['height', 'origin', 'radius', 'east', 'north', 'center', 'regionalLoaded', 'terrainEnabled', 'regionalBounds', 'detailZoom', 'haloWidth', 'centerU', 'eraTint']
      .map(name => [name, gl.getUniformLocation(program, name)]),
  );
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const earth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, earth);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.uniform1i(gl.getUniformLocation(program, 'earth'), 0);

  const regionalEarth = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, regionalEarth);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.uniform1i(gl.getUniformLocation(program, 'regionalEarth'), 1);
  gl.uniform4fv(uniforms.regionalBounds, REGIONAL_BOUNDS);
  gl.activeTexture(gl.TEXTURE0);
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  let clip;

  return {
    setImage(image) {
      if (gl.isContextLost()) return;
      const source = fitImage(image, maxTextureSize);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    },
    setRegionalImage(image) {
      if (gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fitImage(image, maxTextureSize));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(uniforms.regionalLoaded, 1);
    },
    draw(camera) {
      if (gl.isContextLost()) return false;
      const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
      resize(canvas, Math.max(1, Math.round(camera.width * scale)), Math.max(1, Math.round(camera.height * scale)));
      const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
      if (!width || !height) return false;

      const xScale = width / camera.width;
      const yScale = height / camera.height;
      const x = camera.x * xScale;
      const y = camera.y * yScale;
      const radiusX = camera.radius * xScale;
      const radiusY = camera.radius * yScale;
      const haloWidth = haloFraction(camera);
      const nextClip = globeClip(camera, Math.min(xScale, yScale));
      if (nextClip !== clip) {
        clip = nextClip;
        canvas.style.clipPath = clip;
      }
      const { east, north, center } = basis(camera);
      const { color: [red, green, blue], amount } = eraGrade(camera.era);
      gl.uniform4f(uniforms.eraTint, red / 255, green / 255, blue / 255, amount);
      gl.viewport(0, 0, width, height);
      gl.uniform1f(uniforms.height, height);
      gl.uniform2f(uniforms.origin, x, y);
      gl.uniform2f(uniforms.radius, radiusX, radiusY);
      gl.uniform3fv(uniforms.east, east);
      gl.uniform3fv(uniforms.north, north);
      gl.uniform3fv(uniforms.center, center);
      gl.uniform1f(uniforms.centerU, .5 + camera.lon / 360);
      gl.uniform1f(uniforms.detailZoom, needsRegionalTexture(camera) ? detailAmount(camera) : 0);
      gl.uniform1f(uniforms.haloWidth, haloWidth);
      gl.uniform1i(uniforms.terrainEnabled, camera.terrain !== false ? 1 : 0);
      drawGlobePixels(gl, width, height, x, y, radiusX, radiusY, haloWidth);
      return true;
    },
  };
}

function resize(canvas, width, height) {
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
}

function fitImage(image, maxDimension) {
  // WebGL 1 can mipmap only power-of-two textures. Resample each axis in
  // place so the same normalized texture coordinates still describe the crop.
  const cap = 2 ** Math.floor(Math.log2(maxDimension));
  const preferredWidth = 2 ** Math.round(Math.log2(image.width));
  const preferredHeight = 2 ** Math.round(Math.log2(image.height));
  const scale = Math.min(1, cap / Math.max(preferredWidth, preferredHeight));
  const width = Math.max(1, preferredWidth * scale);
  const height = Math.max(1, preferredHeight * scale);
  if (width === image.width && height === image.height) return image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

function imagePixels(image) {
  const source = document.createElement('canvas');
  source.width = image.width;
  source.height = image.height;
  const context = source.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, source.width, source.height);
  // Mirror GL's premultiplication so filtering a coastline doesn't darken it.
  // Pack the two required channels into one word for the inner pixel loop.
  const samples = new Uint16Array(width * height);
  for (let pixel = 0, texel = 0; pixel < data.length; pixel += 4, texel++) {
    const alpha = data[pixel + 3];
    samples[texel] = (Math.round(data[pixel] * alpha / 255) << 8) | alpha;
  }
  return { samples, width, height };
}

function imagePyramid(image) {
  const levels = [imagePixels(image)];
  let previous = levels[0];
  while (previous.width > 1 || previous.height > 1) {
    const width = Math.max(1, Math.floor(previous.width / 2));
    const height = Math.max(1, Math.floor(previous.height / 2));
    const samples = new Uint16Array(width * height);
    for (let row = 0; row < height; row++) {
      const top = row * 2 * previous.width;
      const bottom = top + (previous.height > 1 ? previous.width : 0);
      for (let column = 0; column < width; column++) {
        const left = column * 2;
        const right = left + (previous.width > 1 ? 1 : 0);
        const a = previous.samples[top + left];
        const b = previous.samples[top + right];
        const c = previous.samples[bottom + left];
        const d = previous.samples[bottom + right];
        const gray = ((a >>> 8) + (b >>> 8) + (c >>> 8) + (d >>> 8) + 2) >> 2;
        const alpha = ((a & 255) + (b & 255) + (c & 255) + (d & 255) + 2) >> 2;
        samples[row * width + column] = (gray << 8) | alpha;
      }
    }
    previous = { samples, width, height };
    levels.push(previous);
  }
  return levels;
}

function textureFilter(levels, pixelRadius, longitudeSpan, latitudeSpan, latitude) {
  if (!levels) return null;
  const { width, height } = levels[0];
  const latitudeScale = Math.max(.5, Math.cos(latitude * RADIANS));
  const texelsPerRadian = Math.max(width / (longitudeSpan * latitudeScale), height / latitudeSpan) / RADIANS;
  const level = Math.min(levels.length - 1, Math.max(0, Math.log2(texelsPerRadian / pixelRadius)));
  const index = Math.floor(level);
  return { fine: levels[index], coarse: levels[index + 1], weight: level - index };
}

function blendChannel(a, b, c, d, x, y) {
  const top = a + (b - a) * x;
  const bottom = c + (d - c) * x;
  return Math.round(top + (bottom - top) * y);
}

function sampleTexture({ samples, width, height }, u, v, wrapLongitude) {
  const x = u * width - 0.5;
  const y = v * height - 0.5;
  const column = Math.floor(x);
  const row = Math.floor(y);
  const left = column < 0 ? (wrapLongitude ? width - 1 : 0) : column;
  const right = column + 1 >= width ? (wrapLongitude ? 0 : width - 1) : column + 1;
  const top = Math.max(0, row) * width;
  const bottom = Math.min(height - 1, row + 1) * width;
  const a = samples[top + left];
  const b = samples[top + right];
  const c = samples[bottom + left];
  const d = samples[bottom + right];
  const xMix = x - column;
  const yMix = y - row;
  const gray = blendChannel(a >>> 8, b >>> 8, c >>> 8, d >>> 8, xMix, yMix);
  const alpha = blendChannel(a & 255, b & 255, c & 255, d & 255, xMix, yMix);
  return (gray << 8) | alpha;
}

function sampleFiltered({ fine, coarse, weight }, u, v, wrapLongitude) {
  const sample = sampleTexture(fine, u, v, wrapLongitude);
  if (weight === 0) return sample;
  const lower = sampleTexture(coarse, u, v, wrapLongitude);
  const gray = (sample >>> 8) + weight * ((lower >>> 8) - (sample >>> 8));
  const alpha = (sample & 255) + weight * ((lower & 255) - (sample & 255));
  return (Math.round(gray) << 8) | Math.round(alpha);
}

function smoothstep(progress) {
  const p = Math.min(1, Math.max(0, progress));
  return p * p * (3 - 2 * p);
}

function createSoftwareRenderer(canvas, output) {
  let terrain;
  let regionalTerrain;
  let frame;
  const [skyR, skyG, skyB] = SHADE.air;
  const [litSkyR, litSkyG, litSkyB] = SHADE.airLight;
  const [waterR, waterG, waterB] = SHADE.water;
  const [litWaterR, litWaterG, litWaterB] = SHADE.waterLight;
  const [glintR, glintG, glintB] = SHADE.waterGlint;
  const [rimR, rimG, rimB] = SHADE.waterRim;
  const [landR, landG, landB] = SHADE.stone;
  const [landRangeR, landRangeG, landRangeB] = SHADE.stoneLight.map((value, index) => value - SHADE.stone[index]);
  const [lightX, lightY, lightZ] = keyLight;
  const [halfX, halfY, halfZ] = waterHalfVector;

  return {
    setImage(image) {
      terrain = imagePyramid(image);
    },
    setRegionalImage(image) {
      regionalTerrain = imagePyramid(image);
    },
    draw(camera) {
      const { color, amount } = eraGrade(camera.era);
      const keep = 1 - amount;
      const [tintR, tintG, tintB] = color.map(channel => channel * amount);
      const scale = Math.min(1, 800 / Math.max(camera.width, camera.height));
      const width = Math.max(1, Math.round(camera.width * scale));
      const height = Math.max(1, Math.round(camera.height * scale));
      resize(canvas, width, height);
      if (!frame || frame.width !== width || frame.height !== height) frame = output.createImageData(width, height);

      const { east, north, center } = basis(camera);
      const xScale = width / camera.width;
      const yScale = height / camera.height;
      const centerX = camera.x * xScale - .5;
      const centerY = camera.y * yScale - .5;
      const xStep = 1 / (camera.radius * xScale);
      const yStep = 1 / (camera.radius * yScale);
      const pixelRadius = Math.min(xScale, yScale) * camera.radius;
      const haloWidth = haloFraction(camera);
      const haloDistance = (1 + Math.max(haloWidth, .55 / pixelRadius)) ** 2;
      const opaqueDistance = Math.max(0, 1 - .75 / pixelRadius) ** 2;
      const detailZoom = detailAmount(camera);
      const terrainEnabled = camera.terrain !== false;
      const [west, south, eastEdge, northEdge] = REGIONAL_BOUNDS;
      const base = textureFilter(terrain, pixelRadius, 360, 180, camera.lat);
      const regional = detailZoom > 0 && needsRegionalTexture(camera) && textureFilter(regionalTerrain,
        pixelRadius, eastEdge - west, northEdge - south, regionCenter.lat);
      const pixels = frame.data;
      pixels.fill(0);

      for (let row = 0; row < height; row++) {
        const y = (centerY - row) * yStep;
        const ySquared = y * y;
        if (ySquared > haloDistance) continue;
        const span = Math.sqrt(haloDistance - ySquared) * camera.radius;
        const left = Math.max(0, Math.ceil((camera.x - span) * xScale - .5));
        const right = Math.min(width - 1, Math.floor((camera.x + span) * xScale - .5));
        for (let column = left; column <= right; column++) {
          const screenX = (column - centerX) * xStep;
          const distance = screenX * screenX + ySquared;
          const edge = distance <= opaqueDistance ? 0 : Math.sqrt(distance);
          const normalScale = 1 / Math.max(1, edge);
          const x = screenX * normalScale;
          const normalY = y * normalScale;
          const i = (row * width + column) * 4;
          const direction = lightX * x + lightY * normalY;
          const skyLight = Math.max(0, direction);
          const hazeR = (skyR + litSkyR * skyLight) * keep + tintR;
          const hazeG = (skyG + litSkyG * skyLight) * keep + tintG;
          const hazeB = (skyB + litSkyB * skyLight) * keep + tintB;
          const coverage = edge ? 1 - smoothstep(((edge - 1) * pixelRadius + .75) / 1.3) : 1;
          let outerAir = 0;
          if (coverage < 1) {
            const falloff = Math.max(0, 1 - Math.max(0, edge - 1) / haloWidth);
            outerAir = (1 - coverage) * (.15 + .22 * skyLight) * falloff * falloff * falloff;
          }
          if (coverage === 0) {
            pixels[i] = hazeR;
            pixels[i + 1] = hazeG;
            pixels[i + 2] = hazeB;
            pixels[i + 3] = 255 * outerAir;
            continue;
          }

          const z = Math.sqrt(Math.max(0, 1 - distance));
          let gray = 0;
          let land = 0;
          if (base || regional) {
            const wx = east[0] * x + north[0] * normalY + center[0] * z;
            const wy = north[1] * normalY + center[1] * z;
            const wz = east[2] * x + north[2] * normalY + center[2] * z;
            const u = 0.5 + Math.atan2(wz, wx) / (2 * Math.PI);
            const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, wy))) / Math.PI;
            if (base) {
              const sample = sampleFiltered(base, u, v, true);
              gray = sample >>> 8;
              land = sample & 255;
            }
            if (regional) {
              const lon = (u - 0.5) * 360;
              const lat = (0.5 - v) * 180;
              const edge = Math.min(lon - west, eastEdge - lon, lat - south, northEdge - lat);
              const blend = detailZoom * smoothstep(edge / DETAIL_BLEND_DEGREES);
              if (blend > 0) {
                const uLocal = (lon - west) / (eastEdge - west);
                const vLocal = (northEdge - lat) / (northEdge - south);
                const local = sampleFiltered(regional, uLocal, vLocal, false);
                gray += blend * ((local >>> 8) - gray);
                land += blend * ((local & 255) - land);
              }
            }
          }

          const illumination = Math.max(0, direction + lightZ * z);
          const light = 0.69 + 0.36 * illumination;
          const shade = terrainEnabled && land > 0 ? gray / land : 206 / 255;
          const tone = Math.min(1, Math.max(0, (shade - RELIEF_DARK) / (RELIEF_LIGHT - RELIEF_DARK)));
          const stone = tone * (.7 + .3 * tone);
          const grazing = 1 - z;
          const fresnel = grazing * grazing;
          let glint = 0;
          if (land < 255) {
            const facing = Math.max(0, halfX * x + halfY * normalY + halfZ * z);
            const facing2 = facing * facing;
            const facing4 = facing2 * facing2;
            const facing8 = facing4 * facing4;
            glint = facing8 * facing8;
          }
          const opacity = coverage + outerAir;
          const atmosphere = fresnel * grazing * (.13 + .21 * skyLight);
          const surface = coverage === 1 ? 1 - atmosphere : coverage * (1 - atmosphere) / opacity;
          const air = 1 - surface;
          const landWeight = land / 255 * surface;
          const shadedLight = light * keep;
          const waterWeight = (1 - land / 255) * surface;
          pixels[i] = waterWeight * (waterR + litWaterR * illumination + glintR * glint + rimR * fresnel)
            + landWeight * ((landR + landRangeR * stone) * shadedLight + tintR) + air * hazeR;
          pixels[i + 1] = waterWeight * (waterG + litWaterG * illumination + glintG * glint + rimG * fresnel)
            + landWeight * ((landG + landRangeG * stone) * shadedLight + tintG) + air * hazeG;
          pixels[i + 2] = waterWeight * (waterB + litWaterB * illumination + glintB * glint + rimB * fresnel)
            + landWeight * ((landB + landRangeB * stone) * shadedLight + tintB) + air * hazeB;
          pixels[i + 3] = 255 * opacity;
        }
      }

      output.putImageData(frame, 0, 0);
    },
  };
}

export function createGlobe(canvas) {
  let latest;
  let terrain;
  let regionalTerrain;
  let regionalRequested = false;
  let hardware = createWebGLRenderer(canvas);
  let software;
  let fallback;
  const originalVisibility = canvas.style.visibility;

  function softwareRenderer() {
    if (software) return software;
    // A canvas that was bound to WebGL cannot be reused for Canvas 2D.
    // If WebGL was unavailable from the start, reuse the original element.
    let target = canvas;
    let output = canvas.getContext('2d');
    if (!output) {
      fallback = document.createElement('canvas');
      fallback.className = 'globe-fallback';
      fallback.setAttribute('aria-hidden', 'true');
      Object.assign(fallback.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none',
      });
      target = fallback;
      output = fallback.getContext('2d');
      if (!output) return null;
      canvas.after(fallback);
      canvas.style.visibility = 'hidden';
    }
    software = createSoftwareRenderer(target, output);
    if (terrain) software.setImage(terrain);
    if (regionalTerrain) software.setRegionalImage(regionalTerrain);
    return software;
  }

  function requestRegionalTexture() {
    regionalRequested = true;
    const image = new Image();
    image.fetchPriority = 'low';
    image.decoding = 'async';
    image.onload = () => {
      regionalTerrain = image;
      hardware?.setRegionalImage(image);
      software?.setRegionalImage(image);
      if (latest) draw(latest);
    };
    image.src = REGIONAL_TEXTURE_URL;
  }

  function draw(camera) {
    if (!(camera.radius > 0 && camera.width > 0 && camera.height > 0)) return;
    latest = { ...camera };
    if (!regionalRequested && needsRegionalTexture(camera)) requestRegionalTexture();
    if (!hardware?.draw(camera)) {
      canvas.dataset.renderer = 'canvas';
      softwareRenderer()?.draw(camera);
      return;
    }
    canvas.dataset.renderer = 'webgl';
    if (fallback) {
      fallback.remove();
      fallback = undefined;
      software = undefined;
      canvas.style.visibility = originalVisibility;
    }
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    hardware = null;
    if (latest) draw(latest);
  });

  canvas.addEventListener('webglcontextrestored', () => {
    hardware = createWebGLRenderer(canvas);
    if (!hardware) return;
    if (terrain) hardware.setImage(terrain);
    if (regionalTerrain) hardware.setRegionalImage(regionalTerrain);
    if (latest) draw(latest);
  });

  const ready = new Promise(resolve => {
    const image = new Image();
    image.fetchPriority = 'high';
    image.onload = () => {
      terrain = image;
      hardware?.setImage(image);
      software?.setImage(image);
      if (latest) draw(latest);
      resolve(true);
    };
    image.onerror = () => resolve(false);
    image.src = TEXTURE_URL;
  });

  return { draw, project, ready };
}
