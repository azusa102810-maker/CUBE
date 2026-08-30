import { 
  Vec3, Mat3, FaceName, ProjectedPolygon, BackgroundStyle 
} from '../types';
import { 
  RubiksCubeModel, FACE_COLORS 
} from './RubiksCube';
import { textureAtlas } from './PixelTextureAtlas';
import { 
  mRotateAxis, mTransformVec, mMultiply, 
  vAdd, vSub, vScale, vNormalize, vCross, vDot 
} from '../utils/math3d';

export interface RenderOptions {
  width: number;
  height: number;
  dpr: number;
  time: number;
  worldRot: Mat3;
  cameraDist?: number;
  fovScale?: number;
  backgroundStyle?: BackgroundStyle;
}

export class GlassRenderer {
  private tempTriCanvas: HTMLCanvasElement;
  private tempTriCtx: CanvasRenderingContext2D | null;

  constructor() {
    this.tempTriCanvas = document.createElement('canvas');
    this.tempTriCanvas.width = 128;
    this.tempTriCanvas.height = 128;
    this.tempTriCtx = this.tempTriCanvas.getContext('2d');
  }

  render(ctx: CanvasRenderingContext2D, cube: RubiksCubeModel, opts: RenderOptions) {
    const { width, height, time, worldRot } = opts;
    const bgStyle = opts.backgroundStyle ?? 'studio_light';
    const cameraDist = opts.cameraDist ?? 7.8;
    const fovScale = opts.fovScale ?? Math.min(width, height) * 0.96;
    const cx = width / 2;
    const cy = height / 2;

    // 1. Draw Studio Background with Soft Grid (as in user reference photo)
    if (bgStyle === 'studio_light') {
      this.drawStudioLightBackground(ctx, width, height, time);
    } else {
      this.drawObsidianBackground(ctx, width, height, time);
    }

    // 2. Draw Floor Contact Shadow & Refraction Caustic
    this.drawGroundCaustic(ctx, bgStyle, cameraDist, fovScale, cx, cy);

    // 3. Collect and project all 3D polygons (cubie glass cores + face stickers)
    const polygons: ProjectedPolygon[] = [];

    // Directional light sources in camera space
    const lightDir: Vec3 = vNormalize([-0.35, 0.9, 0.65]);
    const rimLightDir: Vec3 = vNormalize([0.65, -0.4, -0.65]);
    const eyeDir: Vec3 = [0, 0, 1];

    // Compute active turn rotation matrix if animating
    let turnRotMatrix: Mat3 | null = null;
    if (cube.activeMove && cube.activeTurnAngle !== 0) {
      turnRotMatrix = mRotateAxis(cube.activeTurnAxis, cube.activeTurnAngle);
    }

    const cubieHalf = 0.45;
    const cubieBodyFaces: { normal: Vec3; verts: Vec3[] }[] = [
      // Top (+Y)
      { normal: [0, 1, 0], verts: [[-cubieHalf, cubieHalf, -cubieHalf], [cubieHalf, cubieHalf, -cubieHalf], [cubieHalf, cubieHalf, cubieHalf], [-cubieHalf, cubieHalf, cubieHalf]] },
      // Bottom (-Y)
      { normal: [0, -1, 0], verts: [[-cubieHalf, -cubieHalf, cubieHalf], [cubieHalf, -cubieHalf, cubieHalf], [cubieHalf, -cubieHalf, -cubieHalf], [-cubieHalf, -cubieHalf, -cubieHalf]] },
      // Front (+Z)
      { normal: [0, 0, 1], verts: [[-cubieHalf, cubieHalf, cubieHalf], [cubieHalf, cubieHalf, cubieHalf], [cubieHalf, -cubieHalf, cubieHalf], [-cubieHalf, -cubieHalf, cubieHalf]] },
      // Back (-Z)
      { normal: [0, 0, -1], verts: [[cubieHalf, cubieHalf, -cubieHalf], [-cubieHalf, cubieHalf, -cubieHalf], [-cubieHalf, -cubieHalf, -cubieHalf], [cubieHalf, -cubieHalf, -cubieHalf]] },
      // Right (+X)
      { normal: [1, 0, 0], verts: [[cubieHalf, cubieHalf, cubieHalf], [cubieHalf, cubieHalf, -cubieHalf], [cubieHalf, -cubieHalf, -cubieHalf], [cubieHalf, -cubieHalf, cubieHalf]] },
      // Left (-X)
      { normal: [-1, 0, 0], verts: [[-cubieHalf, cubieHalf, -cubieHalf], [-cubieHalf, cubieHalf, cubieHalf], [-cubieHalf, -cubieHalf, cubieHalf], [-cubieHalf, -cubieHalf, -cubieHalf]] },
    ];

    for (const cubie of cube.cubies) {
      const isTurned = turnRotMatrix && cube.activeTurnFilter(cubie.pos);
      
      let cubiePos = cubie.pos;
      let cubieRot = cubie.rot;

      if (isTurned && turnRotMatrix) {
        cubiePos = mTransformVec(turnRotMatrix, cubie.pos);
        cubieRot = mMultiply(turnRotMatrix, cubie.rot);
      }

      // World transformed pos & rot
      const worldPos = mTransformVec(worldRot, cubiePos);
      const finalRot = mMultiply(worldRot, cubieRot);

      // (A) Stickers with Pixel Slice Texture
      for (const sticker of cubie.stickers) {
        const camVerts: Vec3[] = [];
        const projPoints: { x: number; y: number }[] = [];

        let sumX = 0, sumY = 0, sumZ = 0;

        for (const lv of sticker.localVertices) {
          const rotatedLv = mTransformVec(finalRot, lv);
          const worldV = vAdd(worldPos, rotatedLv);

          // Camera space: (X, Y, Z_cam = Z + cameraDist)
          const camV: Vec3 = [worldV[0], worldV[1], worldV[2] + cameraDist];
          camVerts.push(camV);

          // Perspective projection
          const sz = Math.max(0.1, camV[2]);
          const px = (camV[0] * fovScale) / sz + cx;
          const py = (-camV[1] * fovScale) / sz + cy;
          projPoints.push({ x: px, y: py });

          sumX += camV[0];
          sumY += camV[1];
          sumZ += camV[2];
        }

        const centerCam: Vec3 = [sumX / 4, sumY / 4, sumZ / 4];
        const avgZ = sumZ / 4;

        // Calculate surface normal in camera space
        const edge1 = vSub(camVerts[1], camVerts[0]);
        const edge2 = vSub(camVerts[3], camVerts[0]);
        const normalCam = vNormalize(vCross(edge1, edge2));

        const localNorm = sticker.face === 'U' ? [0, 1, 0] :
                          sticker.face === 'D' ? [0, -1, 0] :
                          sticker.face === 'F' ? [0, 0, 1] :
                          sticker.face === 'B' ? [0, 0, -1] :
                          sticker.face === 'R' ? [1, 0, 0] : [-1, 0, 0];
        const normalWorld = mTransformVec(finalRot, localNorm as Vec3);

        polygons.push({
          points: projPoints,
          depth: avgZ,
          normalCam,
          normalWorld,
          centerCam,
          face: sticker.face,
          initialFace: sticker.initialFace,
          color: sticker.color,
          glowColor: sticker.glowColor,
          specularColor: sticker.specularColor,
          isSticker: true,
          cubieId: cubie.id,
          sliceGridX: sticker.sliceGridX,
          sliceGridY: sticker.sliceGridY,
        });
      }

      // (B) Clear Ice Glass Cubie Core Bodies
      for (const bodyFace of cubieBodyFaces) {
        const camVerts: Vec3[] = [];
        const projPoints: { x: number; y: number }[] = [];
        let sumX = 0, sumY = 0, sumZ = 0;

        for (const lv of bodyFace.verts) {
          const rotatedLv = mTransformVec(finalRot, lv);
          const worldV = vAdd(worldPos, rotatedLv);
          const camV: Vec3 = [worldV[0], worldV[1], worldV[2] + cameraDist];
          camVerts.push(camV);

          const sz = Math.max(0.1, camV[2]);
          const px = (camV[0] * fovScale) / sz + cx;
          const py = (-camV[1] * fovScale) / sz + cy;
          projPoints.push({ x: px, y: py });

          sumX += camV[0];
          sumY += camV[1];
          sumZ += camV[2];
        }

        const centerCam: Vec3 = [sumX / 4, sumY / 4, sumZ / 4];
        const edge1 = vSub(camVerts[1], camVerts[0]);
        const edge2 = vSub(camVerts[3], camVerts[0]);
        const normalCam = vNormalize(vCross(edge1, edge2));
        const normalWorld = mTransformVec(finalRot, bodyFace.normal);

        polygons.push({
          points: projPoints,
          depth: sumZ / 4 + 0.015,
          normalCam,
          normalWorld,
          centerCam,
          face: 'U',
          initialFace: 'U',
          color: bgStyle === 'studio_light' ? '#e2e8f0' : '#081326',
          glowColor: 'rgba(255, 255, 255, 0.4)',
          specularColor: '#FFFFFF',
          isSticker: false,
          cubieId: cubie.id,
        });
      }
    }

    // 4. Sort polygons from back to front (Painter's Algorithm)
    polygons.sort((a, b) => b.depth - a.depth);

    // 5. Draw polygons with Pixel Texture Slices + Liquid Glass Shader
    for (const poly of polygons) {
      if (poly.isSticker) {
        this.drawGlassPixelSticker(ctx, poly, lightDir, rimLightDir, eyeDir, bgStyle);
      } else {
        this.drawIceGlassCoreFacet(ctx, poly, lightDir, bgStyle);
      }
    }
  }

  /**
   * Studio Light Background (inspired by user reference image)
   * Soft white-lavender gradient with subtle perspective grid lines
   */
  private drawStudioLightBackground(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.max(width, height) * 0.9;

    const bgGrad = ctx.createRadialGradient(cx, cy - 40, 20, cx, cy, maxR);
    bgGrad.addColorStop(0, '#ffffff');
    bgGrad.addColorStop(0.5, '#f5f7fc');
    bgGrad.addColorStop(0.85, '#e9edf8');
    bgGrad.addColorStop(1, '#dfe5f2');

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Soft studio grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 195, 220, 0.22)';
    ctx.lineWidth = 1;

    const gridSize = 48;
    const startX = (width % gridSize) / 2;
    const startY = (height % gridSize) / 2;

    ctx.beginPath();
    for (let x = startX; x < width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = startY; y < height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawObsidianBackground(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.max(width, height) * 0.85;

    const bgGrad = ctx.createRadialGradient(cx, cy - 30, maxR * 0.05, cx, cy, maxR);
    bgGrad.addColorStop(0, '#0d1527');
    bgGrad.addColorStop(0.4, '#080d1a');
    bgGrad.addColorStop(0.8, '#04070e');
    bgGrad.addColorStop(1, '#020307');

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  private drawGroundCaustic(
    ctx: CanvasRenderingContext2D,
    bgStyle: BackgroundStyle,
    cameraDist: number,
    fovScale: number,
    cx: number,
    cy: number
  ) {
    const groundY = -2.6;
    const camZ = cameraDist;
    const py = (-groundY * fovScale) / camZ + cy;
    const radiusX = (2.3 * fovScale) / camZ;
    const radiusY = (0.7 * fovScale) / camZ;

    ctx.save();
    const shadowGrad = ctx.createRadialGradient(cx, py, 10, cx, py, radiusX);

    if (bgStyle === 'studio_light') {
      shadowGrad.addColorStop(0, 'rgba(50, 70, 110, 0.28)');
      shadowGrad.addColorStop(0.4, 'rgba(70, 90, 130, 0.14)');
      shadowGrad.addColorStop(0.75, 'rgba(100, 130, 180, 0.05)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
      shadowGrad.addColorStop(0.4, 'rgba(2, 6, 15, 0.35)');
      shadowGrad.addColorStop(0.7, 'rgba(0, 160, 255, 0.06)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }

    ctx.beginPath();
    ctx.ellipse(cx, py, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();

    // Refraction caustic rim
    ctx.beginPath();
    ctx.ellipse(cx, py, radiusX * 0.85, radiusY * 0.85, 0, 0, Math.PI * 2);
    ctx.strokeStyle = bgStyle === 'studio_light' ? 'rgba(120, 160, 220, 0.15)' : 'rgba(100, 200, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  private drawIceGlassCoreFacet(
    ctx: CanvasRenderingContext2D,
    poly: ProjectedPolygon,
    lightDir: Vec3,
    bgStyle: BackgroundStyle
  ) {
    const pts = poly.points;
    if (pts.length < 3) return;

    // Back-face culling for solid cubie core facets
    const isFacing = poly.normalCam[2] > -0.05;
    if (!isFacing) return;

    const nDotL = Math.max(0, vDot(poly.normalCam, lightDir));
    const fresnel = Math.pow(1 - Math.abs(poly.normalCam[2]), 2.0);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();

    if (bgStyle === 'studio_light') {
      // Clear crystal ice core
      const alpha = 0.12 + nDotL * 0.08;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fill();

      // Dark refraction internal edges (seen in reference photo)
      ctx.strokeStyle = `rgba(40, 50, 70, ${0.18 + fresnel * 0.25})`;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    } else {
      const alpha = 0.3 + nDotL * 0.15;
      ctx.fillStyle = `rgba(10, 22, 40, ${alpha})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(40, 90, 150, ${0.2 + fresnel * 0.3})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Render sticker with mapped 3x3 pixel slice texture and realistic liquid glass shader
   */
  private drawGlassPixelSticker(
    ctx: CanvasRenderingContext2D,
    poly: ProjectedPolygon,
    lightDir: Vec3,
    rimLightDir: Vec3,
    eyeDir: Vec3,
    bgStyle: BackgroundStyle
  ) {
    const pts = poly.points;
    if (pts.length < 4) return;

    const isFacing = poly.normalCam[2] > -0.05;

    // Normal lighting calculations
    const nDotL = Math.max(0.15, vDot(poly.normalCam, lightDir));
    const halfVec = vNormalize(vAdd(lightDir, eyeDir));
    const nDotH = Math.max(0, vDot(poly.normalCam, halfVec));
    const specular = Math.pow(nDotH, 16);
    const specularSharp = Math.pow(nDotH, 42);

    const viewDot = Math.abs(poly.normalCam[2]);
    const fresnel = Math.pow(1 - viewDot, 2.0);

    const gx = poly.sliceGridX ?? 1;
    const gy = poly.sliceGridY ?? 1;
    const sliceCanvas = textureAtlas.getSlice(poly.initialFace, gx, gy);

    ctx.save();

    // 1. Clip to sticker polygon quad
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();

    if (!isFacing) {
      // Translucent refracted back texture
      ctx.globalAlpha = 0.22;
      this.drawQuadTexture(ctx, pts, sliceCanvas);
      ctx.restore();
      return;
    }

    // 2. Draw Textured Pixel Slice (affine-mapped across the quad)
    ctx.save();
    ctx.clip(); // clip exactly to sticker quad
    ctx.imageSmoothingEnabled = false; // preserve crisp retro pixels
    this.drawQuadTexture(ctx, pts, sliceCanvas);
    ctx.restore();

    // 3. Liquid Glass Layer: Refraction & Specular Highlights
    const pTop = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    const pBottom = { x: (pts[2].x + pts[3].x) / 2, y: (pts[2].y + pts[3].y) / 2 };
    const centerQuadX = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
    const centerQuadY = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;

    // Linear glossy sheen
    const glassGrad = ctx.createLinearGradient(pTop.x, pTop.y, pBottom.x, pBottom.y);
    glassGrad.addColorStop(0, `rgba(255, 255, 255, ${0.45 + specular * 0.4})`);
    glassGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.08)');
    glassGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.03)');
    glassGrad.addColorStop(1, 'rgba(0, 0, 0, 0.12)');

    ctx.fillStyle = glassGrad;
    ctx.fill();

    // 4. Curved Liquid Specular Reflection Streak (Gloss Sheen)
    ctx.save();
    ctx.clip();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo((pts[0].x + pts[1].x * 2) / 3, (pts[0].y + pts[1].y * 2) / 3);
    ctx.bezierCurveTo(
      centerQuadX, centerQuadY,
      (pts[1].x + pts[2].x) / 2, (pts[1].y + pts[2].y) / 2,
      (pts[3].x * 2 + pts[2].x) / 3, (pts[3].y * 2 + pts[2].y) / 3
    );
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();

    ctx.fillStyle = `rgba(255, 255, 255, ${0.28 + specular * 0.35})`;
    ctx.fill();
    ctx.restore();

    // 5. Crystal Glass Edge Borders (Noticeable double refraction lines as in reference image)
    // Dark optical refraction seam
    ctx.strokeStyle = bgStyle === 'studio_light' 
      ? `rgba(20, 25, 40, ${0.45 + fresnel * 0.35})`
      : `rgba(180, 210, 255, ${0.4 + fresnel * 0.4})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner bright specular bevel rim
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 + specular * 0.3})`;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 6. Corner Specular Glint
    if (specularSharp > 0.35) {
      const glintX = pts[0].x * 0.75 + centerQuadX * 0.25;
      const glintY = pts[0].y * 0.75 + centerQuadY * 0.25;
      const glintR = Math.max(1, specularSharp * 4.5);

      const glintGrad = ctx.createRadialGradient(glintX, glintY, 0, glintX, glintY, glintR * 2.5);
      glintGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      glintGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.55)');
      glintGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.beginPath();
      ctx.arc(glintX, glintY, glintR * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = glintGrad;
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Fast 2-triangle affine texture mapper for 2D canvas
   * Maps source canvas smoothly to quad points (p0, p1, p2, p3)
   */
  private drawQuadTexture(
    ctx: CanvasRenderingContext2D,
    pts: { x: number; y: number }[],
    source: HTMLCanvasElement
  ) {
    const sw = source.width;
    const sh = source.height;

    // Triangle 1: (p0, p1, p2) -> UV: (0,0), (sw, 0), (sw, sh)
    this.drawTriangleTexture(
      ctx,
      pts[0].x, pts[0].y,
      pts[1].x, pts[1].y,
      pts[2].x, pts[2].y,
      0, 0,
      sw, 0,
      sw, sh,
      source
    );

    // Triangle 2: (p0, p2, p3) -> UV: (0,0), (sw, sh), (0, sh)
    this.drawTriangleTexture(
      ctx,
      pts[0].x, pts[0].y,
      pts[2].x, pts[2].y,
      pts[3].x, pts[3].y,
      0, 0,
      sw, sh,
      0, sh,
      source
    );
  }

  private drawTriangleTexture(
    ctx: CanvasRenderingContext2D,
    x0: number, y0: number,
    x1: number, y1: number,
    x2: number, y2: number,
    u0: number, v0: number,
    u1: number, v1: number,
    u2: number, v2: number,
    source: HTMLCanvasElement
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.clip();

    // Compute affine transform from (u, v) space to (x, y) space
    const delta = u0 * (v1 - v2) - v0 * (u1 - u2) + (u1 * v2 - u2 * v1);
    if (Math.abs(delta) < 1e-6) {
      ctx.restore();
      return;
    }

    const a = (x0 * (v1 - v2) - v0 * (x1 - x2) + (x1 * v2 - x2 * v1)) / delta;
    const b = (y0 * (v1 - v2) - v0 * (y1 - y2) + (y1 * v2 - y2 * v1)) / delta;
    const c = (u0 * (x1 - x2) - x0 * (u1 - u2) + (u1 * x2 - u2 * x1)) / delta;
    const d = (u0 * (y1 - y2) - y0 * (u1 - u2) + (u1 * y2 - u2 * y1)) / delta;
    const e = (u0 * (v1 * x2 - v2 * x1) - v0 * (u1 * x2 - u2 * x1) + x0 * (u1 * v2 - u2 * v1)) / delta;
    const f = (u0 * (v1 * y2 - v2 * y1) - v0 * (u1 * y2 - u2 * y1) + y0 * (u1 * v2 - u2 * v1)) / delta;

    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(source, 0, 0);
    ctx.restore();
  }
}
