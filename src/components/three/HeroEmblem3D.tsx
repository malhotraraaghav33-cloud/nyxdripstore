import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

interface HeroEmblem3DProps {
  /** Triggers the rapid cinematic zoom-in right through the eye emblem */
  zooming: boolean;
  /** Optional normalized scroll progress [0..1] for gentle parallax */
  scrollProgressRef?: React.MutableRefObject<number>;
}

const EMBLEM_URL = '/assets/aistudio/WhatsApp_Image_2026-12-28_at_5.14.50_PM_997ba2e5.jpeg';

const _targetPointer = new THREE.Vector2(0, 0);
const _currentPointer = new THREE.Vector2(0, 0);

function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(245, 245, 248, 0.95)');
    g.addColorStop(0.28, 'rgba(220, 224, 230, 0.5)');
    g.addColorStop(0.66, 'rgba(175, 180, 188, 0.12)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContrastHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep charcoal pocket immediately behind the emblem so intricate chrome iris stays crisp
    const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 252);
    g.addColorStop(0, 'rgba(10, 11, 13, 0.72)');
    g.addColorStop(0.38, 'rgba(14, 15, 18, 0.44)');
    g.addColorStop(0.72, 'rgba(18, 19, 22, 0.14)');
    g.addColorStop(1, 'rgba(18, 19, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    const blobs = [
      { x: 165, y: 132, rx: 145, ry: 88, a: 0.24 },
      { x: 315, y: 118, rx: 160, ry: 95, a: 0.2 },
      { x: 245, y: 142, rx: 190, ry: 82, a: 0.26 },
      { x: 115, y: 118, rx: 95, ry: 68, a: 0.14 },
      { x: 392, y: 138, rx: 105, ry: 72, a: 0.14 },
    ];
    for (const b of blobs) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(1, b.ry / b.rx);
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, b.rx);
      grad.addColorStop(0, `rgba(222, 225, 232, ${b.a})`);
      grad.addColorStop(0.5, `rgba(168, 173, 182, ${b.a * 0.42})`);
      grad.addColorStop(1, 'rgba(130, 134, 142, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, b.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Injects smooth analytical liquid-chrome wave displacement & recalculated normals
 * onto a MeshPhysicalMaterial so real RoomEnvironment reflections ripple organically.
 */
function applyLiquidWaveShader(
  material: THREE.MeshPhysicalMaterial,
  opts: { amp: number; freq: number; speed: number; verticalCurve?: number },
): { uTime: { value: number } } {
  const uniforms = { uTime: { value: 0 } };
  // Shared cache key so floor & wall reuse a single compiled GLSL program
  material.customProgramCacheKey = () => 'nyx-liquid-wave-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uAmp = { value: opts.amp };
    shader.uniforms.uFreq = { value: opts.freq };
    shader.uniforms.uSpeed = { value: opts.speed };
    shader.uniforms.uCurve = { value: opts.verticalCurve ?? 0.0 };

    const waveFunc = `
      uniform float uTime;
      uniform float uAmp;
      uniform float uFreq;
      uniform float uSpeed;
      uniform float uCurve;

      float nyxWaveH(vec2 p) {
        float t = uTime * uSpeed;
        float w1 = sin(p.x * (0.28 * uFreq) + t * 0.85) * cos(p.y * (0.22 * uFreq) - t * 0.55);
        float w2 = sin((p.x * 0.18 + p.y * 0.34) * uFreq + t * 0.62) * 0.68;
        float w3 = cos((p.x * 0.48 - p.y * 0.26) * uFreq - t * 0.48) * 0.38;
        float w4 = sin((p.x * 0.11 - p.y * 0.15) * uFreq + t * 0.28) * 0.9;
        // Seamless studio infinity-cyc lift in the rear
        float cyc = smoothstep(4.0, 18.0, p.y) * pow(max(0.0, p.y - 4.0) * 0.065, 2.0) * uCurve;
        return (w1 + w2 + w3 + w4) * uAmp + cyc;
      }
    `;

    shader.vertexShader = waveFunc + '\n' + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      #include <beginnormal_vertex>
      float _eps = 0.22;
      float _hC = nyxWaveH(position.xy);
      float _hX = nyxWaveH(position.xy + vec2(_eps, 0.0));
      float _hY = nyxWaveH(position.xy + vec2(0.0, _eps));
      float _dhdx = (_hX - _hC) / _eps;
      float _dhdy = (_hY - _hC) / _eps;
      objectNormal = normalize(vec3(-_dhdx, -_dhdy, 1.0));
      `,
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      transformed.z += nyxWaveH(position.xy);
      `,
    );
  };
  return uniforms;
}

/**
 * Injects slow organic molten-mercury breathing displacement on background sculptural forms.
 */
function applyMoltenFormShader(
  material: THREE.MeshPhysicalMaterial,
  phaseOffset: number,
  amp: number,
): { uTime: { value: number } } {
  const uniforms = { uTime: { value: 0 } };
  // Shared cache key so all 5 background forms reuse a single compiled GLSL program
  material.customProgramCacheKey = () => 'nyx-molten-form-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPhase = { value: phaseOffset };
    shader.uniforms.uAmp = { value: amp };

    const moltenFn = `
      uniform float uTime;
      uniform float uPhase;
      uniform float uAmp;

      float nyxMolten(vec3 p) {
        float t = uTime * 0.28 + uPhase;
        float a = sin(p.x * 2.1 + t) * cos(p.y * 1.9 - t * 0.72) * sin(p.z * 1.8 + t * 0.58);
        float b = cos(p.x * 1.4 - p.z * 2.3 + t * 0.45) * 0.65;
        return (a + b) * uAmp;
      }
    `;

    shader.vertexShader = moltenFn + '\n' + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      #include <beginnormal_vertex>
      vec3 _nDir = normalize(position);
      vec3 _upRef = abs(_nDir.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      vec3 _tan1 = normalize(cross(_upRef, _nDir));
      vec3 _tan2 = normalize(cross(_nDir, _tan1));
      float _de = 0.06;
      vec3 _p0 = _nDir * (length(position) + nyxMolten(position));
      vec3 _p1 = normalize(position + _tan1 * _de) * (length(position) + nyxMolten(position + _tan1 * _de));
      vec3 _p2 = normalize(position + _tan2 * _de) * (length(position) + nyxMolten(position + _tan2 * _de));
      objectNormal = normalize(cross(_p1 - _p0, _p2 - _p0));
      `,
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      transformed += normalize(position) * nyxMolten(position);
      `,
    );
  };
  return uniforms;
}

/**
 * Generates an exact pixel-preserving luminance alpha map and smooth bump map
 * from the uploaded silver eye emblem so pure black melts away with zero edge box.
 */
function buildEmblemMaps(img: HTMLImageElement): {
  colorTex: THREE.CanvasTexture;
  alphaTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  aspect: number;
} {
  const size = Math.min(1024, Math.max(img.naturalWidth || 1024, img.naturalHeight || 1024));
  const w = size;
  const h = Math.round(size * ((img.naturalHeight || 1) / (img.naturalWidth || 1)));

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');
  cCtx?.drawImage(img, 0, 0, w, h);

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = w;
  alphaCanvas.height = h;
  const aCtx = alphaCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && aCtx && bCtx) {
    const src = cCtx.getImageData(0, 0, w, h);
    const alphaData = aCtx.createImageData(w, h);
    const bumpData = bCtx.createImageData(w, h);
    const d = src.data;
    const ad = alphaData.data;
    const bd = bumpData.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = Math.max(r, g, b);

      const norm = lum <= 11 ? 0 : lum >= 42 ? 1 : (lum - 11) / (42 - 11);
      const shapedAlpha = Math.pow(norm, 0.72);
      const aByte = Math.round(shapedAlpha * 255);

      ad[i] = aByte;
      ad[i + 1] = aByte;
      ad[i + 2] = aByte;
      ad[i + 3] = 255;

      const hByte = Math.round(Math.pow(lum / 255, 0.85) * 255);
      bd[i] = hByte;
      bd[i + 1] = hByte;
      bd[i + 2] = hByte;
      bd[i + 3] = 255;
    }

    aCtx.putImageData(alphaData, 0, 0);
    bCtx.putImageData(bumpData, 0, 0);
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.minFilter = THREE.LinearMipmapLinearFilter;
  colorTex.magFilter = THREE.LinearFilter;

  const alphaTex = new THREE.CanvasTexture(alphaCanvas);
  alphaTex.colorSpace = THREE.NoColorSpace;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.colorSpace = THREE.NoColorSpace;

  return { colorTex, alphaTex, bumpTex, aspect: w / h };
}

export function HeroEmblem3D({ zooming, scrollProgressRef }: HeroEmblem3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const zoomingRef = useRef(zooming);
  const zoomStartTimeRef = useRef<number | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    zoomingRef.current = zooming;
    if (zooming) {
      zoomStartTimeRef.current = performance.now();
    } else {
      zoomStartTimeRef.current = null;
    }
  }, [zooming]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Acquire a SINGLE WebGL context directly (no throwaway probe, no loseContext() calls)
    const canvas = document.createElement('canvas');
    const contextAttrs: WebGLContextAttributes = {
      antialias: true,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'default',
    };
    const gl = (canvas.getContext('webgl2', contextAttrs) ||
      canvas.getContext('webgl', contextAttrs)) as
      | WebGL2RenderingContext
      | WebGLRenderingContext
      | null;

    if (!gl || gl.isContextLost()) {
      setFallbackActive(true);
      return;
    }

    const activeGl: WebGL2RenderingContext | WebGLRenderingContext = gl;
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && activeGl instanceof WebGL2RenderingContext;
    const isSoftwareGl = isSoftwareRenderer(activeGl);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'default',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    setFallbackActive(false);

    const initW = Math.max(mount.clientWidth, 1);
    const initH = Math.max(mount.clientHeight, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    const dprCap = initW < 768 ? 1.15 : 1.4;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(initW, initH);
    renderer.setClearColor(0x16171a, 1);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x16171a);
    scene.fog = new THREE.FogExp2(0x1b1d21, 0.044);

    // Zero-dependency procedural studio environment reflections for authentic liquid chrome
    let envTarget: THREE.WebGLRenderTarget | null = null;
    const buildEnvironment = () => {
      if (gl.isContextLost()) return;
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        envTarget?.dispose();
        envTarget = pmrem.fromScene(new RoomEnvironment(), 0.035);
        scene.environment = envTarget.texture;
        pmrem.dispose();
      } catch {
        // Non-fatal; lights continue illuminating the scene
      }
    };
    buildEnvironment();

    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.08, 70);
    const getBaseCamZ = () => {
      const w = mount.clientWidth;
      const h = Math.max(mount.clientHeight, 1);
      const aspect = w / h;
      if (aspect < 0.62) return 11.5;
      if (aspect < 0.85) return 9.35;
      if (w < 1100) return 8.3;
      return 7.8;
    };
    const EMBLEM_BASE_Y = 0.42;
    const CAM_LOOK_Y = -0.1;
    camera.position.set(0, 0.14, getBaseCamZ());

    // =========================================================================
    // 1. MONOCHROME LUXURY STUDIO LIGHTING RIG (Charcoal + Cool Silver + Soft White)
    // =========================================================================
    const hemi = new THREE.HemisphereLight(0xe4e7ec, 0x26282e, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf6f7f9, 3.0);
    keyLight.position.set(4.2, 5.8, 6.2);
    scene.add(keyLight);

    const rimLeft = new THREE.DirectionalLight(0xd8dce4, 2.6);
    rimLeft.position.set(-5.8, 2.4, -3.2);
    scene.add(rimLeft);

    const rimRight = new THREE.DirectionalLight(0xbcc1cb, 2.1);
    rimRight.position.set(5.4, -1.2, -3.8);
    scene.add(rimRight);

    // Sweeping specular gleam light gliding smoothly across emblem & liquid chrome sea
    const sweepLight = new THREE.PointLight(0xf4f6f9, 7.2, 18, 1.35);
    sweepLight.position.set(2.4, 1.4, 3.6);
    scene.add(sweepLight);

    const rearSilverLight = new THREE.PointLight(0xcfd4de, 10.5, 22, 1.5);
    rearSilverLight.position.set(0, 2.4, -6.2);
    scene.add(rearSilverLight);

    const sideFillLeft = new THREE.PointLight(0x9ca2ad, 6.5, 16, 1.6);
    sideFillLeft.position.set(-6.5, -0.5, -4.5);
    scene.add(sideFillLeft);

    const sideFillRight = new THREE.PointLight(0xa8aeb8, 6.0, 16, 1.6);
    sideFillRight.position.set(6.5, 1.2, -5.0);
    scene.add(sideFillRight);

    // Studio softbox RectAreaLights for elongated luxury chrome reflections (GPU only)
    const rectLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl && isWebGL2) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xf0f2f5, 3.8, 14, 3.2);
      topSoftbox.position.set(0, 6.2, -2.2);
      topSoftbox.lookAt(0, -1.8, -3.5);
      scene.add(topSoftbox);
      rectLights.push(topSoftbox);

      const leftStrip = new THREE.RectAreaLight(0xdce0e8, 2.8, 2.2, 10);
      leftStrip.position.set(-7.5, 1.8, -1.5);
      leftStrip.lookAt(0, 0.2, -3.5);
      scene.add(leftStrip);
      rectLights.push(leftStrip);
    }

    // =========================================================================
    // 2. ATMOSPHERIC CHARCOAL-TO-SILVER MIST DOME (Zero Flat Black)
    // =========================================================================
    const skyGeo = new THREE.SphereGeometry(32, 48, 32);
    const skyUniforms = {
      uTime: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * vnoise(p);
            p = p * 2.02 + vec2(17.1, 9.4);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float y = vDir.y * 0.5 + 0.5;
          vec3 deepCharcoal = vec3(0.078, 0.082, 0.092);   // #141517
          vec3 midSlate     = vec3(0.145, 0.150, 0.162);   // #252629
          vec3 silverMist   = vec3(0.320, 0.330, 0.352);   // soft studio silver haze

          // Horizon band mist lift so scene has photographic depth
          float horizonBand = exp(-pow((vDir.y + 0.02) * 3.1, 2.0));
          vec3 col = mix(deepCharcoal, midSlate, smoothstep(0.12, 0.72, y) * 0.65);
          col = mix(col, silverMist, horizonBand * 0.42);

          // Soft drifting silver-white mist clouds in the studio air
          vec2 uv1 = vec2(vDir.x * 2.4 + uTime * 0.018, vDir.y * 2.8 - uTime * 0.008);
          vec2 uv2 = vec2(vDir.x * 3.6 - uTime * 0.014, vDir.y * 1.9 + uTime * 0.006);
          float cloud = fbm(uv1) * 0.62 + fbm(uv2) * 0.38;
          float cloudMask = smoothstep(0.36, 0.82, cloud) * (0.28 + 0.72 * horizonBand);
          col += vec3(0.24, 0.25, 0.27) * cloudMask * 0.52;

          // Subtle overhead volumetric studio glow off-center left & right
          float spotL = exp(-pow((vDir.x + 0.42) * 2.9, 2.0) - pow((vDir.y - 0.36) * 2.4, 2.0));
          float spotR = exp(-pow((vDir.x - 0.46) * 3.1, 2.0) - pow((vDir.y - 0.28) * 2.6, 2.0));
          col += vec3(0.22, 0.228, 0.242) * (spotL * 0.65 + spotR * 0.48);

          // Slight calm darkening directly behind emblem center for razor contrast
          float centerPocket = exp(-pow(vDir.x * 3.6, 2.0) - pow((vDir.y - 0.04) * 3.6, 2.0));
          col *= mix(1.0, 0.72, centerPocket * smoothstep(-0.2, -0.9, vDir.z));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // =========================================================================
    // 3. FLOWING LIQUID CHROME FLOOR (Poured Mercury Studio Infinity Sea)
    // =========================================================================
    const floorGeo = new THREE.PlaneGeometry(46, 36, 72, 54);
    const liquidFloorMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b3d43,
      metalness: 0.98,
      roughness: 0.12,
      clearcoat: isSoftwareGl ? 0 : 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.72,
    });
    const floorUniforms = applyLiquidWaveShader(liquidFloorMat, {
      amp: 0.165,
      freq: 0.92,
      speed: 0.56,
      verticalCurve: 1.9,
    });
    const liquidFloor = new THREE.Mesh(floorGeo, liquidFloorMat);
    liquidFloor.rotation.x = -Math.PI / 2;
    liquidFloor.position.set(0, -2.18, -5.2);
    scene.add(liquidFloor);

    // =========================================================================
    // 4. PANORAMIC LIQUID CHROME DRAPERY WALL (Subtle Undulating Rear Reflections)
    // =========================================================================
    const wallGeo = new THREE.PlaneGeometry(34, 15, 56, 28);
    const liquidWallMat = new THREE.MeshPhysicalMaterial({
      color: 0x26282d,
      metalness: 0.96,
      roughness: 0.22,
      clearcoat: isSoftwareGl ? 0 : 0.9,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.25,
    });
    const wallUniforms = applyLiquidWaveShader(liquidWallMat, {
      amp: 0.34,
      freq: 0.65,
      speed: 0.32,
      verticalCurve: 0.0,
    });
    const liquidWall = new THREE.Mesh(wallGeo, liquidWallMat);
    liquidWall.position.set(0, 1.4, -12.6);
    scene.add(liquidWall);

    // =========================================================================
    // 5. SLOWLY MOVING ABSTRACT METALLIC FORMS (Flanking Deep Background Only)
    // =========================================================================
    const formDisposables: { dispose: () => void }[] = [];
    const abstractForms: {
      mesh: THREE.Mesh;
      uniforms: { uTime: { value: number } };
      basePos: THREE.Vector3;
      rotSpeed: THREE.Vector3;
      floatPhase: number;
      floatAmp: number;
    }[] = [];

    const formSpecs = [
      // Left upper molten droplet sculpture
      {
        pos: new THREE.Vector3(-4.8, 1.95, -5.8),
        geo: new THREE.IcosahedronGeometry(1.18, 3),
        scale: new THREE.Vector3(1.22, 0.88, 0.96),
        color: 0x62666e,
        roughness: 0.14,
        phase: 0.0,
        amp: 0.22,
        rotSpeed: new THREE.Vector3(0.06, 0.09, 0.03),
        floatPhase: 0.2,
        floatAmp: 0.16,
      },
      // Right upper dark gunmetal flowing ribbon sculpture
      {
        pos: new THREE.Vector3(4.95, 1.45, -6.2),
        geo: new THREE.TorusKnotGeometry(0.92, 0.28, 72, 18, 2, 3),
        scale: new THREE.Vector3(1.0, 1.0, 0.85),
        color: 0x4c4f56,
        roughness: 0.18,
        phase: 1.7,
        amp: 0.075,
        rotSpeed: new THREE.Vector3(0.04, -0.075, 0.05),
        floatPhase: 1.6,
        floatAmp: 0.14,
      },
      // Far left lower chrome pool sculpture
      {
        pos: new THREE.Vector3(-5.8, -1.15, -4.6),
        geo: new THREE.IcosahedronGeometry(0.95, 3),
        scale: new THREE.Vector3(1.45, 0.72, 1.0),
        color: 0x7c818a,
        roughness: 0.11,
        phase: 3.1,
        amp: 0.19,
        rotSpeed: new THREE.Vector3(-0.04, 0.06, 0.04),
        floatPhase: 2.8,
        floatAmp: 0.12,
      },
      // Far right lower dark chrome form
      {
        pos: new THREE.Vector3(5.6, -1.05, -5.4),
        geo: new THREE.IcosahedronGeometry(1.12, 3),
        scale: new THREE.Vector3(1.15, 0.82, 1.08),
        color: 0x565961,
        roughness: 0.15,
        phase: 4.5,
        amp: 0.24,
        rotSpeed: new THREE.Vector3(0.05, -0.05, -0.03),
        floatPhase: 4.1,
        floatAmp: 0.15,
      },
      // Deep horizon sweeping liquid-chrome arch ring framing the distant mist
      {
        pos: new THREE.Vector3(0, 0.55, -8.8),
        geo: new THREE.TorusGeometry(4.5, 0.12, 16, 84),
        scale: new THREE.Vector3(1.22, 0.94, 0.9),
        color: 0x43464d,
        roughness: 0.17,
        phase: 2.4,
        amp: 0.04,
        rotSpeed: new THREE.Vector3(0.015, 0.028, 0.012),
        floatPhase: 0.9,
        floatAmp: 0.08,
      },
    ];

    formSpecs.forEach((spec) => {
      formDisposables.push(spec.geo);
      const mat = new THREE.MeshPhysicalMaterial({
        color: spec.color,
        metalness: 0.97,
        roughness: spec.roughness,
        clearcoat: isSoftwareGl ? 0 : 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.6,
      });
      const uniforms = applyMoltenFormShader(mat, spec.phase, spec.amp);
      formDisposables.push(mat);

      const mesh = new THREE.Mesh(spec.geo, mat);
      mesh.position.copy(spec.pos);
      mesh.scale.copy(spec.scale);
      scene.add(mesh);

      abstractForms.push({
        mesh,
        uniforms,
        basePos: spec.pos.clone(),
        rotSpeed: spec.rotSpeed,
        floatPhase: spec.floatPhase,
        floatAmp: spec.floatAmp,
      });
    });

    // =========================================================================
    // 6. VOLUMETRIC SILVER LIGHT SHAFTS (GLSL Soft Edge & Height Fade)
    // =========================================================================
    const beamUniforms = { uTime: { value: 0 } };
    const beamGeo = new THREE.PlaneGeometry(5.6, 15.5, 1, 1);
    const makeBeamMat = (opacity: number, seed: number) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: beamUniforms.uTime,
          uOpacity: { value: opacity },
          uSeed: { value: seed },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacity;
          uniform float uSeed;
          varying vec2 vUv;
          void main() {
            float horiz = sin(vUv.x * 3.14159265);
            horiz = pow(max(0.0, horiz), 2.35);
            float vert = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
            float shimmer = 0.78 + 0.22 * sin(vUv.x * 5.0 + uTime * 0.22 + uSeed) * cos(vUv.y * 3.2 - uTime * 0.16);
            float a = horiz * vert * shimmer * uOpacity;
            gl_FragColor = vec4(vec3(0.86, 0.88, 0.91), a);
          }
        `,
      });

    const beam1Mat = makeBeamMat(0.095, 0.0);
    const beam1 = new THREE.Mesh(beamGeo, beam1Mat);
    beam1.position.set(-3.2, 1.8, -4.1);
    beam1.rotation.z = -0.34;
    scene.add(beam1);

    const beam2Mat = makeBeamMat(0.075, 2.4);
    const beam2 = new THREE.Mesh(beamGeo, beam2Mat);
    beam2.position.set(3.4, 2.1, -5.0);
    beam2.rotation.z = 0.3;
    scene.add(beam2);

    const beam3Mat = makeBeamMat(0.058, 4.6);
    const beam3 = new THREE.Mesh(beamGeo, beam3Mat);
    beam3.position.set(0.0, 2.6, -6.4);
    beam3.rotation.z = 0.04;
    beam3.scale.set(1.35, 1.0, 1.0);
    scene.add(beam3);

    // =========================================================================
    // 7. SOFT SILVER-WHITE ATMOSPHERIC MIST LAYERS
    // =========================================================================
    const mistTex = createMistTexture();
    const mistGeo = new THREE.PlaneGeometry(14, 5.8);
    const mistLayers: {
      mesh: THREE.Mesh;
      baseX: number;
      driftSpeed: number;
      phase: number;
    }[] = [];
    const mistConfigs = [
      { x: -3.4, y: -1.1, z: -4.2, sx: 1.25, sy: 0.92, op: 0.28, speed: 0.18, phase: 0.0 },
      { x: 3.6, y: -0.75, z: -5.4, sx: 1.38, sy: 1.0, op: 0.24, speed: -0.14, phase: 1.8 },
      { x: 0.2, y: -1.45, z: -2.9, sx: 1.48, sy: 0.85, op: 0.22, speed: 0.12, phase: 3.2 },
      { x: -1.2, y: 0.85, z: -7.2, sx: 1.65, sy: 1.15, op: 0.2, speed: -0.1, phase: 4.5 },
    ];
    for (const mc of mistConfigs) {
      const mMat = new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xd9dde5,
        transparent: true,
        opacity: mc.op,
        depthWrite: false,
      });
      formDisposables.push(mMat);
      const m = new THREE.Mesh(mistGeo, mMat);
      m.position.set(mc.x, mc.y, mc.z);
      m.scale.set(mc.sx, mc.sy, 1);
      scene.add(m);
      mistLayers.push({ mesh: m, baseX: mc.x, driftSpeed: mc.speed, phase: mc.phase });
    }

    // Subtle charcoal separation halo directly behind the emblem so the silver eye ALWAYS commands focus
    const contrastTex = createContrastHaloTexture();
    const contrastGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const contrastMat = new THREE.MeshBasicMaterial({
      map: contrastTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const contrastPlane = new THREE.Mesh(contrastGeo, contrastMat);
    contrastPlane.position.set(0, EMBLEM_BASE_Y, -0.78);
    scene.add(contrastPlane);

    // =========================================================================
    // 8. CENTRAL ROTATING NYXDRIP SILVER EYE EMBLEM (Exact Uploaded Asset)
    // =========================================================================
    const emblemGroup = new THREE.Group();
    emblemGroup.position.set(0, EMBLEM_BASE_Y, 0);
    scene.add(emblemGroup);

    const haloRingGeo = new THREE.TorusGeometry(1.94, 0.0075, 12, 128);
    const haloRingMat = new THREE.MeshStandardMaterial({
      color: 0xd5d8de,
      metalness: 0.96,
      roughness: 0.14,
      transparent: true,
      opacity: 0.42,
      envMapIntensity: 1.65,
    });
    const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
    haloRing.rotation.x = Math.PI * 0.43;
    emblemGroup.add(haloRing);

    const outerHaloGeo = new THREE.TorusGeometry(2.16, 0.0045, 8, 128);
    const outerHaloMat = new THREE.MeshBasicMaterial({
      color: 0xe8eaef,
      transparent: true,
      opacity: 0.16,
    });
    const outerHalo = new THREE.Mesh(outerHaloGeo, outerHaloMat);
    outerHalo.rotation.set(Math.PI * 0.56, 0.28, 0);
    emblemGroup.add(outerHalo);

    // Restrained drifting silver atmospheric motes
    const particleCount = isSoftwareGl ? 60 : 120;
    const particlePos = new Float32Array(particleCount * 3);
    const particleSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 14.0;
      particlePos[i * 3 + 1] = (Math.random() - 0.5) * 8.0;
      particlePos[i * 3 + 2] = -6.5 + Math.random() * 8.2;
      particleSpeeds[i] = 0.06 + Math.random() * 0.14;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleTex = createSoftParticleTexture();
    const particleMat = new THREE.PointsMaterial({
      map: particleTex,
      color: 0xe6e9ee,
      size: 0.062,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const asyncDisposables: { dispose: () => void }[] = [];
    const emblemSlabGroup = new THREE.Group();
    emblemGroup.add(emblemSlabGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let disposed = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;
      const { colorTex, alphaTex, bumpTex, aspect } = buildEmblemMaps(img);
      colorTex.anisotropy = maxAniso;
      bumpTex.anisotropy = maxAniso;
      asyncDisposables.push(colorTex, alphaTex, bumpTex);

      const heightUnits = 3.0;
      const widthUnits = heightUnits * aspect;
      const planeGeo = new THREE.PlaneGeometry(widthUnits, heightUnits, 1, 1);
      asyncDisposables.push(planeGeo);

      const layerCount = 14;
      const totalDepth = 0.175;

      // Reuse a single front/back face material and 3 bevel slice materials (cut from 19 -> 5)
      const faceMat = new THREE.MeshPhysicalMaterial({
        color: 0xf6f7f9,
        map: colorTex,
        alphaMap: alphaTex,
        bumpMap: bumpTex,
        bumpScale: 0.048,
        transparent: true,
        alphaTest: 0.06,
        metalness: 0.92,
        roughness: 0.13,
        clearcoat: isSoftwareGl ? 0 : 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.82,
        side: THREE.FrontSide,
        emissive: new THREE.Color(0x2a2c30),
        emissiveMap: colorTex,
        emissiveIntensity: 0.34,
      });
      asyncDisposables.push(faceMat);

      const sliceMats = [0x4a4c52, 0x8a8f99, 0xc4c9d3].map((hex) => {
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          alphaMap: alphaTex,
          transparent: true,
          alphaTest: 0.16,
          metalness: 0.96,
          roughness: 0.2,
          envMapIntensity: 1.35,
          side: THREE.DoubleSide,
        });
        asyncDisposables.push(mat);
        return mat;
      });

      for (let i = 0; i < layerCount; i++) {
        const t = i / (layerCount - 1);
        const z = (t - 0.5) * totalDepth;
        const isFront = i === layerCount - 1;
        const isBack = i === 0;

        if (isFront || isBack) {
          const faceMesh = new THREE.Mesh(planeGeo, faceMat);
          faceMesh.position.z = z;
          if (isBack) {
            faceMesh.rotation.y = Math.PI;
          }
          emblemSlabGroup.add(faceMesh);
        } else {
          const edgeRatio = Math.abs(t - 0.5) * 2;
          const bucket = edgeRatio < 0.38 ? 0 : edgeRatio < 0.72 ? 1 : 2;
          const sliceMesh = new THREE.Mesh(planeGeo, sliceMats[bucket]);
          sliceMesh.position.z = z;
          const bevelScale = 0.992 + (1 - edgeRatio) * 0.014;
          sliceMesh.scale.set(bevelScale, bevelScale, 1);
          emblemSlabGroup.add(sliceMesh);
        }
      }

      // Delicate silver back-rim glow strictly matching the emblem silhouette
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0xe8eaef,
        alphaMap: alphaTex,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      asyncDisposables.push(auraMat);
      const auraMesh = new THREE.Mesh(planeGeo, auraMat);
      auraMesh.position.z = -totalDepth * 0.72;
      auraMesh.scale.set(1.032, 1.032, 1);
      emblemSlabGroup.add(auraMesh);
    };
    img.src = EMBLEM_URL;

    if (!isSoftwareGl && !gl.isContextLost()) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Non-fatal; shaders will compile on first draw
      }
    }

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let scrollSmoothed = 0;
    let lockedStartRotY = 0;
    let rotLocked = false;
    let contextLost = false;

    const stopLoop = () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      frameId = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      _targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      _targetPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onResize = () => {
      if (!mount || contextLost || gl.isContextLost()) return;
      const w = Math.max(mount.clientWidth, 1);
      const h = Math.max(mount.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      setFallbackActive(true);
    };
    const onContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      setFallbackActive(false);
      buildEnvironment();
      lastTime = performance.now();
      tick();
    };

    let inView = true;
    let tabVisible = !document.hidden;

    const resumeIfActive = () => {
      if (disposed || contextLost || activeGl.isContextLost()) return;
      if (inView && tabVisible && frameId === 0) {
        lastTime = performance.now();
        tick();
      }
    };

    const onVisibilityChange = () => {
      tabVisible = !document.hidden;
      if (!tabVisible) {
        stopLoop();
      } else {
        resumeIfActive();
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              inView = visible;
              if (!visible) {
                stopLoop();
              } else {
                resumeIfActive();
              }
            },
            { threshold: 0.01 },
          )
        : null;
    observer?.observe(mount);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    function afterDraw(cb: () => void) {
      if (disposed || contextLost || activeGl.isContextLost()) return;
      if (!isWebGL2) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const gl2 = activeGl as WebGL2RenderingContext;
      const sync = typeof gl2.fenceSync === 'function'
        ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed || contextLost || gl2.isContextLost()) {
          try {
            gl2.deleteSync(sync);
          } catch {
            // ignore if context was lost
          }
          return;
        }
        const state = gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (state === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl2.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed || contextLost || activeGl.isContextLost() || !inView || !tabVisible) {
        frameId = 0;
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!prefersReduced) {
        elapsed += dt;
      }

      // Advance liquid chrome shaders, mist dome, and volumetric shafts
      skyUniforms.uTime.value = elapsed;
      floorUniforms.uTime.value = elapsed;
      wallUniforms.uTime.value = elapsed;
      beamUniforms.uTime.value = elapsed;

      // Slowly drift & gently rotate abstract background molten forms
      for (const f of abstractForms) {
        f.uniforms.uTime.value = elapsed;
        if (!prefersReduced) {
          f.mesh.rotation.x += f.rotSpeed.x * dt;
          f.mesh.rotation.y += f.rotSpeed.y * dt;
          f.mesh.rotation.z += f.rotSpeed.z * dt;
          f.mesh.position.y = f.basePos.y + Math.sin(elapsed * 0.42 + f.floatPhase) * f.floatAmp;
        }
      }

      // Lazy atmospheric mist drift
      if (!prefersReduced) {
        for (const m of mistLayers) {
          m.mesh.position.x = m.baseX + Math.sin(elapsed * m.driftSpeed + m.phase) * 0.95;
        }
      }

      // Gentle silver motes
      if (!prefersReduced) {
        const attr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const yIdx = i * 3 + 1;
          arr[yIdx] += particleSpeeds[i] * dt * (zoomingRef.current ? 4.8 : 1);
          if (arr[yIdx] > 4.2) {
            arr[yIdx] = -4.2;
          }
        }
        attr.needsUpdate = true;
      }

      _currentPointer.x = THREE.MathUtils.damp(_currentPointer.x, _targetPointer.x, 3.2, dt);
      _currentPointer.y = THREE.MathUtils.damp(_currentPointer.y, _targetPointer.y, 3.2, dt);

      const sp = scrollProgressRef ? scrollProgressRef.current : 0;
      scrollSmoothed = THREE.MathUtils.damp(scrollSmoothed, sp, 4.0, dt);

      if (zoomingRef.current && zoomStartTimeRef.current !== null) {
        // Rapid cinematic plunge straight through the central silver eye
        const zElapsed = Math.min(1, (now - zoomStartTimeRef.current) / 760);
        const easeInExpo = Math.pow(zElapsed, 2.75);

        if (!rotLocked) {
          lockedStartRotY = emblemSlabGroup.rotation.y;
          rotLocked = true;
        }
        const nearestTurn = Math.round(lockedStartRotY / (Math.PI * 2)) * (Math.PI * 2);
        emblemSlabGroup.rotation.y = THREE.MathUtils.lerp(
          lockedStartRotY,
          nearestTurn,
          Math.min(1, zElapsed * 2.2),
        );
        emblemSlabGroup.rotation.x = THREE.MathUtils.lerp(
          emblemSlabGroup.rotation.x,
          0,
          Math.min(1, zElapsed * 2.4),
        );

        const baseZ = getBaseCamZ();
        camera.position.z = THREE.MathUtils.lerp(baseZ, 0.18, easeInExpo);
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, Math.min(1, zElapsed * 2.8));
        camera.position.y = THREE.MathUtils.lerp(
          camera.position.y,
          EMBLEM_BASE_Y,
          Math.min(1, zElapsed * 2.8),
        );
        camera.fov = THREE.MathUtils.lerp(36, 78, easeInExpo);
        camera.updateProjectionMatrix();

        haloRing.scale.setScalar(1 + easeInExpo * 2.6);
        haloRingMat.opacity = Math.max(0, 0.42 * (1 - zElapsed * 1.1));
        outerHalo.scale.setScalar(1 + easeInExpo * 3.2);
        outerHaloMat.opacity = Math.max(0, 0.16 * (1 - zElapsed * 1.2));
        contrastMat.opacity = Math.max(0, 0.78 * (1 - zElapsed * 1.4));

        sweepLight.intensity = 7.2 + easeInExpo * 24;
        renderer.toneMappingExposure = 1.18 + easeInExpo * 1.05;
        camera.lookAt(0, EMBLEM_BASE_Y, 0);
      } else {
        rotLocked = false;
        emblemSlabGroup.rotation.y = elapsed * 0.4 + _currentPointer.x * 0.28;
        emblemSlabGroup.rotation.x =
          Math.sin(elapsed * 0.48) * 0.052 - _currentPointer.y * 0.14;
        emblemGroup.position.y =
          EMBLEM_BASE_Y + Math.sin(elapsed * 0.82) * 0.08 - scrollSmoothed * 0.35;
        contrastPlane.position.y = emblemGroup.position.y;
        contrastMat.opacity = 0.78;

        haloRing.rotation.z = elapsed * 0.14;
        outerHalo.rotation.z = -elapsed * 0.09;

        // Gliding specular reflection sweep across emblem & chrome environment
        sweepLight.position.x = Math.sin(elapsed * 0.62) * 3.4;
        sweepLight.position.y = Math.cos(elapsed * 0.44) * 1.8 + 0.65;
        sweepLight.position.z = 2.8 + Math.cos(elapsed * 0.34) * 0.7;

        const targetZ = getBaseCamZ() + scrollSmoothed * 1.15;
        camera.position.x = _currentPointer.x * 0.58;
        camera.position.y = 0.14 + _currentPointer.y * 0.3;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4.0, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, 36, 4.0, dt);
        camera.updateProjectionMatrix();
        camera.lookAt(0, CAM_LOOK_Y, 0);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      stopLoop();
      observer?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      for (const item of asyncDisposables) item.dispose();
      for (const item of formDisposables) item.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      floorGeo.dispose();
      liquidFloorMat.dispose();
      wallGeo.dispose();
      liquidWallMat.dispose();
      beamGeo.dispose();
      beam1Mat.dispose();
      beam2Mat.dispose();
      beam3Mat.dispose();
      mistGeo.dispose();
      mistTex.dispose();
      contrastGeo.dispose();
      contrastMat.dispose();
      contrastTex.dispose();
      haloRingGeo.dispose();
      haloRingMat.dispose();
      outerHaloGeo.dispose();
      outerHaloMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      particleTex.dispose();
      for (const rl of rectLights) rl.dispose();
      envTarget?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full" />
      {fallbackActive && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_78%_68%_at_50%_48%,#2b2e35_0%,#1c1e23_44%,#141518_100%)]">
          {/* Soft silver studio mist */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_32%_at_50%_62%,rgba(220,224,232,0.16),transparent_72%)]" />
          {/* Flowing liquid chrome horizon plane */}
          <div className="absolute inset-x-[-10%] bottom-[-6%] h-[42%] bg-[linear-gradient(to_bottom,rgba(200,205,214,0.12)_0%,rgba(60,63,70,0.22)_34%,rgba(18,19,22,0.92)_100%)] [mask-image:linear-gradient(to_bottom,transparent_0%,black_28%,black_100%)]" />
          {/* Subtle charcoal separation pocket behind emblem */}
          <div className="relative -mt-12 flex items-center justify-center">
            <div className="absolute h-[22rem] w-[22rem] rounded-full bg-[radial-gradient(circle,rgba(10,11,13,0.72)_0%,rgba(14,15,18,0.28)_55%,transparent_78%)] sm:h-[28rem] sm:w-[28rem]" />
            <div className="nyx-fallback-ring absolute h-[18rem] w-[18rem] rounded-full border border-[#D8DCE4]/35 sm:h-[24rem] sm:w-[24rem]" />
            <img
              src={EMBLEM_URL}
              alt=""
              draggable={false}
              className="nyx-fallback-emblem relative h-[15rem] w-[15rem] object-contain mix-blend-screen brightness-110 contrast-115 select-none sm:h-[21rem] sm:w-[21rem]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
