import { FaceName } from '../types';

export interface FacePixelAtlas {
  fullCanvas: HTMLCanvasElement;
  slices: HTMLCanvasElement[][]; // [3][3] for grid (0,0) to (2,2)
}

export interface FaceArtworkInfo {
  face: FaceName;
  id: string;
  name: string;
  subTitle: string;
  themeColor: string;
  tag: string;
  accentBg: string;
}

export const FACE_ARTWORKS: FaceArtworkInfo[] = [
  {
    face: 'F',
    id: 'ponyo',
    name: '波妞与宗介',
    subTitle: '崖上的波妞 · 蔚蓝晴空与红裙',
    themeColor: '#00d2ff',
    tag: '正面',
    accentBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  },
  {
    face: 'R',
    id: 'chihiro',
    name: '千寻告别花束',
    subTitle: '千与千寻 · 粉色香豌豆花与手写卡',
    themeColor: '#ff69b4',
    tag: '右面',
    accentBg: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
  },
  {
    face: 'L',
    id: 'cat',
    name: '向阳暖阳橘猫',
    subTitle: '惬意晒太阳猫咪 · 顶花与绿植阳台',
    themeColor: '#f59e0b',
    tag: '左面',
    accentBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  {
    face: 'U',
    id: 'shiba',
    name: '治愈秋田柴犬',
    subTitle: '萌宠小柴 · 金色铃铛与小爪爪',
    themeColor: '#e69138',
    tag: '顶面',
    accentBg: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
  {
    face: 'B',
    id: 'heart_eyes_cat',
    name: '心动爱心眼粉猫',
    subTitle: '超清数码插画 · 瞳孔心形高光与粉红虎斑',
    themeColor: '#f43f5e',
    tag: '背面',
    accentBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  {
    face: 'D',
    id: 'gamepad',
    name: '复古像素掌机',
    subTitle: '童年回忆 · 街机按键与霓虹屏',
    themeColor: '#c084fc',
    tag: '底面',
    accentBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  },
];

export class PixelTextureAtlas {
  private atlases: Map<FaceName, FacePixelAtlas> = new Map();
  private customAtlas: FacePixelAtlas | null = null;

  constructor() {
    this.generateDefaultTextures();
  }

  getAtlas(face: FaceName): FacePixelAtlas {
    if (face === 'F' && this.customAtlas) {
      return this.customAtlas;
    }
    return this.atlases.get(face) || this.atlases.get('F')!;
  }

  getSlice(face: FaceName, gridX: number, gridY: number): HTMLCanvasElement {
    const atlas = this.getAtlas(face);
    const gx = Math.max(0, Math.min(2, gridX));
    const gy = Math.max(0, Math.min(2, gridY));
    return atlas.slices[gy][gx];
  }

  setCustomImage(image: HTMLImageElement) {
    const size = 384;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, size, size);

    const slices = this.sliceCanvas(canvas, size);
    this.customAtlas = { fullCanvas: canvas, slices };
  }

  clearCustomImage() {
    this.customAtlas = null;
  }

  public generateDefaultTextures() {
    // 1. Front (F): Ponyo & Sosuke Pixel Art
    const ponyoCanvas = this.createPixelPonyoTexture();
    this.atlases.set('F', { fullCanvas: ponyoCanvas, slices: this.sliceCanvas(ponyoCanvas, 384) });

    // 2. Right (R): Chihiro Sweet Pea Flower Bouquet & Farewell Card
    const chihiroCanvas = this.createPixelChihiroBouquetTexture();
    this.atlases.set('R', { fullCanvas: chihiroCanvas, slices: this.sliceCanvas(chihiroCanvas, 384) });

    // 3. Left (L): Sunbathing Ginger Cat with Violets on Balcony (New Image)
    const catCanvas = this.createPixelSunbathingCatTexture();
    this.atlases.set('L', { fullCanvas: catCanvas, slices: this.sliceCanvas(catCanvas, 384) });

    // 4. Back (B): HD Smooth Heart-Eyes Pink Kitten (Non-pixelated, ultra-sharp digital art)
    const catHeartCanvas = this.createHdHeartEyesCatTexture();
    this.atlases.set('B', { fullCanvas: catHeartCanvas, slices: this.sliceCanvas(catHeartCanvas, 768) });

    // 5. Top (U): Pixel Shiba Inu
    const shibaCanvas = this.createPixelShibaTexture();
    this.atlases.set('U', { fullCanvas: shibaCanvas, slices: this.sliceCanvas(shibaCanvas, 384) });

    // 6. Bottom (D): Pixel Arcade Gamepad
    const gamepadCanvas = this.createPixelGamepadTexture();
    this.atlases.set('D', { fullCanvas: gamepadCanvas, slices: this.sliceCanvas(gamepadCanvas, 384) });
  }

  private sliceCanvas(source: HTMLCanvasElement, totalSize: number): HTMLCanvasElement[][] {
    const sliceSize = totalSize / 3;
    const slices: HTMLCanvasElement[][] = [];

    for (let y = 0; y < 3; y++) {
      slices[y] = [];
      for (let x = 0; x < 3; x++) {
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = sliceSize;
        sliceCanvas.height = sliceSize;
        const sCtx = sliceCanvas.getContext('2d', { willReadFrequently: true });
        if (sCtx) {
          sCtx.imageSmoothingEnabled = false;
          sCtx.drawImage(
            source,
            x * sliceSize, y * sliceSize, sliceSize, sliceSize,
            0, 0, sliceSize, sliceSize
          );
        }
        slices[y][x] = sliceCanvas;
      }
    }
    return slices;
  }

  /**
   * Front Face: Ponyo & Sosuke scene pixel art (48x48 pixel grid scaled to 384x384)
   */
  private createPixelPonyoTexture(): HTMLCanvasElement {
    const W = 48;
    const H = 48;
    const scale = 8;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = false;

    const skyBlue = '#5c9ce6';
    const cloudWhite = '#f4f8fe';
    const cloudLight = '#d4e6fb';
    const cloudShadow = '#98bfe8';
    const cloudDeep = '#6f9dd6';
    
    const ponyoHair = '#f85818';
    const ponyoHairHighlight = '#ff7c30';
    const ponyoSkin = '#ffcc99';
    const ponyoDressRed = '#d92c20';
    const ponyoDressDark = '#a81c14';
    const ponyoBloomWhite = '#ffffff';

    const sosukeHair = '#202844';
    const sosukeSkin = '#ffcc99';
    const sosukeShirtYellow = '#f9b808';
    const sosukeShirtShadow = '#e09800';
    const sosukeShortsBlue = '#2b3158';
    const bucketGreen = '#2e7d32';
    const bucketGreenDark = '#1b5e20';
    const bucketHandle = '#81c784';

    const boatRed = '#d92c20';
    const boatWhite = '#ffffff';
    const boatDark = '#212121';

    const cliffBrown = '#6d4c41';
    const cliffBrownDark = '#4e342e';
    const foliageGreen = '#2e7d32';
    const foliageLight = '#66bb6a';

    const grid: (string | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));

    const p = (x: number, y: number, color: string) => {
      if (x >= 0 && x < W && y >= 0 && y < H) {
        grid[y][x] = color;
      }
    };

    const r = (x: number, y: number, w: number, h: number, color: string) => {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          p(x + dx, y + dy, color);
        }
      }
    };

    // 1. Sky Background
    ctx.fillStyle = skyBlue;
    ctx.fillRect(0, 0, W * scale, H * scale);

    // 2. Cumulus Clouds on Left & Middle-Bottom
    r(0, 12, 12, 30, cloudWhite);
    r(0, 16, 20, 24, cloudWhite);
    r(0, 20, 25, 18, cloudWhite);
    r(10, 26, 18, 14, cloudLight);
    r(4, 30, 24, 12, cloudLight);
    r(0, 36, 48, 12, cloudLight);

    r(2, 10, 8, 4, cloudWhite);
    r(6, 8, 6, 4, cloudWhite);
    r(12, 14, 6, 6, cloudWhite);
    r(18, 18, 6, 8, cloudLight);

    r(8, 22, 12, 4, cloudShadow);
    r(4, 26, 8, 6, cloudShadow);
    r(14, 30, 12, 6, cloudShadow);
    r(0, 38, 24, 6, cloudDeep);
    r(24, 38, 20, 5, cloudShadow);

    // 3. Cliff / Wooden Dock at Bottom
    r(15, 44, 33, 4, cliffBrown);
    r(16, 46, 32, 2, cliffBrownDark);
    p(14, 43, cliffBrown);
    p(15, 43, cliffBrown);

    r(10, 42, 6, 4, foliageGreen);
    r(12, 40, 4, 3, foliageLight);
    r(8, 44, 4, 4, foliageGreen);
    p(11, 41, foliageLight);
    p(13, 39, foliageLight);

    // 4. Toy Boat
    r(21, 28, 8, 11, boatRed);
    r(20, 29, 3, 9, boatWhite);
    r(21, 30, 2, 7, boatDark);
    r(23, 29, 5, 2, boatDark);
    r(26, 31, 3, 5, boatDark);
    p(20, 28, boatDark);
    p(28, 39, boatDark);
    p(27, 40, boatDark);

    // 5. Sosuke
    r(34, 37, 4, 7, sosukeSkin);
    r(33, 42, 3, 3, sosukeSkin);
    r(36, 43, 3, 2, sosukeSkin);
    p(33, 44, '#e0a878');

    r(30, 32, 8, 6, sosukeShortsBlue);
    r(31, 37, 3, 2, sosukeShortsBlue);
    r(35, 37, 3, 1, sosukeShortsBlue);

    r(29, 23, 10, 10, sosukeShirtYellow);
    r(28, 26, 3, 6, sosukeShirtYellow);
    r(37, 24, 4, 6, sosukeShirtYellow);
    r(29, 31, 10, 2, sosukeShirtShadow);

    r(27, 25, 3, 3, sosukeSkin);
    p(26, 26, sosukeSkin);
    r(36, 28, 4, 6, bucketGreen);
    r(38, 28, 7, 7, bucketGreen);
    r(39, 29, 5, 5, bucketGreenDark);
    r(36, 27, 5, 1, bucketHandle);

    r(33, 21, 4, 3, sosukeSkin);
    r(32, 17, 8, 6, sosukeSkin);
    r(31, 18, 3, 4, sosukeSkin);
    p(31, 19, '#e0a878');

    r(33, 18, 2, 3, '#101528');
    p(33, 18, '#ffffff');

    r(35, 13, 6, 7, sosukeHair);
    r(37, 15, 6, 8, sosukeHair);
    r(34, 14, 5, 3, sosukeHair);
    p(36, 12, sosukeHair);
    p(40, 14, sosukeHair);
    p(42, 15, sosukeHair);
    p(42, 18, sosukeHair);
    p(41, 21, sosukeHair);

    // 6. Ponyo
    r(4, 6, 5, 4, ponyoSkin);
    r(7, 7, 6, 4, ponyoSkin);
    p(4, 5, ponyoSkin);
    p(4, 9, '#e0a878');
    r(11, 8, 4, 4, ponyoSkin);

    r(10, 8, 4, 7, ponyoBloomWhite);
    r(12, 11, 4, 5, ponyoBloomWhite);

    r(14, 5, 8, 13, ponyoDressRed);
    r(13, 8, 10, 10, ponyoDressRed);
    r(21, 11, 5, 7, ponyoDressRed);
    r(17, 12, 6, 6, ponyoDressDark);

    r(16, 13, 6, 3, ponyoSkin);
    r(21, 14, 4, 3, ponyoSkin);
    p(25, 15, ponyoSkin);

    r(26, 12, 6, 6, ponyoSkin);
    r(27, 15, 5, 4, ponyoSkin);
    p(29, 17, '#e0a878');

    r(29, 14, 2, 2, '#1a1008');
    p(29, 14, '#ffffff');

    r(25, 6, 8, 8, ponyoHair);
    r(27, 8, 9, 8, ponyoHair);
    r(29, 10, 8, 6, ponyoHair);
    p(27, 5, ponyoHair);
    p(28, 5, ponyoHairHighlight);
    p(31, 6, ponyoHair);
    p(33, 7, ponyoHair);
    p(35, 9, ponyoHair);
    p(36, 11, ponyoHair);
    p(35, 14, ponyoHair);
    p(34, 16, ponyoHair);
    p(24, 9, ponyoHair);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }

    return canvas;
  }

  /**
   * Right Face: Chihiro Sweet Pea Flower Bouquet & Farewell Card
   * 48x48 pixel grid scaled to 384x384
   */
  private createPixelChihiroBouquetTexture(): HTMLCanvasElement {
    const W = 48;
    const H = 48;
    const scale = 8;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = false;

    const bgPink = '#f89ab5';
    const petalLight = '#fbb8cb';
    const petalMid = '#f488a8';
    const petalVibrant = '#e95484';
    const petalDeep = '#cb2d62';
    const petalShadow = '#9c1c45';
    const petalHighlight = '#ffdce6';

    const stemGreen = '#2e7d32';
    const stemLight = '#4caf50';
    const stemDark = '#1b5e20';

    const cardBg = '#fcf2cc';
    const cardShadow = '#dfcca0';
    const cardBorderGreen = '#43a047';
    const textRed = '#e53935';
    const textInk = '#2e241e';
    const textBlue = '#00acc1';
    const flowerYellow = '#fbc02d';
    const flowerOrange = '#ff9800';
    const cellophaneWhite = 'rgba(255, 255, 255, 0.45)';

    const grid: (string | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));

    const p = (x: number, y: number, color: string) => {
      if (x >= 0 && x < W && y >= 0 && y < H) {
        grid[y][x] = color;
      }
    };

    const r = (x: number, y: number, w: number, h: number, color: string) => {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          p(x + dx, y + dy, color);
        }
      }
    };

    ctx.fillStyle = bgPink;
    ctx.fillRect(0, 0, W * scale, H * scale);

    // Petal Clusters
    r(0, 0, 16, 12, petalMid);
    r(2, 2, 10, 8, petalLight);
    r(4, 4, 6, 4, petalHighlight);
    r(10, 6, 8, 6, petalVibrant);
    r(6, 10, 8, 4, petalDeep);

    r(18, 0, 20, 10, petalLight);
    r(22, 1, 14, 7, petalHighlight);
    r(36, 0, 12, 14, petalMid);
    r(38, 2, 8, 8, petalVibrant);
    r(30, 6, 10, 6, petalDeep);

    r(0, 12, 15, 18, petalMid);
    r(3, 14, 10, 12, petalLight);
    r(5, 16, 6, 8, petalHighlight);
    r(1, 22, 12, 8, petalVibrant);
    r(2, 26, 8, 6, petalDeep);

    r(32, 12, 16, 22, petalLight);
    r(34, 14, 12, 16, petalVibrant);
    r(36, 18, 8, 10, petalDeep);
    r(40, 10, 7, 8, petalHighlight);
    r(38, 26, 9, 8, petalMid);

    r(0, 36, 18, 12, petalVibrant);
    r(2, 38, 12, 8, petalMid);
    r(16, 38, 18, 10, petalLight);
    r(20, 40, 12, 7, petalHighlight);
    r(32, 34, 16, 14, petalDeep);
    r(36, 38, 10, 9, petalMid);

    // Green Stems
    r(12, 3, 2, 12, stemGreen);
    r(11, 7, 4, 3, stemDark);
    p(13, 5, stemLight);
    r(22, 8, 3, 16, stemGreen);
    r(20, 14, 6, 3, stemDark);
    p(23, 11, stemLight);
    r(38, 12, 2, 8, stemGreen);
    r(39, 14, 2, 5, stemLight);

    // Farewell Card
    const cardX = 11;
    const cardY = 22;
    const cardW = 25;
    const cardH = 17;

    r(cardX + 1, cardY + 1, cardW, cardH, cardShadow);
    r(cardX, cardY, cardW, cardH, cardBg);

    for (let cx = 0; cx < cardW; cx++) {
      p(cardX + cx, cardY, cardBorderGreen);
      p(cardX + cx, cardY + cardH - 1, cardBorderGreen);
    }
    for (let cy = 0; cy < cardH; cy++) {
      p(cardX, cardY + cy, cardBorderGreen);
      p(cardX + cardW - 1, cardY + cy, cardBorderGreen);
    }

    // Card Corner Flowers
    p(cardX + 20, cardY + 2, flowerOrange);
    p(cardX + 22, cardY + 2, flowerOrange);
    p(cardX + 21, cardY + 3, flowerYellow);
    p(cardX + 2, cardY + 11, flowerOrange);
    p(cardX + 3, cardY + 12, flowerYellow);
    p(cardX + 11, cardY + 14, flowerYellow);

    // Header: "ちひろ ♡ ♡ ♡"
    p(cardX + 2, cardY + 2, textRed);
    p(cardX + 3, cardY + 2, textRed);
    p(cardX + 2, cardY + 3, textRed);
    p(cardX + 4, cardY + 3, textRed);
    p(cardX + 5, cardY + 3, textRed);
    p(cardX + 5, cardY + 2, textRed);
    p(cardX + 6, cardY + 2, textRed);
    p(cardX + 7, cardY + 3, textRed);

    p(cardX + 10, cardY + 2, textRed);
    p(cardX + 12, cardY + 2, textRed);
    p(cardX + 11, cardY + 3, textRed);
    p(cardX + 14, cardY + 2, textRed);
    p(cardX + 16, cardY + 2, textRed);
    p(cardX + 15, cardY + 3, textRed);
    p(cardX + 18, cardY + 2, textRed);
    p(cardX + 20, cardY + 2, textRed);
    p(cardX + 19, cardY + 3, textRed);

    // "元気でね"
    r(cardX + 5, cardY + 5, 3, 1, textInk);
    p(cardX + 6, cardY + 6, textInk);
    p(cardX + 5, cardY + 7, textInk);
    p(cardX + 7, cardY + 7, textInk);
    r(cardX + 9, cardY + 5, 3, 1, textInk);
    p(cardX + 9, cardY + 6, textInk);
    r(cardX + 9, cardY + 7, 3, 1, textInk);
    p(cardX + 13, cardY + 5, textInk);
    p(cardX + 14, cardY + 6, textInk);
    p(cardX + 13, cardY + 7, textInk);
    p(cardX + 15, cardY + 5, textRed);
    p(cardX + 17, cardY + 5, textInk);
    r(cardX + 18, cardY + 6, 2, 2, textInk);

    // "また会おうね"
    r(cardX + 9, cardY + 9, 3, 1, textInk);
    p(cardX + 10, cardY + 10, textInk);
    r(cardX + 13, cardY + 9, 2, 1, textInk);
    p(cardX + 13, cardY + 10, textInk);
    p(cardX + 16, cardY + 8, textInk);
    r(cardX + 15, cardY + 9, 3, 1, textInk);
    p(cardX + 16, cardY + 10, textInk);
    p(cardX + 19, cardY + 9, textInk);
    p(cardX + 20, cardY + 10, textInk);
    p(cardX + 22, cardY + 9, textInk);
    p(cardX + 23, cardY + 10, textInk);

    // Signature: "理砂"
    r(cardX + 16, cardY + 12, 3, 1, textBlue);
    p(cardX + 16, cardY + 13, textBlue);
    r(cardX + 16, cardY + 14, 3, 1, textBlue);
    r(cardX + 20, cardY + 12, 3, 1, textBlue);
    p(cardX + 21, cardY + 13, textBlue);
    r(cardX + 20, cardY + 14, 3, 1, textBlue);

    // Chihiro Face Doodle
    r(cardX + 2, cardY + 8, 6, 2, textInk);
    p(cardX + 2, cardY + 10, textInk);
    p(cardX + 2, cardY + 11, textInk);
    p(cardX + 2, cardY + 12, textInk);
    p(cardX + 7, cardY + 10, textInk);
    p(cardX + 7, cardY + 11, textInk);
    p(cardX + 7, cardY + 12, textInk);

    p(cardX + 4, cardY + 11, textInk);
    p(cardX + 6, cardY + 11, textInk);
    p(cardX + 3, cardY + 12, '#ff8a80');
    p(cardX + 7, cardY + 12, '#ff8a80');
    p(cardX + 4, cardY + 13, textInk);
    p(cardX + 5, cardY + 13, textInk);
    p(cardX + 6, cardY + 13, textInk);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }

    // Cellophane Wrap Highlights
    ctx.fillStyle = cellophaneWhite;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(120, 0);
    ctx.lineTo(0, 180);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W * scale, H * scale);
    ctx.lineTo(W * scale - 140, H * scale);
    ctx.lineTo(W * scale, H * scale - 180);
    ctx.closePath();
    ctx.fill();

    return canvas;
  }

  /**
   * Left Face: Sunbathing Ginger Cat with Violets on Balcony Ledge (向阳惬意暖阳橘猫)
   * 48x48 pixel grid scaled to 384x384
   */
  private createPixelSunbathingCatTexture(): HTMLCanvasElement {
    const W = 48;
    const H = 48;
    const scale = 8;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = false;

    // Palette Definitions
    const bgDark = '#09131e';
    const bgNavy = '#0f2030';
    const curtainSage = '#78a396';
    const curtainLight = '#9ec2b6';
    const curtainShadow = '#496d63';

    // Foliage & Ivy
    const leafDark = '#0e3820';
    const leafMid = '#1d5e37';
    const leafLight = '#3da362';
    const leafHighlight = '#70cf90';
    const potBrown = '#733722';
    const potLight = '#96482e';
    const potDark = '#4a2013';
    const jarGlass = '#1f4e4a';
    const jarHighlight = '#488c85';

    // Stone Ledge at bottom (y: 40 to 47)
    const ledgeBase = '#ded2bb';
    const ledgeLight = '#f4ede0';
    const ledgeShadow = '#b8aa90';
    const ledgeCrevice = '#857861';

    // Cat Colors
    const furWhite = '#ffffff';
    const furSunlitWhite = '#fffdf7';
    const furShadeWhite = '#a8b9cc';
    const furGingerBright = '#f89a24';
    const furGingerLight = '#fdbf63';
    const furGingerMid = '#e07612';
    const furGingerDark = '#ad4c05';
    const furGingerStripe = '#7a3103';
    const earInner = '#f7b6b2';
    const earInnerShadow = '#d48a85';
    const eyeNoseDark = '#211714';
    const nosePink = '#ff9e99';

    // Violet / Bellflowers
    const violetLight = '#c7b2e8';
    const violetMid = '#9d7bd4';
    const violetDeep = '#6f4ba8';
    const flowerCenter = '#fde047';
    const flowerStem = '#43a047';

    const grid: (string | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));

    const p = (x: number, y: number, color: string) => {
      if (x >= 0 && x < W && y >= 0 && y < H) {
        grid[y][x] = color;
      }
    };

    const r = (x: number, y: number, w: number, h: number, color: string) => {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          p(x + dx, y + dy, color);
        }
      }
    };

    // 1. Fill Deep Atmosphere Interior
    ctx.fillStyle = bgDark;
    ctx.fillRect(0, 0, W * scale, H * scale);

    // 2. Right Veranda Curtain / Wall Border
    r(42, 0, 6, 40, curtainSage);
    r(44, 0, 4, 38, curtainLight);
    r(42, 10, 2, 28, curtainShadow);
    p(43, 8, curtainLight);
    p(44, 18, curtainLight);

    // 3. Background Foliage & Ivy Bushes (Left & Right background)
    // Left Ivy climbing (x: 0 to 18, y: 10 to 39)
    r(0, 12, 14, 28, leafDark);
    r(2, 15, 10, 22, leafMid);
    r(0, 20, 8, 15, leafLight);
    r(4, 18, 5, 8, leafHighlight);
    r(6, 28, 6, 7, leafMid);
    r(1, 32, 6, 6, leafHighlight);

    // Left Glass Jar on Ledge (x: 2 to 7, y: 34 to 39)
    r(2, 34, 6, 6, jarGlass);
    r(3, 33, 4, 2, jarGlass);
    p(3, 35, jarHighlight);
    p(4, 36, jarHighlight);

    // Right Plant Pot & Leafy Vine (x: 30 to 42, y: 15 to 39)
    r(32, 12, 10, 22, leafDark);
    r(34, 14, 8, 18, leafMid);
    r(36, 16, 6, 12, leafLight);
    p(35, 18, leafHighlight);
    p(37, 22, leafHighlight);
    p(38, 26, leafHighlight);

    // Terracotta Pot on right ledge (x: 35 to 44, y: 35 to 40)
    r(36, 35, 8, 5, potBrown);
    r(35, 34, 10, 2, potLight);
    r(36, 38, 8, 2, potDark);

    // 4. Balcony Stone Ledge (y: 40 to 47)
    r(0, 40, W, 8, ledgeBase);
    r(0, 40, W, 2, ledgeLight);
    r(0, 46, W, 2, ledgeShadow);
    // Stone texture weathering & cracks
    p(8, 43, ledgeCrevice);
    p(9, 44, ledgeCrevice);
    p(22, 45, ledgeShadow);
    p(33, 43, ledgeCrevice);
    p(40, 44, ledgeShadow);

    // 5. SUNBATHING GINGER & WHITE CAT
    // Cat Center X is around 20-25, Head is y: 5 to 13, Body is y: 14 to 39
    
    // Top flower on head (y: 1 to 5, x: 19 to 24)
    p(21, 5, flowerStem);
    p(21, 4, flowerStem);
    r(20, 2, 4, 3, violetMid);
    r(21, 1, 2, 3, violetLight);
    p(21, 2, flowerCenter);
    p(19, 3, violetDeep);
    p(23, 3, violetDeep);

    // Cat Ears (y: 6 to 9)
    // Left ear (x: 15 to 19)
    r(15, 6, 4, 4, furGingerMid);
    p(16, 5, furGingerBright);
    r(16, 7, 2, 2, earInner);
    p(17, 8, earInnerShadow);

    // Right ear (x: 25 to 30)
    r(26, 8, 4, 3, furGingerDark);
    p(29, 8, furGingerBright);
    r(27, 9, 2, 2, '#8b5cf6'); // artistic lavender shade behind ear
    p(28, 9, earInner);

    // Cat Head Structure (y: 6 to 13, x: 15 to 29)
    r(17, 6, 10, 6, furGingerMid);
    r(18, 6, 8, 4, furGingerBright);
    // Forehead ginger stripes
    p(21, 6, furGingerDark);
    p(22, 6, furGingerDark);
    p(21, 7, furGingerStripe);
    p(22, 7, furGingerStripe);

    // White sunlit face mask & muzzle (x: 16 to 25, y: 8 to 13)
    r(16, 8, 9, 6, furSunlitWhite);
    r(17, 9, 7, 5, furWhite);
    r(23, 9, 5, 4, furGingerMid); // right cheek ginger
    r(24, 10, 4, 3, furGingerDark);

    // Peaceful smiling eyes (closed arcs)
    // Left eye (x: 18 to 20, y: 9)
    p(18, 9, eyeNoseDark);
    p(19, 8, eyeNoseDark);
    p(20, 9, eyeNoseDark);
    // Right eye (x: 24 to 26, y: 9)
    p(24, 9, eyeNoseDark);
    p(25, 8, eyeNoseDark);
    p(26, 9, eyeNoseDark);

    // Nose and smiling mouth
    p(21, 10, nosePink);
    p(21, 11, eyeNoseDark);
    p(20, 11, eyeNoseDark);
    p(22, 11, eyeNoseDark);

    // Whiskers
    p(14, 10, furWhite);
    p(15, 10, furWhite);
    p(14, 11, furWhite);
    p(26, 10, furWhite);
    p(27, 10, furWhite);
    p(27, 11, furWhite);

    // Neck & Chin in deep warm light/shadow (y: 12 to 14)
    r(18, 12, 8, 3, furSunlitWhite);
    r(22, 12, 6, 3, furGingerDark);

    // Cat Body / Chest (y: 14 to 36)
    // Left side: Bright Sunlit White Chest & Belly (x: 14 to 24)
    r(15, 14, 9, 22, furSunlitWhite);
    r(16, 16, 7, 18, furWhite);
    r(14, 20, 4, 14, furShadeWhite); // side shade

    // Right side: Warm Ginger Back & Tabby Stripes (x: 23 to 33)
    r(23, 14, 8, 23, furGingerBright);
    r(25, 15, 8, 22, furGingerMid);
    r(27, 16, 6, 20, furGingerDark);

    // Distinct Tabby Tiger Stripes on Back
    r(24, 17, 6, 2, furGingerStripe);
    r(25, 21, 7, 2, furGingerStripe);
    r(24, 25, 8, 2, furGingerStripe);
    r(25, 29, 7, 2, furGingerStripe);
    r(26, 33, 6, 2, furGingerStripe);

    // Cat Front Legs & Paws (y: 32 to 40, resting on stone)
    // Left front leg
    r(16, 28, 4, 12, furSunlitWhite);
    r(15, 38, 5, 3, furSunlitWhite);
    p(16, 40, furShadeWhite);
    p(18, 40, furShadeWhite);

    // Right front leg
    r(22, 28, 5, 12, furGingerMid);
    r(21, 34, 5, 6, furSunlitWhite);
    r(21, 38, 5, 3, furSunlitWhite);
    p(22, 40, furShadeWhite);
    p(24, 40, furShadeWhite);

    // Striped Tail hanging over front edge of ledge (x: 11 to 17, y: 37 to 47)
    r(12, 37, 4, 3, furGingerDark);
    r(11, 39, 3, 3, furGingerBright);
    r(11, 42, 3, 3, furGingerStripe);
    r(12, 44, 3, 3, furGingerBright);
    r(13, 46, 3, 2, furSunlitWhite); // white tail tip

    // 6. Purple Flowers around Paws & Balcony
    // Flower cluster at paw left (x: 14 to 19, y: 36 to 39)
    r(15, 36, 4, 4, violetMid);
    r(16, 37, 2, 2, violetLight);
    p(16, 37, flowerCenter);
    p(14, 38, violetDeep);

    // Flower cluster at paw middle (x: 19 to 24, y: 37 to 40)
    r(19, 38, 4, 3, violetMid);
    r(20, 38, 2, 2, violetLight);
    p(20, 38, flowerCenter);
    p(18, 39, violetDeep);

    // Flower cluster on right of paws (x: 27 to 32, y: 35 to 39)
    r(27, 35, 4, 4, violetMid);
    r(28, 36, 2, 2, violetLight);
    p(28, 36, flowerCenter);
    p(31, 37, violetDeep);
    p(28, 39, flowerStem);

    // 7. Paint Pixel Grid to Canvas
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }

    return canvas;
  }

  /**
   * Top Face: Pixel Shiba Inu
   */
  private createPixelShibaTexture(): HTMLCanvasElement {
    const W = 24, H = 24, scale = 16;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(0, 0, W * scale, H * scale);

    const shibaOrange = '#e69138';
    const shibaWhite = '#ffffff';
    const shibaDark = '#3d2612';
    const earPink = '#f4a5ae';

    const r = (x: number, y: number, w: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };

    // Ears
    r(4, 3, 4, 4, shibaOrange);
    r(5, 4, 2, 2, earPink);
    r(16, 3, 4, 4, shibaOrange);
    r(17, 4, 2, 2, earPink);

    // Head
    r(4, 7, 16, 10, shibaOrange);
    r(6, 6, 12, 3, shibaOrange);
    
    // White muzzle
    r(7, 10, 10, 7, shibaWhite);
    r(9, 9, 6, 3, shibaWhite);

    // Eyes
    r(6, 9, 2, 2, shibaDark);
    r(16, 9, 2, 2, shibaDark);
    r(6, 8, 2, 1, '#ffffff');
    r(16, 8, 2, 1, '#ffffff');

    // Nose & Mouth
    r(11, 11, 2, 2, shibaDark);
    r(11, 13, 2, 1, shibaDark);
    r(10, 14, 1, 1, shibaDark);
    r(13, 14, 1, 1, shibaDark);

    // Cheeks
    r(5, 12, 2, 2, '#ffb6c1');
    r(17, 12, 2, 2, '#ffb6c1');

    // Collar with bell
    r(7, 17, 10, 2, '#e02424');
    r(11, 18, 2, 2, '#f1c40f');

    // Paws
    r(6, 19, 4, 3, shibaWhite);
    r(14, 19, 4, 3, shibaWhite);

    return canvas;
  }

  /**
   * Back Face: Ultra-High Definition Smooth Digital Illustration of the Heart-Eyes Pink Kitten
   * Non-pixelated, sharp 768x768 canvas with painterly gradients, glowing orange heart pupils, and white whiskers.
   */
  private createHdHeartEyesCatTexture(): HTMLCanvasElement {
    const size = 768;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 1. Background Atmosphere (Warm muted dark tone)
    const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.1, size * 0.5, size * 0.5, size * 0.7);
    bgGrad.addColorStop(0, '#4a3731');
    bgGrad.addColorStop(0.6, '#312320');
    bgGrad.addColorStop(1, '#1e1412');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // 2. Ears (Left & Right Kitten Ears)
    // Left Ear
    ctx.beginPath();
    ctx.moveTo(size * 0.05, size * 0.18);
    ctx.quadraticCurveTo(size * 0.12, size * 0.02, size * 0.28, size * 0.08);
    ctx.quadraticCurveTo(size * 0.35, size * 0.22, size * 0.28, size * 0.32);
    ctx.closePath();
    const leftEarGrad = ctx.createLinearGradient(size * 0.05, size * 0.18, size * 0.28, size * 0.08);
    leftEarGrad.addColorStop(0, '#e55a73');
    leftEarGrad.addColorStop(0.5, '#f77b90');
    leftEarGrad.addColorStop(1, '#ff9db0');
    ctx.fillStyle = leftEarGrad;
    ctx.fill();

    // Left Inner Ear Fluff
    ctx.beginPath();
    ctx.moveTo(size * 0.12, size * 0.18);
    ctx.quadraticCurveTo(size * 0.16, size * 0.09, size * 0.25, size * 0.12);
    ctx.quadraticCurveTo(size * 0.28, size * 0.22, size * 0.20, size * 0.26);
    ctx.closePath();
    ctx.fillStyle = '#ffb9c7';
    ctx.fill();

    // Right Ear (Large prominent pink ear)
    ctx.beginPath();
    ctx.moveTo(size * 0.52, size * 0.18);
    ctx.quadraticCurveTo(size * 0.75, size * 0.01, size * 0.95, size * 0.04);
    ctx.quadraticCurveTo(size * 0.98, size * 0.32, size * 0.82, size * 0.42);
    ctx.quadraticCurveTo(size * 0.65, size * 0.30, size * 0.52, size * 0.18);
    ctx.closePath();
    const rightEarGrad = ctx.createLinearGradient(size * 0.52, size * 0.18, size * 0.95, size * 0.04);
    rightEarGrad.addColorStop(0, '#e2516c');
    rightEarGrad.addColorStop(0.4, '#f26e86');
    rightEarGrad.addColorStop(0.8, '#ff96ab');
    rightEarGrad.addColorStop(1, '#f38197');
    ctx.fillStyle = rightEarGrad;
    ctx.fill();

    // Right Inner Ear Pink Cavity & Shadow
    ctx.beginPath();
    ctx.moveTo(size * 0.58, size * 0.20);
    ctx.quadraticCurveTo(size * 0.76, size * 0.08, size * 0.88, size * 0.10);
    ctx.quadraticCurveTo(size * 0.90, size * 0.30, size * 0.75, size * 0.34);
    ctx.closePath();
    const rightInnerEarGrad = ctx.createLinearGradient(size * 0.58, size * 0.20, size * 0.88, size * 0.10);
    rightInnerEarGrad.addColorStop(0, '#ea6680');
    rightInnerEarGrad.addColorStop(0.5, '#f98fa3');
    rightInnerEarGrad.addColorStop(1, '#fdbecb');
    ctx.fillStyle = rightInnerEarGrad;
    ctx.fill();

    // Artist Signature Watermark in top right
    ctx.strokeStyle = 'rgba(255, 200, 215, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.74, size * 0.13);
    ctx.lineTo(size * 0.78, size * 0.04);
    ctx.lineTo(size * 0.82, size * 0.12);
    ctx.lineTo(size * 0.86, size * 0.06);
    ctx.stroke();

    // 3. Head & Face Main Body (Warm Glowing Coral-Pink Fur)
    ctx.beginPath();
    ctx.moveTo(size * 0.0, size * 0.28);
    ctx.quadraticCurveTo(size * 0.25, size * 0.12, size * 0.55, size * 0.15);
    ctx.quadraticCurveTo(size * 0.85, size * 0.20, size * 1.0, size * 0.40);
    ctx.lineTo(size * 1.0, size * 1.0);
    ctx.lineTo(size * 0.0, size * 1.0);
    ctx.closePath();

    const headGrad = ctx.createRadialGradient(size * 0.42, size * 0.46, size * 0.1, size * 0.45, size * 0.55, size * 0.65);
    headGrad.addColorStop(0, '#ff96aa');
    headGrad.addColorStop(0.35, '#f86e88');
    headGrad.addColorStop(0.7, '#e64e6b');
    headGrad.addColorStop(1, '#cb3553');
    ctx.fillStyle = headGrad;
    ctx.fill();

    // 4. Tabby Tiger Stripes on Forehead & Temples (Smooth maroon strokes)
    const drawTabbyStripe = (points: [number, number][], width: number, color = '#781527') => {
      if (points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    // Center Top Forehead Crown Stripes
    drawTabbyStripe([
      [size * 0.40, size * 0.14],
      [size * 0.43, size * 0.23],
      [size * 0.45, size * 0.35],
    ], 26, '#6b1022');

    drawTabbyStripe([
      [size * 0.46, size * 0.16],
      [size * 0.51, size * 0.25],
      [size * 0.52, size * 0.36],
    ], 24, '#7c162a');

    drawTabbyStripe([
      [size * 0.32, size * 0.19],
      [size * 0.35, size * 0.28],
      [size * 0.37, size * 0.36],
    ], 18, '#8c1f35');

    drawTabbyStripe([
      [size * 0.58, size * 0.20],
      [size * 0.62, size * 0.29],
      [size * 0.64, size * 0.38],
    ], 20, '#751427');

    // Left Temple / Cheek Stripes
    drawTabbyStripe([
      [size * 0.18, size * 0.26],
      [size * 0.24, size * 0.34],
    ], 16, '#8f1c32');

    drawTabbyStripe([
      [size * 0.08, size * 0.34],
      [size * 0.14, size * 0.42],
    ], 18, '#7f152b');

    drawTabbyStripe([
      [size * 0.04, size * 0.46],
      [size * 0.10, size * 0.54],
    ], 20, '#6e1024');

    // Right Temple Stripes
    drawTabbyStripe([
      [size * 0.70, size * 0.28],
      [size * 0.75, size * 0.37],
    ], 18, '#88182f');

    drawTabbyStripe([
      [size * 0.82, size * 0.35],
      [size * 0.88, size * 0.44],
    ], 18, '#7b1328');

    // Soft Forehead Highlight
    ctx.beginPath();
    ctx.ellipse(size * 0.48, size * 0.26, size * 0.08, size * 0.04, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 210, 222, 0.45)';
    ctx.fill();

    // 5. GIANT GLOSSY EYES WITH GLOWING ORANGE HEARTS (🧡)
    const drawEyeWithHeart = (cx: number, cy: number, radiusX: number, radiusY: number, angle: number, heartAngle: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Eye Outer Socket Soft Dark Feathered Rim
      const rimGrad = ctx.createRadialGradient(0, 0, radiusX * 0.6, 0, 0, radiusX * 1.15);
      rimGrad.addColorStop(0, 'rgba(50, 10, 18, 0)');
      rimGrad.addColorStop(0.7, 'rgba(50, 10, 18, 0.5)');
      rimGrad.addColorStop(1, 'rgba(40, 6, 12, 0.8)');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX * 1.15, radiusY * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye Base Globe (Deep obsidian liquid black with burgundy undertones)
      const eyeBaseGrad = ctx.createRadialGradient(0, -radiusY * 0.15, radiusX * 0.1, 0, 0, radiusX);
      eyeBaseGrad.addColorStop(0, '#1c070c');
      eyeBaseGrad.addColorStop(0.65, '#0d0305');
      eyeBaseGrad.addColorStop(1, '#050102');
      ctx.fillStyle = eyeBaseGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Top Glassy Curved Reflection Arc inside Eye
      ctx.beginPath();
      ctx.ellipse(0, -radiusY * 0.45, radiusX * 0.7, radiusY * 0.25, 0, 0, Math.PI);
      ctx.strokeStyle = 'rgba(255, 140, 160, 0.18)';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Bottom Ambient Specular Glow inside Eye
      ctx.beginPath();
      ctx.ellipse(radiusX * 0.2, radiusY * 0.45, radiusX * 0.45, radiusY * 0.22, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 110, 130, 0.15)';
      ctx.fill();

      // Inner Glowing Orange Aura around Heart
      const auraGrad = ctx.createRadialGradient(radiusX * 0.05, 0, 5, radiusX * 0.05, 0, radiusX * 0.48);
      auraGrad.addColorStop(0, 'rgba(255, 130, 0, 0.6)');
      auraGrad.addColorStop(0.5, 'rgba(255, 80, 0, 0.25)');
      auraGrad.addColorStop(1, 'rgba(255, 40, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(radiusX * 0.05, 0, radiusX * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // THE GLOWING ORANGE HEART (🧡)
      ctx.save();
      ctx.translate(radiusX * 0.06, -radiusY * 0.02);
      ctx.rotate(heartAngle);

      const hw = radiusX * 0.26; // Heart scale
      ctx.beginPath();
      ctx.moveTo(0, hw * 0.65);
      // Left lobe
      ctx.bezierCurveTo(-hw * 1.1, -hw * 0.3, -hw * 1.1, -hw * 1.1, 0, -hw * 0.55);
      // Right lobe
      ctx.bezierCurveTo(hw * 1.1, -hw * 1.1, hw * 1.1, -hw * 0.3, 0, hw * 0.65);
      ctx.closePath();

      // Vibrant Gradient inside Heart
      const heartGrad = ctx.createLinearGradient(0, -hw * 1.0, 0, hw * 0.65);
      heartGrad.addColorStop(0, '#ffa726'); // bright amber glow top
      heartGrad.addColorStop(0.4, '#ff6d00'); // vivid neon orange
      heartGrad.addColorStop(1, '#ff3d00'); // deep orange-red
      ctx.fillStyle = heartGrad;
      ctx.fill();

      // Crisp Heart Rim
      ctx.strokeStyle = '#ffcc80';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.restore();

      // Specular Glassy Catchlights (Bottom Right Corner Reflection)
      ctx.beginPath();
      ctx.ellipse(radiusX * 0.42, radiusY * 0.42, radiusX * 0.12, radiusY * 0.08, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(radiusX * 0.58, radiusY * 0.32, radiusX * 0.04, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(230, 245, 255, 0.9)';
      ctx.fill();

      ctx.restore();
    };

    // Draw Left Eye (Center ~ x: 200, y: 470, radius ~120)
    drawEyeWithHeart(size * 0.25, size * 0.61, size * 0.17, size * 0.17, -0.05, 0.08);

    // Draw Right Eye (Center ~ x: 575, y: 495, radius ~115)
    drawEyeWithHeart(size * 0.75, size * 0.64, size * 0.16, size * 0.16, 0.05, -0.08);

    // 6. Nose & Bridge
    // Nose Bridge Shading & Highlight
    ctx.beginPath();
    ctx.moveTo(size * 0.42, size * 0.50);
    ctx.lineTo(size * 0.58, size * 0.50);
    ctx.lineTo(size * 0.56, size * 0.66);
    ctx.lineTo(size * 0.44, size * 0.66);
    ctx.closePath();
    const bridgeGrad = ctx.createLinearGradient(size * 0.5, size * 0.5, size * 0.5, size * 0.66);
    bridgeGrad.addColorStop(0, 'rgba(255, 180, 195, 0.5)');
    bridgeGrad.addColorStop(0.7, 'rgba(240, 80, 110, 0.7)');
    bridgeGrad.addColorStop(1, 'rgba(200, 30, 65, 0.9)');
    ctx.fillStyle = bridgeGrad;
    ctx.fill();

    // Sculpted Kitten Nose Pad (Vivid Pink-Red)
    ctx.beginPath();
    ctx.moveTo(size * 0.41, size * 0.68);
    ctx.quadraticCurveTo(size * 0.50, size * 0.65, size * 0.59, size * 0.68);
    ctx.quadraticCurveTo(size * 0.60, size * 0.75, size * 0.50, size * 0.81);
    ctx.quadraticCurveTo(size * 0.40, size * 0.75, size * 0.41, size * 0.68);
    ctx.closePath();

    const noseGrad = ctx.createRadialGradient(size * 0.50, size * 0.71, size * 0.01, size * 0.50, size * 0.73, size * 0.09);
    noseGrad.addColorStop(0, '#ff4070');
    noseGrad.addColorStop(0.5, '#d81b60');
    noseGrad.addColorStop(1, '#880e4f');
    ctx.fillStyle = noseGrad;
    ctx.fill();

    // Dark Nostril Slits
    ctx.beginPath();
    ctx.ellipse(size * 0.45, size * 0.74, size * 0.024, size * 0.014, -0.3, 0, Math.PI * 2);
    ctx.ellipse(size * 0.55, size * 0.74, size * 0.024, size * 0.014, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#4a0017';
    ctx.fill();

    // Nose Tip Specular Highlight
    ctx.beginPath();
    ctx.ellipse(size * 0.50, size * 0.69, size * 0.025, size * 0.012, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 220, 230, 0.65)';
    ctx.fill();

    // Mouth Cleft
    ctx.beginPath();
    ctx.moveTo(size * 0.50, size * 0.81);
    ctx.lineTo(size * 0.50, size * 0.86);
    ctx.strokeStyle = '#6b001a';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 7. Puffy Muzzle Whisker Pads (Cheeks)
    // Left Cheek
    ctx.beginPath();
    ctx.ellipse(size * 0.33, size * 0.84, size * 0.16, size * 0.12, -0.15, 0, Math.PI * 2);
    const leftCheekGrad = ctx.createRadialGradient(size * 0.33, size * 0.82, size * 0.02, size * 0.33, size * 0.84, size * 0.16);
    leftCheekGrad.addColorStop(0, '#ff96ad');
    leftCheekGrad.addColorStop(0.7, '#f45b79');
    leftCheekGrad.addColorStop(1, '#df3758');
    ctx.fillStyle = leftCheekGrad;
    ctx.fill();

    // Right Cheek
    ctx.beginPath();
    ctx.ellipse(size * 0.67, size * 0.85, size * 0.16, size * 0.12, 0.15, 0, Math.PI * 2);
    const rightCheekGrad = ctx.createRadialGradient(size * 0.67, size * 0.83, size * 0.02, size * 0.67, size * 0.85, size * 0.16);
    rightCheekGrad.addColorStop(0, '#ff96ad');
    rightCheekGrad.addColorStop(0.7, '#f45b79');
    rightCheekGrad.addColorStop(1, '#df3758');
    ctx.fillStyle = rightCheekGrad;
    ctx.fill();

    // Whisker Freckle Dots (Follicles)
    const frecklePositions: [number, number][] = [
      // Left cheek freckles
      [size * 0.28, size * 0.77],
      [size * 0.33, size * 0.76],
      [size * 0.38, size * 0.78],
      [size * 0.27, size * 0.83],
      [size * 0.33, size * 0.83],
      [size * 0.38, size * 0.84],
      // Right cheek freckles
      [size * 0.62, size * 0.79],
      [size * 0.67, size * 0.77],
      [size * 0.72, size * 0.78],
      [size * 0.62, size * 0.85],
      [size * 0.67, size * 0.84],
      [size * 0.73, size * 0.84],
    ];

    ctx.fillStyle = '#7a0c24';
    frecklePositions.forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 8. Graceful Curved White Whiskers (Smooth anti-aliased strokes)
    const drawWhisker = (startX: number, startY: number, cpX: number, cpY: number, endX: number, endY: number, width = 3) => {
      ctx.save();
      // Subtle shadow
      ctx.beginPath();
      ctx.moveTo(startX, startY + 1.5);
      ctx.quadraticCurveTo(cpX, cpY + 1.5, endX, endY + 1.5);
      ctx.strokeStyle = 'rgba(100, 10, 30, 0.35)';
      ctx.lineWidth = width;
      ctx.stroke();

      // Main crisp white whisker
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(cpX, cpY, endX, endY);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    };

    // Left Whiskers
    drawWhisker(size * 0.27, size * 0.76, size * 0.10, size * 0.72, -size * 0.05, size * 0.74, 3.2);
    drawWhisker(size * 0.26, size * 0.81, size * 0.08, size * 0.80, -size * 0.08, size * 0.86, 3.5);
    drawWhisker(size * 0.28, size * 0.86, size * 0.12, size * 0.90, -size * 0.03, size * 1.00, 3.0);
    drawWhisker(size * 0.32, size * 0.74, size * 0.16, size * 0.65, size * 0.02, size * 0.58, 2.5);

    // Right Whiskers
    drawWhisker(size * 0.73, size * 0.77, size * 0.88, size * 0.73, size * 1.05, size * 0.73, 3.2);
    drawWhisker(size * 0.74, size * 0.82, size * 0.92, size * 0.82, size * 1.08, size * 0.88, 3.5);
    drawWhisker(size * 0.72, size * 0.87, size * 0.88, size * 0.92, size * 1.02, size * 1.00, 3.0);
    drawWhisker(size * 0.68, size * 0.75, size * 0.82, size * 0.66, size * 0.98, size * 0.60, 2.5);

    return canvas;
  }

  /**
   * Bottom Face: Pixel Arcade Controller
   */
  private createPixelGamepadTexture(): HTMLCanvasElement {
    const W = 24, H = 24, scale = 16;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.fillStyle = '#f3e5f5';
    ctx.fillRect(0, 0, W * scale, H * scale);

    const r = (x: number, y: number, w: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };

    const body = '#424242';
    const screen = '#ab47bc';
    const dpad = '#212121';
    const btnA = '#e91e63';
    const btnB = '#29b6f6';

    // Gamepad Body
    r(3, 7, 18, 11, body);
    r(4, 6, 16, 13, body);

    // Screen
    r(7, 8, 10, 5, screen);
    r(9, 9, 3, 2, '#ffffff');

    // D-Pad
    r(5, 14, 4, 2, dpad);
    r(6, 13, 2, 4, dpad);

    // Buttons
    r(15, 14, 2, 2, btnA);
    r(18, 13, 2, 2, btnB);

    return canvas;
  }
}

export const textureAtlas = new PixelTextureAtlas();
