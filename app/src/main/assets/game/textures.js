/* ==========================================================================
   PROCEDURAL HTML5 CANVAS PBR TEXTURE & 3D ASSET LIBRARY
   Generates rich, realistic CanvasTexture color + bump maps for every block,
   platform, coin, gem, character part, trap, giant hand, and environment prop.
   Cached once at startup for silky-smooth 60 FPS on 4GB RAM Android devices.
   ========================================================================== */
(function (global) {
  'use strict';

  const ProceduralAssets = {
    cache: {},
    mats: {},

    _makeCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return { canvas: c, ctx: c.getContext('2d') };
    },

    _toTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = 4;
      if (isColor && typeof THREE.SRGBColorSpace !== 'undefined' && 'colorSpace' in tex) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.needsUpdate = true;
      return tex;
    },

    _rand(seed) {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return function () {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    },

    /* ------------------------------------------------------------------
       1. REALISTIC CARVED STONE BLOCK (Platforms & Temple Masonry)
       ------------------------------------------------------------------ */
    getCarvedStoneTextures(themeKey = 'default', baseHex = '#64748b', mossHex = '#22c55e', hasMoss = true) {
      const key = `stone_${themeKey}`;
      if (this.cache[key]) return this.cache[key];

      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(101 + themeKey.length * 37);

      // Base mortar bed
      col.fillStyle = '#1e293b';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#202020';
      bmp.fillRect(0, 0, 256, 256);

      // Draw beveled stone flagstones
      const rows = 4;
      const rowH = 256 / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 3;
        const offset = (r % 2) * 42;
        for (let c = -1; c <= cols; c++) {
          const x = c * 86 + offset + 3;
          const y = r * rowH + 3;
          const w = 80;
          const h = rowH - 6;

          // Stone color gradient with natural variation
          const shade = (rng() - 0.5) * 24;
          col.save();
          col.fillStyle = baseHex;
          col.fillRect(x, y, w, h);

          // Overlay subtle lighting gradient
          const grad = col.createLinearGradient(x, y, x, y + h);
          grad.addColorStop(0, `rgba(255,255,255,${0.14 + Math.max(0, shade / 160)})`);
          grad.addColorStop(0.5, 'rgba(0,0,0,0.03)');
          grad.addColorStop(1, 'rgba(0,0,0,0.28)');
          col.fillStyle = grad;
          col.fillRect(x, y, w, h);

          // Beveled highlight top/left & shadow bottom/right
          col.strokeStyle = 'rgba(255,255,255,0.22)';
          col.lineWidth = 2;
          col.beginPath();
          col.moveTo(x + 1, y + h - 1);
          col.lineTo(x + 1, y + 1);
          col.lineTo(x + w - 1, y + 1);
          col.stroke();

          col.strokeStyle = 'rgba(0,0,0,0.42)';
          col.beginPath();
          col.moveTo(x + w - 1, y + 1);
          col.lineTo(x + w - 1, y + h - 1);
          col.lineTo(x + 1, y + h - 1);
          col.stroke();

          // Micro grain speckles & pores
          for (let g = 0; g < 36; g++) {
            const gx = x + 3 + rng() * (w - 6);
            const gy = y + 3 + rng() * (h - 6);
            const gs = 1 + rng() * 2.5;
            col.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.16)';
            col.fillRect(gx, gy, gs, gs);
          }

          // Subtle crack lines
          if (rng() < 0.35) {
            col.strokeStyle = 'rgba(15,23,42,0.35)';
            col.lineWidth = 1;
            col.beginPath();
            const cx = x + 12 + rng() * (w - 24);
            const cy = y + 6 + rng() * (h - 12);
            col.moveTo(cx, cy);
            col.lineTo(cx + (rng() - 0.5) * 18, cy + 8 + rng() * 12);
            col.stroke();
          }
          col.restore();

          // Bump map block height
          const bVal = Math.floor(175 + shade);
          bmp.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
          bmp.fillRect(x + 2, y + 2, w - 4, h - 4);
          bmp.strokeStyle = '#606060';
          bmp.lineWidth = 3;
          bmp.strokeRect(x + 1, y + 1, w - 2, h - 2);
        }
      }

      // Mossy crevices & edge lichen
      if (hasMoss) {
        for (let m = 0; m < 45; m++) {
          const mx = rng() * 256;
          const my = rng() * 256;
          const mr = 3 + rng() * 9;
          const mg = col.createRadialGradient(mx, my, 1, mx, my, mr);
          mg.addColorStop(0, mossHex);
          mg.addColorStop(1, 'rgba(21,128,61,0)');
          col.fillStyle = mg;
          col.beginPath();
          col.arc(mx, my, mr, 0, Math.PI * 2);
          col.fill();
        }
      }

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache[key] = res;
      return res;
    },

    /* ------------------------------------------------------------------
       2. CRACKED EMBER STONE (Smashable Blocks)
       ------------------------------------------------------------------ */
    getCrackedBlockTextures() {
      if (this.cache.cracked) return this.cache.cracked;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(202);

      col.fillStyle = '#47362b';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#c8c8c8';
      bmp.fillRect(0, 0, 256, 256);

      // Rough stone texture grain
      for (let i = 0; i < 400; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const sz = 2 + rng() * 6;
        col.fillStyle = rng() > 0.5 ? 'rgba(255,215,170,0.08)' : 'rgba(15,10,5,0.22)';
        col.fillRect(x, y, sz, sz);
        bmp.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.18)';
        bmp.fillRect(x, y, sz, sz);
      }

      // Outer carved trim
      col.strokeStyle = '#7c2d12';
      col.lineWidth = 10;
      col.strokeRect(5, 5, 246, 246);

      // Glowing lava fissure fractures radiating from center
      const drawCrack = (ctx, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const branches = [
          [[128, 128], [92, 84], [48, 52], [18, 22]],
          [[128, 128], [166, 94], [212, 68], [244, 34]],
          [[128, 128], [156, 174], [204, 212], [238, 240]],
          [[128, 128], [86, 166], [42, 206], [16, 238]],
          [[92, 84], [116, 44], [132, 12]],
          [[156, 174], [126, 218], [118, 248]]
        ];
        branches.forEach(pts => {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        });
      };

      drawCrack(col, 'rgba(234,88,12,0.55)', 12);
      drawCrack(col, '#f97316', 6);
      drawCrack(col, '#fef08a', 2.5);
      drawCrack(bmp, '#101010', 9);

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.cracked = res;
      return res;
    },

    /* ------------------------------------------------------------------
       3. AGED TIMBER PLANKS (Fragile Platforms & Wooden Bridges)
       ------------------------------------------------------------------ */
    getWoodPlankTextures() {
      if (this.cache.wood) return this.cache.wood;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(303);

      col.fillStyle = '#5c3317';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#808080';
      bmp.fillRect(0, 0, 256, 256);

      const planks = 4;
      const ph = 256 / planks;
      for (let p = 0; p < planks; p++) {
        const y = p * ph;
        const grad = col.createLinearGradient(0, y, 0, y + ph);
        grad.addColorStop(0, '#925224');
        grad.addColorStop(0.5, '#783f18');
        grad.addColorStop(1, '#4e270d');
        col.fillStyle = grad;
        col.fillRect(0, y + 2, 256, ph - 4);

        // Wood grain streaks
        for (let g = 0; g < 22; g++) {
          const gy = y + 4 + rng() * (ph - 8);
          col.strokeStyle = rng() > 0.4 ? 'rgba(42,20,6,0.28)' : 'rgba(254,215,170,0.12)';
          col.lineWidth = 1 + rng() * 1.5;
          col.beginPath();
          col.moveTo(0, gy);
          col.bezierCurveTo(85, gy + (rng() - 0.5) * 8, 170, gy + (rng() - 0.5) * 8, 256, gy);
          col.stroke();

          bmp.strokeStyle = rng() > 0.5 ? '#a8a8a8' : '#585858';
          bmp.lineWidth = 1.5;
          bmp.beginPath();
          bmp.moveTo(0, gy);
          bmp.lineTo(256, gy);
          bmp.stroke();
        }

        // Plank seam
        col.fillStyle = '#261105';
        col.fillRect(0, y, 256, 3);
        bmp.fillStyle = '#181818';
        bmp.fillRect(0, y, 256, 4);

        // Iron nails at ends
        [18, 238].forEach(nx => {
          col.fillStyle = '#334155';
          col.beginPath();
          col.arc(nx, y + ph * 0.5, 4.5, 0, Math.PI * 2);
          col.fill();
          col.fillStyle = '#94a3b8';
          col.beginPath();
          col.arc(nx - 1, y + ph * 0.5 - 1, 1.8, 0, Math.PI * 2);
          col.fill();
        });
      }

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.wood = res;
      return res;
    },

    /* ------------------------------------------------------------------
       4. CRYSTALLINE ICE FLOOR (Slippery Platforms)
       ------------------------------------------------------------------ */
    getIceTextures() {
      if (this.cache.ice) return this.cache.ice;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(404);

      const grad = col.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(0.85, '#0284c7');
      grad.addColorStop(1, '#7dd3fc');
      col.fillStyle = grad;
      col.fillRect(0, 0, 256, 256);

      bmp.fillStyle = '#909090';
      bmp.fillRect(0, 0, 256, 256);

      // Diagonal glossy ice sheen bands
      col.save();
      col.fillStyle = 'rgba(255,255,255,0.28)';
      for (let i = -2; i < 6; i++) {
        col.beginPath();
        col.moveTo(i * 68, 0);
        col.lineTo(i * 68 + 26, 0);
        col.lineTo(i * 68 - 94, 256);
        col.lineTo(i * 68 - 120, 256);
        col.closePath();
        col.fill();
      }
      col.restore();

      // Internal crystalline fracture veins
      for (let c = 0; c < 18; c++) {
        const x1 = rng() * 256;
        const y1 = rng() * 256;
        const x2 = x1 + (rng() - 0.5) * 90;
        const y2 = y1 + (rng() - 0.5) * 90;
        col.strokeStyle = 'rgba(240,249,255,0.58)';
        col.lineWidth = 1.4;
        col.beginPath();
        col.moveTo(x1, y1);
        col.lineTo(x2, y2);
        col.stroke();

        bmp.strokeStyle = '#505050';
        bmp.lineWidth = 1.6;
        bmp.beginPath();
        bmp.moveTo(x1, y1);
        bmp.lineTo(x2, y2);
        bmp.stroke();
      }

      // Frosted snow rim
      col.strokeStyle = 'rgba(255,255,255,0.82)';
      col.lineWidth = 8;
      col.strokeRect(4, 4, 248, 248);

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.ice = res;
      return res;
    },

    /* ------------------------------------------------------------------
       5. SPRING / BOUNCE PAD TEXTURE
       ------------------------------------------------------------------ */
    getBouncePadTexture() {
      if (this.cache.bounce) return this.cache.bounce;
      const { canvas, ctx } = this._makeCanvas(256, 256);

      // Metallic dark green-bronze housing
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(0, 0, 256, 256);

      // Concentric glowing spring cushion
      const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
      grad.addColorStop(0, '#a7f3d0');
      grad.addColorStop(0.35, '#10b981');
      grad.addColorStop(0.72, '#047857');
      grad.addColorStop(0.84, '#f59e0b');
      grad.addColorStop(1, '#78350f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(128, 128, 116, 0, Math.PI * 2);
      ctx.fill();

      // Upward chevron arrows in center
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      [102, 146].forEach(cy => {
        ctx.beginPath();
        ctx.moveTo(86, cy + 16);
        ctx.lineTo(128, cy - 22);
        ctx.lineTo(170, cy + 16);
        ctx.stroke();
      });

      // Corner brass bolts
      ctx.fillStyle = '#facc15';
      [[24, 24], [232, 24], [24, 232], [232, 232]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      });

      this.cache.bounce = this._toTex(canvas, 1, 1, true);
      return this.cache.bounce;
    },

    /* ------------------------------------------------------------------
       6. RUNIC MOVING PLATFORM TEXTURE
       ------------------------------------------------------------------ */
    getRunePlatformTexture() {
      if (this.cache.rune) return this.cache.rune;
      const { canvas, ctx } = this._makeCanvas(256, 256);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 236, 236);

      // Glowing cyan arcane circuit lines
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(32, 32, 192, 192);
      ctx.beginPath();
      ctx.arc(128, 128, 58, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(128, 32); ctx.lineTo(128, 224);
      ctx.moveTo(32, 128); ctx.lineTo(224, 128);
      ctx.stroke();

      this.cache.rune = this._toTex(canvas, 1, 1, true);
      return this.cache.rune;
    },

    /* ------------------------------------------------------------------
       7. EMBOSSED GOLD RELIC COIN TEXTURE (Color + Bump)
       ------------------------------------------------------------------ */
    getGoldCoinTextures() {
      if (this.cache.coin) return this.cache.coin;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);

      // Metallic gold radial gradient
      const grad = col.createRadialGradient(96, 92, 16, 128, 128, 128);
      grad.addColorStop(0, '#fef9c3');
      grad.addColorStop(0.45, '#facc15');
      grad.addColorStop(0.85, '#ca8a04');
      grad.addColorStop(1, '#854d0e');
      col.fillStyle = grad;
      col.fillRect(0, 0, 256, 256);

      bmp.fillStyle = '#808080';
      bmp.fillRect(0, 0, 256, 256);

      // Raised outer ring + beaded rim
      col.strokeStyle = '#fef08a';
      col.lineWidth = 10;
      col.beginPath();
      col.arc(128, 128, 114, 0, Math.PI * 2);
      col.stroke();

      bmp.strokeStyle = '#ffffff';
      bmp.lineWidth = 12;
      bmp.beginPath();
      bmp.arc(128, 128, 114, 0, Math.PI * 2);
      bmp.stroke();

      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const bx = 128 + Math.cos(a) * 98;
        const by = 128 + Math.sin(a) * 98;
        col.fillStyle = '#fef9c3';
        col.beginPath();
        col.arc(bx, by, 4.2, 0, Math.PI * 2);
        col.fill();
        bmp.fillStyle = '#f0f0f0';
        bmp.beginPath();
        bmp.arc(bx, by, 4.5, 0, Math.PI * 2);
        bmp.fill();
      }

      // Embossed Royal Crown emblem in the middle
      const drawCrown = (ctx, fill, stroke) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(78, 162);
        ctx.lineTo(72, 104);
        ctx.lineTo(104, 128);
        ctx.lineTo(128, 86);
        ctx.lineTo(152, 128);
        ctx.lineTo(184, 104);
        ctx.lineTo(178, 162);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(76, 168, 104, 14);
      };

      drawCrown(col, '#fef08a', '#92400e');
      drawCrown(bmp, '#ffffff', '#b0b0b0');

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.coin = res;
      return res;
    },

    /* ------------------------------------------------------------------
       8. ADVENTURER CHARACTER CANVAS TEXTURES (Fabric, Leather, Hat)
       ------------------------------------------------------------------ */
    getFabricTexture(baseHex = '#15803d', weaveHex = '#22c55e') {
      const key = `fab_${baseHex}`;
      if (this.cache[key]) return this.cache[key];
      const { canvas, ctx } = this._makeCanvas(128, 128);

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 128, 128);

      // Woven linen crosshatch pattern
      ctx.strokeStyle = weaveHex;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      for (let i = 0; i < 128; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 0); ctx.lineTo(i, 128);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i); ctx.lineTo(128, i);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Stitched seam accent
      ctx.strokeStyle = 'rgba(254,240,138,0.45)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, 116, 116);

      const tex = this._toTex(canvas, 2, 2, true);
      this.cache[key] = tex;
      return tex;
    },

    getLeatherTexture(baseHex = '#5c2d16') {
      const key = `leather_${baseHex}`;
      if (this.cache[key]) return this.cache[key];
      const { canvas, ctx } = this._makeCanvas(128, 128);
      const rng = this._rand(505 + baseHex.length);

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 128, 128);

      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,220,180,0.07)' : 'rgba(15,8,4,0.16)';
        ctx.beginPath();
        ctx.arc(rng() * 128, rng() * 128, 1.5 + rng() * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Saddle stitching
      ctx.strokeStyle = 'rgba(250,204,21,0.5)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, 112, 112);

      const tex = this._toTex(canvas, 1, 1, true);
      this.cache[key] = tex;
      return tex;
    },

    /* ------------------------------------------------------------------
       9. TITAN BASALT & GIANT HAND SKIN TEXTURE (Color + Bump)
       ------------------------------------------------------------------ */
    getTitanRockTextures() {
      if (this.cache.titan) return this.cache.titan;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(606);

      col.fillStyle = '#1e2430';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#9a9a9a';
      bmp.fillRect(0, 0, 256, 256);

      // Craggy ancient basalt plates
      for (let i = 0; i < 160; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const w = 8 + rng() * 26;
        const h = 6 + rng() * 22;
        const dark = rng() > 0.45;
        col.fillStyle = dark ? 'rgba(9,13,20,0.45)' : 'rgba(71,85,105,0.30)';
        col.fillRect(x, y, w, h);
        bmp.fillStyle = dark ? 'rgba(40,40,40,0.45)' : 'rgba(220,220,220,0.35)';
        bmp.fillRect(x, y, w, h);
      }

      // Glowing ancient amber/ember veins
      col.strokeStyle = 'rgba(249,115,22,0.72)';
      col.lineWidth = 3;
      bmp.strokeStyle = '#141414';
      bmp.lineWidth = 5;
      for (let v = 0; v < 7; v++) {
        let vx = rng() * 256;
        let vy = rng() * 256;
        col.beginPath();
        bmp.beginPath();
        col.moveTo(vx, vy);
        bmp.moveTo(vx, vy);
        for (let s = 0; s < 5; s++) {
          vx += (rng() - 0.5) * 52;
          vy += 12 + rng() * 28;
          col.lineTo(vx, vy);
          bmp.lineTo(vx, vy);
        }
        col.stroke();
        bmp.stroke();
      }

      const res = {
        map: this._toTex(colC, 2, 2, true),
        bumpMap: this._toTex(bmpC, 2, 2, false)
      };
      this.cache.titan = res;
      return res;
    },

    /* ------------------------------------------------------------------
       10. FORGED STEEL SPIKE & FALLING GRANITE BOULDER TEXTURES
       ------------------------------------------------------------------ */
    getSteelTexture() {
      if (this.cache.steel) return this.cache.steel;
      const { canvas, ctx } = this._makeCanvas(128, 128);
      const grad = ctx.createLinearGradient(0, 0, 128, 128);
      grad.addColorStop(0, '#e2e8f0');
      grad.addColorStop(0.45, '#64748b');
      grad.addColorStop(0.75, '#334155');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);

      // Brushed steel lines + red danger tip accent
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      for (let y = 0; y < 128; y += 3) {
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(128, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(220,38,38,0.65)';
      ctx.fillRect(0, 0, 128, 22);

      this.cache.steel = this._toTex(canvas, 1, 1, true);
      return this.cache.steel;
    },

    getBoulderTextures() {
      if (this.cache.boulder) return this.cache.boulder;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(707);

      col.fillStyle = '#475569';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#888888';
      bmp.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 320; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const r = 2 + rng() * 11;
        const bright = rng() > 0.5;
        col.fillStyle = bright ? 'rgba(148,163,184,0.25)' : 'rgba(15,23,42,0.32)';
        col.beginPath();
        col.arc(x, y, r, 0, Math.PI * 2);
        col.fill();
        bmp.fillStyle = bright ? 'rgba(230,230,230,0.35)' : 'rgba(25,25,25,0.40)';
        bmp.beginPath();
        bmp.arc(x, y, r, 0, Math.PI * 2);
        bmp.fill();
      }

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.boulder = res;
      return res;
    },

    /* ------------------------------------------------------------------
       11. SCULPTED 3D GIANT TITAN HAND (Walkable Palm + Articulated Fingers)
       Used in both Endless Tower & Endless Monster Chase!
       ------------------------------------------------------------------ */
    createGiantHandMesh(scale = 1.0) {
      const titanTex = this.getTitanRockTextures();
      const handMat = new THREE.MeshStandardMaterial({
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.14,
        color: 0x475569,
        roughness: 0.82,
        metalness: 0.15
      });
      const knuckleMat = new THREE.MeshStandardMaterial({
        map: titanTex.map,
        color: 0x334155,
        roughness: 0.88,
        metalness: 0.12
      });
      const runeCuffMat = new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        metalness: 0.72,
        roughness: 0.3
      });
      const clawMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.45,
        metalness: 0.35
      });

      const root = new THREE.Group();

      // Massive flat walkable stone palm (top surface at local y = 0.0 for precise collider!)
      const palmGeo = new THREE.BoxGeometry(2.6, 0.72, 2.9);
      const palm = new THREE.Mesh(palmGeo, handMat);
      palm.position.set(0, -0.36, 0);
      palm.castShadow = true;
      palm.receiveShadow = true;
      root.add(palm);

      // Glowing ancient rune inlay on top of palm (visual cue that it's a climbable surface!)
      const runePadGeo = new THREE.PlaneGeometry(1.75, 1.9);
      const runePadMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      });
      const runePad = new THREE.Mesh(runePadGeo, runePadMat);
      runePad.rotation.x = -Math.PI / 2;
      runePad.position.set(0, 0.015, 0);
      root.add(runePad);

      // Thick muscular stone wrist & forearm extending outward
      const wristGeo = new THREE.CylinderGeometry(0.85, 1.05, 3.6, 10);
      const wrist = new THREE.Mesh(wristGeo, handMat);
      wrist.rotation.z = Math.PI / 2;
      wrist.position.set(2.8, -0.52, 0);
      wrist.castShadow = true;
      root.add(wrist);

      // Ancient bronze wrist gauntlet cuff
      const cuffGeo = new THREE.CylinderGeometry(0.96, 1.0, 0.55, 12);
      const cuff = new THREE.Mesh(cuffGeo, runeCuffMat);
      cuff.rotation.z = Math.PI / 2;
      cuff.position.set(1.55, -0.48, 0);
      root.add(cuff);

      // 4 Articulated stone fingers extending inward/curled slightly for realism
      const fingers = [];
      for (let f = 0; f < 4; f++) {
        const fGroup = new THREE.Group();
        const fz = -1.05 + f * 0.70;
        fGroup.position.set(-1.25, -0.22, fz);

        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), knuckleMat);
        fGroup.add(knuckle);

        const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.44), handMat);
        seg1.position.set(-0.48, -0.04, 0);
        seg1.rotation.z = 0.14;
        seg1.castShadow = true;
        fGroup.add(seg1);

        const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.38), knuckleMat);
        seg2.position.set(-1.18, -0.22, 0);
        seg2.rotation.z = 0.36;
        fGroup.add(seg2);

        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), clawMat);
        claw.rotation.z = Math.PI * 0.65;
        claw.position.set(-1.58, -0.42, 0);
        fGroup.add(claw);

        root.add(fGroup);
        fingers.push(fGroup);
      }

      // Thick opposable stone thumb on side
      const thumbGroup = new THREE.Group();
      thumbGroup.position.set(0.1, -0.28, 1.48);
      const thumbSeg = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.52), handMat);
      thumbSeg.rotation.y = 0.55;
      thumbSeg.position.set(-0.4, -0.06, 0.32);
      thumbGroup.add(thumbSeg);
      root.add(thumbGroup);

      root.scale.setScalar(scale);
      root.userData.fingers = fingers;
      root.userData.runePad = runePad;
      return root;
    },

    /* ------------------------------------------------------------------
       12. EMBOSSED 3D GOLD COIN & FACETED CRYSTAL GEM BUILDERS
       ------------------------------------------------------------------ */
    createRealisticCoinMesh() {
      const coinTex = this.getGoldCoinTextures();
      const group = new THREE.Group();

      const faceMat = new THREE.MeshStandardMaterial({
        map: coinTex.map,
        bumpMap: coinTex.bumpMap,
        bumpScale: 0.06,
        metalness: 0.88,
        roughness: 0.22,
        emissive: 0x854d0e,
        emissiveIntensity: 0.28
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.94,
        roughness: 0.16
      });

      const bodyGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20);
      const body = new THREE.Mesh(bodyGeo, [edgeMat, faceMat, faceMat]);
      body.rotation.x = Math.PI / 2;
      body.castShadow = true;
      group.add(body);

      const rimGeo = new THREE.TorusGeometry(0.265, 0.028, 8, 20);
      const rim = new THREE.Mesh(rimGeo, edgeMat);
      group.add(rim);

      return group;
    },

    createRealisticGemMesh(colorHex = 0x10b981, emissiveHex = 0x047857) {
      const group = new THREE.Group();
      const outerGeo = new THREE.OctahedronGeometry(0.31, 0);
      const outerMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.35,
        transparent: true,
        opacity: 0.92
      });
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.scale.set(0.88, 1.25, 0.88);
      outer.castShadow = true;
      group.add(outer);

      const coreGeo = new THREE.OctahedronGeometry(0.15, 0);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.scale.set(0.85, 1.2, 0.85);
      group.add(core);

      return group;
    },

    /* ------------------------------------------------------------------
       13. CURVED BEVELED ARCHITECTURAL PLATFORM GEOMETRY (NO FLAT BOXES!)
       Builds a polar curved slab hugging the cylindrical tower wall with
       chiseled beveled outer rim & world-scaled UVs.
       ------------------------------------------------------------------ */
    createCurvedPlatformGeometry(innerR, outerR, height, arcAngle, segments = 12, bevel = 0.065) {
      const segs = Math.max(6, segments);
      const halfArc = arcAngle * 0.5;
      const halfH = height * 0.5;
      const b = Math.min(bevel, height * 0.28, (outerR - innerR) * 0.2);

      // 6-vertex cross-section loop around the radial-vertical slice (r, y)
      // Order goes clockwise around the slice when viewed from +t, so we emit clean faceted quads
      const profile = [
        [innerR, halfH],           // 0: inner top (embedded in tower wall)
        [outerR - b, halfH],       // 1: outer top bevel start
        [outerR, halfH - b],       // 2: outer upper edge
        [outerR, -halfH + b],      // 3: outer lower edge
        [outerR - b, -halfH],      // 4: outer bottom bevel end
        [innerR, -halfH]           // 5: inner bottom (embedded in tower wall)
      ];

      const positions = [];
      const uvs = [];
      const midR = (innerR + outerR) * 0.5;
      const arcLenTotal = midR * arcAngle;
      const radialLen = outerR - innerR;

      const pushTri = (p0, p1, p2, uv0, uv1, uv2) => {
        positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
        uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
      };

      const pushQuad = (a, bPt, c, d, uva, uvb, uvc, uvd) => {
        pushTri(a, bPt, c, uva, uvb, uvc);
        pushTri(a, c, d, uva, uvc, uvd);
      };

      const ptAt = (r, y, t) => [r * Math.cos(t), y, r * Math.sin(t)];

      // Extrude the 6 profile edges along the curved arc [-halfArc, +halfArc]
      const profCount = profile.length;
      for (let s = 0; s < segs; s++) {
        const u0 = s / segs;
        const u1 = (s + 1) / segs;
        const t0 = -halfArc + u0 * arcAngle;
        const t1 = -halfArc + u1 * arcAngle;

        for (let e = 0; e < profCount; e++) {
          const next = (e + 1) % profCount;
          const [rA, yA] = profile[e];
          const [rB, yB] = profile[next];

          const a = ptAt(rA, yA, t0);
          const bPt = ptAt(rA, yA, t1);
          const c = ptAt(rB, yB, t1);
          const d = ptAt(rB, yB, t0);

          const edgeLen = Math.hypot(rB - rA, yB - yA);
          const vScale = Math.max(0.25, edgeLen / 1.2);
          const uScale = Math.max(0.5, arcLenTotal / 2.2);

          // Winding check: for top edge (e=0: innerTop->outerTop), (bPt-a) is +t, (d-a) is +r => (+t)x(+r) = +Y!
          pushQuad(
            a, bPt, c, d,
            [u0 * uScale, 0],
            [u1 * uScale, 0],
            [u1 * uScale, vScale],
            [u0 * uScale, vScale]
          );
        }
      }

      // End caps at t = -halfArc (normal -t) and t = +halfArc (normal +t)
      const capTris = [
        [0, 1, 5],
        [1, 4, 5],
        [1, 2, 4],
        [2, 3, 4]
      ];
      const capUV = (idx) => {
        const [r, y] = profile[idx];
        return [(r - innerR) / Math.max(0.1, radialLen), (y + halfH) / Math.max(0.1, height)];
      };

      // Start cap (-halfArc, normal -t)
      for (let i = 0; i < capTris.length; i++) {
        const [i0, i1, i2] = capTris[i];
        const p0 = ptAt(profile[i0][0], profile[i0][1], -halfArc);
        const p1 = ptAt(profile[i1][0], profile[i1][1], -halfArc);
        const p2 = ptAt(profile[i2][0], profile[i2][1], -halfArc);
        // Check normal for (0->1 is +r, 0->5 is -Y): (+r)x(-Y) = -t (Wait: (+r)x(+Y) = +t, so (+r)x(-Y) = -t!)
        pushTri(p0, p1, p2, capUV(i0), capUV(i1), capUV(i2));
      }
      // End cap (+halfArc, normal +t -> reversed winding)
      for (let i = 0; i < capTris.length; i++) {
        const [i0, i1, i2] = capTris[i];
        const p0 = ptAt(profile[i0][0], profile[i0][1], halfArc);
        const p1 = ptAt(profile[i1][0], profile[i1][1], halfArc);
        const p2 = ptAt(profile[i2][0], profile[i2][1], halfArc);
        pushTri(p0, p2, p1, capUV(i0), capUV(i2), capUV(i1));
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    },

    /* ------------------------------------------------------------------
       14. COLOSSAL SIDE WIND-BREATHING GIANT (BESIDE THE TOWER)
       High-contrast chiseled stone giant face (angular brow, blazing eyes
       with slit pupils, sculpted nose, cheekbones, sweeping horns, roaring
       jaw with bright fangs) framed in 3/4 view beside the tower, with a
       dedicated mouth wind-cone blasting sideways across the platforms!
       ------------------------------------------------------------------ */
    createWindGiantMesh(scale = 1.0, side = 1) {
      // side = +1 => mounted on LEFT flank of tower blowing RIGHT
      // side = -1 => mounted on RIGHT flank of tower blowing LEFT
      const titanTex = this.getTitanRockTextures();
      const root = new THREE.Group();

      const faceRockMat = new THREE.MeshStandardMaterial({
        color: 0x64748b, // Lighter high-contrast carved granite so facial details read clearly!
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.16,
        roughness: 0.78,
        metalness: 0.12
      });
      const bodyRockMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.18,
        roughness: 0.86,
        metalness: 0.14
      });
      const darkCreviceMat = new THREE.MeshStandardMaterial({
        color: 0x090d16,
        roughness: 0.95,
        metalness: 0.08
      });
      const mossMat = new THREE.MeshStandardMaterial({
        color: 0x15803d,
        roughness: 0.90,
        metalness: 0.04
      });
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.45,
        metalness: 0.35
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.2,
        roughness: 0.12
      });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
      const mouthGlowMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 1.6,
        roughness: 0.2
      });
      const teethMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.35,
        metalness: 0.12
      });

      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      // Broad angular stone shoulders & upper chest beneath the head
      const chestGroup = new THREE.Group();
      bodyPivot.add(chestGroup);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 2.0), bodyRockMat);
      torso.position.set(0, -2.05, -0.35);
      torso.castShadow = true;
      chestGroup.add(torso);

      const chestCoreMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 1.2,
        roughness: 0.2
      });
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), chestCoreMat);
      chestCore.position.set(0, -1.65, 0.72);
      chestGroup.add(chestCore);

      [-1, 1].forEach((s) => {
        const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.02, 0), bodyRockMat);
        sh.scale.set(1.2, 0.85, 0.95);
        sh.position.set(s * 2.05, -0.85, -0.15);
        chestGroup.add(sh);

        const mossCap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 1.1), mossMat);
        mossCap.position.set(s * 2.05, -0.22, -0.15);
        mossCap.rotation.z = -s * 0.18;
        chestGroup.add(mossCap);
      });

      // ================================================================
      // SCULPTED CHISELED GIANT HEAD & CLEARLY RECOGNIZABLE FACE (+Z front)
      // ================================================================
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.95, 0.25);
      bodyPivot.add(headGroup);

      // Angular chiseled upper skull & face block (NOT a round sphere!)
      const upperFace = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.65, 1.85), faceRockMat);
      upperFace.position.set(0, 0.42, 0.05);
      upperFace.castShadow = true;
      headGroup.add(upperFace);

      // Crown ridge crest on top of head
      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.58, 1.55), bodyRockMat);
      crown.position.set(0, 1.38, -0.05);
      headGroup.add(crown);

      // Sweeping curved ancient stone horns framing silhouette
      [-1, 1].forEach((s) => {
        const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 6), hornMat);
        hornBase.position.set(s * 1.15, 1.52, 0.05);
        hornBase.rotation.z = -s * 0.52;
        hornBase.rotation.x = 0.18;
        headGroup.add(hornBase);

        const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.95, 6), hornMat);
        hornTip.position.set(s * 1.55, 0.72, -0.15);
        hornTip.rotation.z = -s * 0.92;
        headGroup.add(hornTip);

        // Chiseled temple armor plates
        const temple = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.25, 1.35), bodyRockMat);
        temple.position.set(s * 1.26, 0.35, -0.08);
        headGroup.add(temple);
      });

      // Deep recessed dark eye cavities + slanted angry eyebrows + blazing glowing eyes
      [-1, 1].forEach((s) => {
        // Dark eye cavity recess
        const socket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.36), darkCreviceMat);
        socket.position.set(s * 0.56, 0.44, 0.88);
        headGroup.add(socket);

        // Heavy angry slanted V-shaped brow ridge
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.52), bodyRockMat);
        brow.position.set(s * 0.58, 0.78, 1.02);
        brow.rotation.z = -s * 0.24; // Angled inward for fierce glare
        brow.rotation.x = 0.15;
        headGroup.add(brow);

        // Blazing bright cyan storm eye
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), eyeMat);
        eye.scale.set(1.25, 0.85, 0.65);
        eye.position.set(s * 0.56, 0.44, 1.02);
        headGroup.add(eye);

        // Sharp vertical slit pupil for intense gaze
        const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), pupilMat);
        pupil.position.set(s * 0.56, 0.44, 1.15);
        headGroup.add(pupil);
      });

      // Sculpted prominent stone nose bridge & flared nostrils
      const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.58), faceRockMat);
      noseBridge.position.set(0, 0.18, 1.05);
      noseBridge.rotation.x = -0.18;
      headGroup.add(noseBridge);

      const noseTip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.30, 0.46), faceRockMat);
      noseTip.position.set(0, -0.16, 1.15);
      headGroup.add(noseTip);

      [-1, 1].forEach((s) => {
        const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.12), darkCreviceMat);
        nostril.position.set(s * 0.20, -0.24, 1.34);
        headGroup.add(nostril);
      });

      // Prominent angular stone cheekbones (expand dramatically during inhale!)
      const leftCheek = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.66), faceRockMat);
      leftCheek.position.set(-0.98, -0.18, 0.78);
      leftCheek.rotation.y = -0.28;
      headGroup.add(leftCheek);

      const rightCheek = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.66), faceRockMat);
      rightCheek.position.set(0.98, -0.18, 0.78);
      rightCheek.rotation.y = 0.28;
      headGroup.add(rightCheek);

      // Dark roaring mouth cavern + glowing inner storm throat
      const mouthBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 0.65), darkCreviceMat);
      mouthBack.position.set(0, -0.64, 0.72);
      headGroup.add(mouthBack);

      const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), mouthGlowMat);
      mouthCavity.position.set(0, -0.62, 0.84);
      headGroup.add(mouthCavity);

      // Upper sharp stone fangs
      for (let t = -2; t <= 2; t++) {
        const h = (Math.abs(t) === 1) ? 0.34 : 0.24;
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.095, h, 5), teethMat);
        fang.rotation.x = Math.PI;
        fang.position.set(t * 0.26, -0.44 - h * 0.3, 1.12 - Math.abs(t) * 0.05);
        headGroup.add(fang);
      }

      // Articulated Heavy Lower Jaw + Carved Chin + Lower Fangs
      const jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.78, 0.25);

      const jawMain = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 1.38), faceRockMat);
      jawMain.position.set(0, -0.22, 0.48);
      jawGroup.add(jawMain);

      const chinPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.55), bodyRockMat);
      chinPlate.position.set(0, -0.48, 0.96);
      jawGroup.add(chinPlate);

      for (let t = -2; t <= 2; t++) {
        const h = (Math.abs(t) === 2) ? 0.30 : 0.22;
        const lfang = new THREE.Mesh(new THREE.ConeGeometry(0.09, h, 5), teethMat);
        lfang.position.set(t * 0.25, 0.10, 0.98 - Math.abs(t) * 0.05);
        jawGroup.add(lfang);
      }
      headGroup.add(jawGroup);

      // Volumetric 3D Wind Breath Cone & Intake Rings attached to mouth
      // Angled slightly sideways toward the tower (-side * 0.42) so face stays visible in 3/4 view while wind blasts the platforms!
      const breathGroup = new THREE.Group();
      breathGroup.position.set(0, -0.64, 1.25);
      breathGroup.rotation.y = side * 0.42;
      headGroup.add(breathGroup);

      const outerConeMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const innerConeMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      const outerCone = new THREE.Mesh(new THREE.ConeGeometry(1.85, 7.6, 14, 1, true), outerConeMat);
      outerCone.rotation.x = -Math.PI / 2;
      outerCone.position.set(0, 0, 3.8);
      breathGroup.add(outerCone);

      const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.98, 7.0, 12, 1, true), innerConeMat);
      innerCone.rotation.x = -Math.PI / 2;
      innerCone.position.set(0, 0, 3.5);
      breathGroup.add(innerCone);

      const breathRings = [];
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf0f9ff,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      for (let r = 0; r < 5; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42 + r * 0.24, 0.055, 6, 18), ringMat);
        ring.position.set(0, 0, 0.55 + r * 1.35);
        breathGroup.add(ring);
        breathRings.push(ring);
      }

      root.scale.setScalar(scale);
      root.userData = {
        bodyPivot,
        chestGroup,
        chestCoreMat,
        headGroup,
        jawGroup,
        leftCheek,
        rightCheek,
        eyeMat,
        mouthGlowMat,
        breathGroup,
        outerCone,
        innerCone,
        outerConeMat,
        innerConeMat,
        breathRings,
        ringMat
      };
      return root;
    }
  };

  global.ProceduralAssets = ProceduralAssets;
})(window);
