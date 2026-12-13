/* ==========================================================================
   PROCEDURAL HTML5 CANVAS PBR TEXTURE & ORGANIC 3D ASSET LIBRARY (V2)
   - High-detail 256/512 CanvasTexture diffuse + bump maps with mineral strata,
     weathered cracks, organic wood grain, glacial frost, hammered brass, and
     ancient basalt relief.
   - Sculpted organic 3D models (NO blocky boxes!):
     * Articulated multi-joint Giant Titan Hand (moving fingers & thumb)
     * Sculpted Wind-Breathing Side Colossus
     * Rock-Throwing Tower Gargoyle Monster (perched on wall crag)
     * Recessed Stone Cave Alcove & Ornate Treasure Chest (inside tower wall!)
     * Alchemical Potion Flasks (FPS 60s, HP Heal, 30s Trap Shield)
     * Dimensional Tower-to-Tower Portal Gate
     * High-altitude Swinging Pendulum Blade & Wall Flame Jet Nozzle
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
       1. REALISTIC CARVED STONE MASONRY (512x512 Diffuse + Deep Bump)
       ------------------------------------------------------------------ */
    getCarvedStoneTextures(themeKey = 'default', baseHex = '#64748b', mossHex = '#22c55e', hasMoss = true) {
      const key = `stone_v2_${themeKey}`;
      if (this.cache[key]) return this.cache[key];

      const S = 512;
      const { canvas: colC, ctx: col } = this._makeCanvas(S, S);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(S, S);
      const rng = this._rand(137 + themeKey.length * 41);

      // Deep dark mortar bed
      col.fillStyle = '#111827';
      col.fillRect(0, 0, S, S);
      bmp.fillStyle = '#141414';
      bmp.fillRect(0, 0, S, S);

      const rows = 5;
      const rowH = S / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 3;
        const offset = (r % 2) * 84 + (r % 3) * 18;
        for (let c = -1; c <= cols + 1; c++) {
          const x = c * 170 + offset + 4;
          const y = r * rowH + 4;
          const w = 162;
          const h = rowH - 8;

          const shade = (rng() - 0.5) * 32;
          col.save();
          // Rounded stone slab clip for realistic chiseled masonry corners
          col.beginPath();
          col.moveTo(x + 8, y);
          col.lineTo(x + w - 8, y);
          col.quadraticCurveTo(x + w, y, x + w, y + 8);
          col.lineTo(x + w, y + h - 8);
          col.quadraticCurveTo(x + w, y + h, x + w - 8, y + h);
          col.lineTo(x + 8, y + h);
          col.quadraticCurveTo(x, y + h, x, y + h - 8);
          col.lineTo(x, y + 8);
          col.quadraticCurveTo(x, y, x + 8, y);
          col.closePath();
          col.clip();

          col.fillStyle = baseHex;
          col.fillRect(x, y, w, h);

          // Layered mineral veining & weathered top-to-bottom light gradient
          const grad = col.createLinearGradient(x, y, x + w * 0.25, y + h);
          grad.addColorStop(0, `rgba(255,255,255,${0.18 + Math.max(0, shade / 150)})`);
          grad.addColorStop(0.42, `rgba(255,255,255,${0.03})`);
          grad.addColorStop(0.75, `rgba(0,0,0,${0.12 + Math.max(0, -shade / 150)})`);
          grad.addColorStop(1, 'rgba(0,0,0,0.34)');
          col.fillStyle = grad;
          col.fillRect(x, y, w, h);

          // Organic sedimentary mineral streaks
          for (let s = 0; s < 5; s++) {
            const sy = y + rng() * h;
            col.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.11)';
            col.lineWidth = 2 + rng() * 5;
            col.beginPath();
            col.moveTo(x, sy);
            col.bezierCurveTo(x + w * 0.35, sy + (rng() - 0.5) * 14, x + w * 0.65, sy + (rng() - 0.5) * 14, x + w, sy);
            col.stroke();
          }

          // Micro stone pits & speckles
          for (let g = 0; g < 65; g++) {
            const gx = x + 4 + rng() * (w - 8);
            const gy = y + 4 + rng() * (h - 8);
            const gr = 1 + rng() * 3.2;
            col.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.09)' : 'rgba(8,12,24,0.22)';
            col.beginPath();
            col.arc(gx, gy, gr, 0, Math.PI * 2);
            col.fill();
          }

          // Natural weathering fractures
          if (rng() < 0.48) {
            col.strokeStyle = 'rgba(10,15,28,0.42)';
            col.lineWidth = 1.6;
            col.beginPath();
            let cx = x + 16 + rng() * (w - 32);
            let cy = y + 8 + rng() * (h - 24);
            col.moveTo(cx, cy);
            for (let k = 0; k < 3; k++) {
              cx += (rng() - 0.5) * 28;
              cy += 6 + rng() * 14;
              col.lineTo(cx, cy);
            }
            col.stroke();
          }

          // Soft sculpted inner bevel highlight & rim shadow
          col.strokeStyle = 'rgba(255,255,255,0.20)';
          col.lineWidth = 3;
          col.strokeRect(x + 2, y + 2, w - 4, h - 4);
          col.restore();

          // Bump height map
          const bVal = Math.max(120, Math.min(235, Math.floor(182 + shade)));
          bmp.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
          bmp.fillRect(x + 4, y + 4, w - 8, h - 8);
          bmp.strokeStyle = '#555555';
          bmp.lineWidth = 5;
          bmp.strokeRect(x + 2, y + 2, w - 4, h - 4);
        }
      }

      // Organic moss & hanging lichen tendrils in mortar crevices
      if (hasMoss) {
        for (let m = 0; m < 75; m++) {
          const mx = rng() * S;
          const my = rng() * S;
          const mr = 5 + rng() * 18;
          const mg = col.createRadialGradient(mx, my, 1, mx, my, mr);
          mg.addColorStop(0, mossHex);
          mg.addColorStop(0.55, 'rgba(21,128,61,0.52)');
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
       2. CRACKED VOLCANIC STONE (Smashable Blocks)
       ------------------------------------------------------------------ */
    getCrackedBlockTextures() {
      if (this.cache.cracked) return this.cache.cracked;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(202);

      col.fillStyle = '#38271e';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#c8c8c8';
      bmp.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 480; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const r = 1.5 + rng() * 5;
        col.fillStyle = rng() > 0.5 ? 'rgba(255,215,170,0.09)' : 'rgba(12,7,4,0.28)';
        col.beginPath();
        col.arc(x, y, r, 0, Math.PI * 2);
        col.fill();
        bmp.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.22)';
        bmp.beginPath();
        bmp.arc(x, y, r, 0, Math.PI * 2);
        bmp.fill();
      }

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

      drawCrack(col, 'rgba(234,88,12,0.58)', 14);
      drawCrack(col, '#f97316', 6.5);
      drawCrack(col, '#fef08a', 2.5);
      drawCrack(bmp, '#101010', 10);

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.cracked = res;
      return res;
    },

    /* ------------------------------------------------------------------
       3. AGED OAK TIMBER PLANKS WITH WOOD KNOTS & IRON RIVETS
       ------------------------------------------------------------------ */
    getWoodPlankTextures() {
      if (this.cache.wood) return this.cache.wood;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(303);

      col.fillStyle = '#4a2610';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#808080';
      bmp.fillRect(0, 0, 256, 256);

      const planks = 4;
      const ph = 256 / planks;
      for (let p = 0; p < planks; p++) {
        const y = p * ph;
        const grad = col.createLinearGradient(0, y, 0, y + ph);
        grad.addColorStop(0, '#965627');
        grad.addColorStop(0.45, '#7c421a');
        grad.addColorStop(1, '#4c260d');
        col.fillStyle = grad;
        col.fillRect(0, y + 2, 256, ph - 4);

        // Natural wood knot swirl per plank
        const kx = 56 + rng() * 144;
        const ky = y + ph * 0.5;
        for (let kr = 12; kr >= 3; kr -= 3) {
          col.strokeStyle = 'rgba(38,16,4,0.34)';
          col.lineWidth = 1.5;
          col.beginPath();
          col.ellipse(kx, ky, kr * 1.9, kr * 0.72, 0.08, 0, Math.PI * 2);
          col.stroke();
        }

        for (let g = 0; g < 26; g++) {
          const gy = y + 4 + rng() * (ph - 8);
          col.strokeStyle = rng() > 0.4 ? 'rgba(42,20,6,0.30)' : 'rgba(254,215,170,0.13)';
          col.lineWidth = 1 + rng() * 1.6;
          col.beginPath();
          col.moveTo(0, gy);
          col.bezierCurveTo(85, gy + (rng() - 0.5) * 9, 170, gy + (rng() - 0.5) * 9, 256, gy);
          col.stroke();

          bmp.strokeStyle = rng() > 0.5 ? '#aeaeae' : '#525252';
          bmp.lineWidth = 1.5;
          bmp.beginPath();
          bmp.moveTo(0, gy);
          bmp.lineTo(256, gy);
          bmp.stroke();
        }

        col.fillStyle = '#220f04';
        col.fillRect(0, y, 256, 3);
        bmp.fillStyle = '#141414';
        bmp.fillRect(0, y, 256, 4);

        [18, 238].forEach(nx => {
          col.fillStyle = '#1e293b';
          col.beginPath();
          col.arc(nx, y + ph * 0.5, 4.6, 0, Math.PI * 2);
          col.fill();
          col.fillStyle = '#cbd5e1';
          col.beginPath();
          col.arc(nx - 1.2, y + ph * 0.5 - 1.2, 1.7, 0, Math.PI * 2);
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
       4. GLACIAL CRYSTALLINE ICE FLOOR (Refractive Veins & Frost)
       ------------------------------------------------------------------ */
    getIceTextures() {
      if (this.cache.ice) return this.cache.ice;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(404);

      const grad = col.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.38, '#7dd3fc');
      grad.addColorStop(0.75, '#0284c7');
      grad.addColorStop(1, '#bae6fd');
      col.fillStyle = grad;
      col.fillRect(0, 0, 256, 256);

      bmp.fillStyle = '#929292';
      bmp.fillRect(0, 0, 256, 256);

      // Glossy specular diagonal sheen
      col.save();
      col.fillStyle = 'rgba(255,255,255,0.26)';
      for (let i = -2; i < 6; i++) {
        col.beginPath();
        col.moveTo(i * 64, 0);
        col.lineTo(i * 64 + 24, 0);
        col.lineTo(i * 64 - 96, 256);
        col.lineTo(i * 64 - 120, 256);
        col.closePath();
        col.fill();
      }
      col.restore();

      // Trapped frost air bubbles & internal crystal fractures
      for (let b = 0; b < 45; b++) {
        col.fillStyle = 'rgba(255,255,255,0.34)';
        col.beginPath();
        col.arc(rng() * 256, rng() * 256, 1 + rng() * 3.5, 0, Math.PI * 2);
        col.fill();
      }
      for (let c = 0; c < 22; c++) {
        const x1 = rng() * 256;
        const y1 = rng() * 256;
        const x2 = x1 + (rng() - 0.5) * 95;
        const y2 = y1 + (rng() - 0.5) * 95;
        col.strokeStyle = 'rgba(240,249,255,0.62)';
        col.lineWidth = 1.4;
        col.beginPath();
        col.moveTo(x1, y1);
        col.lineTo(x2, y2);
        col.stroke();
        bmp.strokeStyle = '#484848';
        bmp.lineWidth = 1.8;
        bmp.beginPath();
        bmp.moveTo(x1, y1);
        bmp.lineTo(x2, y2);
        bmp.stroke();
      }

      col.strokeStyle = 'rgba(255,255,255,0.85)';
      col.lineWidth = 7;
      col.strokeRect(4, 4, 248, 248);

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.ice = res;
      return res;
    },

    /* ------------------------------------------------------------------
       5. SPRING / BOUNCE PAD & RUNIC MOVING TEXTURES
       ------------------------------------------------------------------ */
    getBouncePadTexture() {
      if (this.cache.bounce) return this.cache.bounce;
      const { canvas, ctx } = this._makeCanvas(256, 256);

      ctx.fillStyle = '#053b2c';
      ctx.fillRect(0, 0, 256, 256);

      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
      grad.addColorStop(0, '#d1fae5');
      grad.addColorStop(0.35, '#10b981');
      grad.addColorStop(0.72, '#047857');
      grad.addColorStop(0.84, '#d97706');
      grad.addColorStop(1, '#451a03');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(128, 128, 116, 0, Math.PI * 2);
      ctx.fill();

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

      ctx.fillStyle = '#facc15';
      [[24, 24], [232, 24], [24, 232], [232, 232]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      });

      this.cache.bounce = this._toTex(canvas, 1, 1, true);
      return this.cache.bounce;
    },

    getRunePlatformTexture() {
      if (this.cache.rune) return this.cache.rune;
      const { canvas, ctx } = this._makeCanvas(256, 256);

      ctx.fillStyle = '#0c1527';
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 236, 236);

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
       6. EMBOSSED GOLD RELIC COIN & FABRIC / LEATHER / CHEST TEXTURES
       ------------------------------------------------------------------ */
    getGoldCoinTextures() {
      if (this.cache.coin) return this.cache.coin;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);

      const grad = col.createRadialGradient(96, 92, 16, 128, 128, 128);
      grad.addColorStop(0, '#fef9c3');
      grad.addColorStop(0.45, '#facc15');
      grad.addColorStop(0.85, '#ca8a04');
      grad.addColorStop(1, '#854d0e');
      col.fillStyle = grad;
      col.fillRect(0, 0, 256, 256);

      bmp.fillStyle = '#808080';
      bmp.fillRect(0, 0, 256, 256);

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

    getFabricTexture(baseHex = '#15803d', weaveHex = '#22c55e') {
      const key = `fab_v2_${baseHex}`;
      if (this.cache[key]) return this.cache[key];
      const { canvas, ctx } = this._makeCanvas(128, 128);
      const rng = this._rand(511 + baseHex.length * 13);

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 128, 128);

      // Fine organic canvas cloth weave
      ctx.strokeStyle = weaveHex;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 128; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0); ctx.lineTo(i, 128);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i); ctx.lineTo(128, i);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(rng() * 128, rng() * 128, 2, 2);
      }

      const tex = this._toTex(canvas, 2, 2, true);
      this.cache[key] = tex;
      return tex;
    },

    getLeatherTexture(baseHex = '#5c2d16') {
      const key = `leather_v2_${baseHex}`;
      if (this.cache[key]) return this.cache[key];
      const { canvas, ctx } = this._makeCanvas(128, 128);
      const rng = this._rand(505 + baseHex.length);

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 128, 128);

      for (let i = 0; i < 320; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,220,180,0.08)' : 'rgba(15,8,4,0.18)';
        ctx.beginPath();
        ctx.arc(rng() * 128, rng() * 128, 1.2 + rng() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(250,204,21,0.42)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;
      ctx.strokeRect(8, 8, 112, 112);

      const tex = this._toTex(canvas, 1, 1, true);
      this.cache[key] = tex;
      return tex;
    },

    getTitanRockTextures() {
      if (this.cache.titan) return this.cache.titan;
      const { canvas: colC, ctx: col } = this._makeCanvas(256, 256);
      const { canvas: bmpC, ctx: bmp } = this._makeCanvas(256, 256);
      const rng = this._rand(606);

      col.fillStyle = '#252d3d';
      col.fillRect(0, 0, 256, 256);
      bmp.fillStyle = '#9a9a9a';
      bmp.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 220; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const r = 4 + rng() * 16;
        const dark = rng() > 0.45;
        col.fillStyle = dark ? 'rgba(9,13,20,0.42)' : 'rgba(100,116,139,0.28)';
        col.beginPath();
        col.ellipse(x, y, r * 1.4, r * 0.85, rng() * Math.PI, 0, Math.PI * 2);
        col.fill();
        bmp.fillStyle = dark ? 'rgba(38,38,38,0.45)' : 'rgba(225,225,225,0.38)';
        bmp.beginPath();
        bmp.ellipse(x, y, r * 1.4, r * 0.85, rng() * Math.PI, 0, Math.PI * 2);
        bmp.fill();
      }

      col.strokeStyle = 'rgba(249,115,22,0.68)';
      col.lineWidth = 2.6;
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

    getSteelTexture() {
      if (this.cache.steel) return this.cache.steel;
      const { canvas, ctx } = this._makeCanvas(128, 128);
      const grad = ctx.createLinearGradient(0, 0, 128, 128);
      grad.addColorStop(0, '#f1f5f9');
      grad.addColorStop(0.45, '#64748b');
      grad.addColorStop(0.75, '#334155');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      for (let y = 0; y < 128; y += 3) {
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(128, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(220,38,38,0.68)';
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

      for (let i = 0; i < 360; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const r = 2 + rng() * 12;
        const bright = rng() > 0.5;
        col.fillStyle = bright ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.36)';
        col.beginPath();
        col.arc(x, y, r, 0, Math.PI * 2);
        col.fill();
        bmp.fillStyle = bright ? 'rgba(235,235,235,0.38)' : 'rgba(22,22,22,0.44)';
        bmp.beginPath();
        bmp.arc(x, y, r, 0, Math.PI * 2);
        bmp.fill();
      }

      // Faint volcanic stress cracks
      col.strokeStyle = 'rgba(249,115,22,0.5)';
      col.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        col.beginPath();
        let x = rng() * 256;
        let y = rng() * 256;
        col.moveTo(x, y);
        for (let s = 0; s < 4; s++) {
          x += (rng() - 0.5) * 60;
          y += (rng() - 0.5) * 60;
          col.lineTo(x, y);
        }
        col.stroke();
      }

      const res = {
        map: this._toTex(colC, 1, 1, true),
        bumpMap: this._toTex(bmpC, 1, 1, false)
      };
      this.cache.boulder = res;
      return res;
    },

    /* ------------------------------------------------------------------
       7. ORGANIC SCULPTED 3D GIANT TITAN HAND (ARTICULATED MOVING FINGERS!)
       NO plain boxes — sculpted rounded stone palm + muscular wrist +
       4 multi-joint articulated fingers & opposable thumb that curl & flex!
       ------------------------------------------------------------------ */
    createGiantHandMesh(scale = 1.0) {
      const titanTex = this.getTitanRockTextures();
      const handMat = new THREE.MeshStandardMaterial({
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.16,
        color: 0x526072,
        roughness: 0.78,
        metalness: 0.16
      });
      const knuckleMat = new THREE.MeshStandardMaterial({
        map: titanTex.map,
        color: 0x3b485b,
        roughness: 0.84,
        metalness: 0.14
      });
      const runeCuffMat = new THREE.MeshStandardMaterial({
        color: 0xb45309,
        emissive: 0xd97706,
        emissiveIntensity: 0.58,
        metalness: 0.76,
        roughness: 0.28
      });
      const clawMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.36,
        metalness: 0.42
      });

      const root = new THREE.Group();

      // Organic sculpted Titan palm (top walkable deck flush at y = 0.0!)
      const palmCore = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.24, 0.58, 12), handMat);
      palmCore.scale.set(1.05, 1.0, 1.15);
      palmCore.position.set(0, -0.29, 0);
      palmCore.castShadow = true;
      palmCore.receiveShadow = true;
      root.add(palmCore);

      // Sculpted palm heel muscle & metacarpal ridge pads
      const heelPad = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8), knuckleMat);
      heelPad.scale.set(1.0, 0.42, 1.15);
      heelPad.position.set(0.65, -0.34, 0);
      root.add(heelPad);

      const knuckleRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 2.45, 10), knuckleMat);
      knuckleRidge.rotation.x = Math.PI / 2;
      knuckleRidge.position.set(-1.12, -0.28, 0);
      root.add(knuckleRidge);

      // Glowing carved rune circle inlaid on palm (visual cue: safe to stand!)
      const runePadMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide
      });
      const runeRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.92, 20), runePadMat);
      runeRing.rotation.x = -Math.PI / 2;
      runeRing.position.set(0, 0.015, 0);
      root.add(runeRing);

      // Muscular tapered stone forearm extending outward
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.18, 4.2, 14), handMat);
      wrist.rotation.z = Math.PI / 2;
      wrist.position.set(3.0, -0.44, 0);
      wrist.castShadow = true;
      root.add(wrist);

      // Layered armor forearm ridges
      for (let r = 0; r < 3; r++) {
        const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.92 + r * 0.08, 0.14, 7, 14), knuckleMat);
        ridge.rotation.y = Math.PI / 2;
        ridge.position.set(2.35 + r * 0.78, -0.44, 0);
        root.add(ridge);
      }

      // Ancient bronze runic wrist gauntlet cuff
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.56, 14), runeCuffMat);
      cuff.rotation.z = Math.PI / 2;
      cuff.position.set(1.58, -0.42, 0);
      root.add(cuff);

      // 4 Fully Articulated Organic Multi-Joint Fingers (base -> midJoint -> claw)
      const fingers = [];
      const fingerLengths = [0.88, 1.06, 1.02, 0.82];
      for (let f = 0; f < 4; f++) {
        const lenScale = fingerLengths[f];
        const fz = -1.02 + f * 0.68;

        const baseGroup = new THREE.Group();
        baseGroup.position.set(-1.18, -0.20, fz);

        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), knuckleMat);
        baseGroup.add(knuckle);

        // Proximal phalanx (tapered cylinder, organic!)
        const seg1Len = 0.82 * lenScale;
        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.25, seg1Len, 9), handMat);
        seg1.rotation.z = Math.PI / 2;
        seg1.position.set(-seg1Len * 0.5, 0, 0);
        seg1.castShadow = true;
        baseGroup.add(seg1);

        // Middle joint pivot (bends independently for lifelike curling!)
        const midGroup = new THREE.Group();
        midGroup.position.set(-seg1Len, 0, 0);

        const midKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.21, 9, 7), knuckleMat);
        midGroup.add(midKnuckle);

        const seg2Len = 0.68 * lenScale;
        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, seg2Len, 9), knuckleMat);
        seg2.rotation.z = Math.PI / 2;
        seg2.position.set(-seg2Len * 0.5, 0, 0);
        seg2.castShadow = true;
        midGroup.add(seg2);

        // Curved tapered obsidian claw tip
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 7), clawMat);
        claw.rotation.z = Math.PI * 0.58;
        claw.position.set(-seg2Len - 0.16, -0.05, 0);
        midGroup.add(claw);

        baseGroup.add(midGroup);
        root.add(baseGroup);

        fingers.push({ base: baseGroup, mid: midGroup, claw: claw, phase: f * 0.75 });
      }

      // Opposable Articulated Organic Thumb
      const thumbBase = new THREE.Group();
      thumbBase.position.set(0.18, -0.24, 1.38);
      thumbBase.rotation.y = 0.52;

      const thumbKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.30, 10, 8), knuckleMat);
      thumbBase.add(thumbKnuckle);

      const thumbSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.78, 9), handMat);
      thumbSeg1.rotation.z = Math.PI / 2;
      thumbSeg1.position.set(-0.39, 0, 0);
      thumbBase.add(thumbSeg1);

      const thumbMid = new THREE.Group();
      thumbMid.position.set(-0.78, 0, 0);
      const thumbSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.58, 9), knuckleMat);
      thumbSeg2.rotation.z = Math.PI / 2;
      thumbSeg2.position.set(-0.29, 0, 0);
      thumbMid.add(thumbSeg2);

      const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.38, 7), clawMat);
      thumbClaw.rotation.z = Math.PI * 0.58;
      thumbClaw.position.set(-0.68, -0.04, 0);
      thumbMid.add(thumbClaw);

      thumbBase.add(thumbMid);
      root.add(thumbBase);

      root.scale.setScalar(scale);
      root.userData.fingers = fingers;
      root.userData.thumb = { base: thumbBase, mid: thumbMid };
      root.userData.runePad = runeRing;
      root.userData.runePadMat = runePadMat;
      return root;
    },

    /* ------------------------------------------------------------------
       8. EMBOSSED 3D GOLD COIN & FACETED CRYSTAL GEM BUILDERS
       ------------------------------------------------------------------ */
    createRealisticCoinMesh() {
      const coinTex = this.getGoldCoinTextures();
      const group = new THREE.Group();

      const faceMat = new THREE.MeshStandardMaterial({
        map: coinTex.map,
        bumpMap: coinTex.bumpMap,
        bumpScale: 0.06,
        metalness: 0.88,
        roughness: 0.20,
        emissive: 0x854d0e,
        emissiveIntensity: 0.28
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.94,
        roughness: 0.14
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
        emissiveIntensity: 0.48,
        roughness: 0.10,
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
       9. CURVED BEVELED ARCHITECTURAL PLATFORM GEOMETRY
       ------------------------------------------------------------------ */
    createCurvedPlatformGeometry(innerR, outerR, height, arcAngle, segments = 12, bevel = 0.065) {
      const segs = Math.max(6, segments);
      const halfArc = arcAngle * 0.5;
      const halfH = height * 0.5;
      const b = Math.min(bevel, height * 0.28, (outerR - innerR) * 0.2);

      const profile = [
        [innerR, halfH],
        [outerR - b, halfH],
        [outerR, halfH - b],
        [outerR, -halfH + b],
        [outerR - b, -halfH],
        [innerR, -halfH]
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

          pushQuad(
            a, bPt, c, d,
            [u0 * uScale, 0],
            [u1 * uScale, 0],
            [u1 * uScale, vScale],
            [u0 * uScale, vScale]
          );
        }
      }

      const capTris = [[0, 1, 5], [1, 4, 5], [1, 2, 4], [2, 3, 4]];
      const capUV = (idx) => {
        const [r, y] = profile[idx];
        return [(r - innerR) / Math.max(0.1, radialLen), (y + halfH) / Math.max(0.1, height)];
      };

      for (let i = 0; i < capTris.length; i++) {
        const [i0, i1, i2] = capTris[i];
        pushTri(
          ptAt(profile[i0][0], profile[i0][1], -halfArc),
          ptAt(profile[i1][0], profile[i1][1], -halfArc),
          ptAt(profile[i2][0], profile[i2][1], -halfArc),
          capUV(i0), capUV(i1), capUV(i2)
        );
      }
      for (let i = 0; i < capTris.length; i++) {
        const [i0, i1, i2] = capTris[i];
        pushTri(
          ptAt(profile[i0][0], profile[i0][1], halfArc),
          ptAt(profile[i2][0], profile[i2][1], halfArc),
          ptAt(profile[i1][0], profile[i1][1], halfArc),
          capUV(i0), capUV(i2), capUV(i1)
        );
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    },

    /* ------------------------------------------------------------------
       10. ORGANIC SCULPTED WIND-BREATHING COLOSSUS (NO BLOCKY BOXES!)
       Sculpted basalt cranium, curved armored brow, blazing storm eyes,
       organic cheek muscles, curved segmented horns & roaring stone jaw!
       ------------------------------------------------------------------ */
    createWindGiantMesh(scale = 1.0, side = 1) {
      const titanTex = this.getTitanRockTextures();
      const root = new THREE.Group();

      const faceRockMat = new THREE.MeshStandardMaterial({
        color: 0x73849c,
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.16,
        roughness: 0.74,
        metalness: 0.14
      });
      const bodyRockMat = new THREE.MeshStandardMaterial({
        color: 0x3b485c,
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.18,
        roughness: 0.84,
        metalness: 0.16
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
        color: 0xcbd5e1,
        roughness: 0.38,
        metalness: 0.36
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.3,
        roughness: 0.12
      });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
      const mouthGlowMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 1.8,
        roughness: 0.2
      });
      const teethMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.32,
        metalness: 0.14
      });

      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      // Organic sculpted chest & muscular shoulders (tapered cylinders & dodecahedrons)
      const chestGroup = new THREE.Group();
      bodyPivot.add(chestGroup);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.26, 2.85, 12), bodyRockMat);
      torso.scale.set(1.12, 1.0, 0.76);
      torso.position.set(0, -2.05, -0.35);
      torso.castShadow = true;
      chestGroup.add(torso);

      // Sculpted pectoral stone armor ridges
      [-1, 1].forEach(s => {
        const pec = new THREE.Mesh(new THREE.DodecahedronGeometry(0.86, 1), faceRockMat);
        pec.scale.set(1.15, 0.72, 0.65);
        pec.position.set(s * 0.85, -1.45, 0.62);
        chestGroup.add(pec);
      });

      const chestCoreMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 1.4,
        roughness: 0.18
      });
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), chestCoreMat);
      chestCore.position.set(0, -1.55, 0.96);
      chestGroup.add(chestCore);

      [-1, 1].forEach((s) => {
        const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.06, 1), bodyRockMat);
        sh.scale.set(1.22, 0.88, 0.96);
        sh.position.set(s * 2.1, -0.82, -0.12);
        chestGroup.add(sh);

        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 7), hornMat);
        spike.position.set(s * 2.55, -0.18, -0.05);
        spike.rotation.z = -s * 0.55;
        chestGroup.add(spike);

        const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 6), mossMat);
        mossCap.scale.set(1.2, 0.28, 0.95);
        mossCap.position.set(s * 2.0, -0.12, -0.12);
        chestGroup.add(mossCap);
      });

      // Organic Neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.05, 0.85, 10), bodyRockMat);
      neck.position.set(0, -0.25, -0.08);
      bodyPivot.add(neck);

      // SCULPTED ORGANIC COLOSSUS HEAD
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.95, 0.25);
      bodyPivot.add(headGroup);

      // Sculpted cranium & cheekbone skull (faceted organic sphere + tapered upper face)
      const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(1.26, 1), faceRockMat);
      cranium.scale.set(1.02, 0.94, 0.92);
      cranium.position.set(0, 0.44, 0.0);
      cranium.castShadow = true;
      headGroup.add(cranium);

      // Central granite crown crest
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.85, 6), bodyRockMat);
      crown.scale.set(1.3, 1.0, 1.6);
      crown.position.set(0, 1.48, -0.05);
      headGroup.add(crown);

      // Multi-segment sweeping curved ancient horns
      [-1, 1].forEach((s) => {
        const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.0, 8), hornMat);
        h1.position.set(s * 1.12, 1.24, 0.02);
        h1.rotation.z = -s * 0.65;
        h1.rotation.x = 0.16;
        headGroup.add(h1);

        const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.12, 8), hornMat);
        h2.position.set(s * 1.68, 1.88, 0.24);
        h2.rotation.z = -s * 0.18;
        h2.rotation.x = 0.32;
        headGroup.add(h2);

        // Sculpted jagged stone ear-crest
        const earCrest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.88, 6), bodyRockMat);
        earCrest.position.set(s * 1.28, 0.36, -0.10);
        earCrest.rotation.z = -s * 1.15;
        headGroup.add(earCrest);
      });

      // Deep sculpted eye sockets + arched furious brows + glowing storm eyes
      [-1, 1].forEach((s) => {
        const socket = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), darkCreviceMat);
        socket.scale.set(1.05, 0.65, 0.55);
        socket.position.set(s * 0.54, 0.44, 0.88);
        headGroup.add(socket);

        const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.96, 8), bodyRockMat);
        brow.rotation.z = Math.PI / 2 - s * 0.28;
        brow.position.set(s * 0.56, 0.78, 0.98);
        headGroup.add(brow);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), eyeMat);
        eye.scale.set(1.24, 0.82, 0.65);
        eye.position.set(s * 0.54, 0.44, 1.02);
        headGroup.add(eye);

        const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), pupilMat);
        pupil.position.set(s * 0.54, 0.44, 1.16);
        headGroup.add(pupil);
      });

      // Sculpted organic stone nose bridge & flared nostrils
      const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.30, 0.82, 7), faceRockMat);
      noseBridge.position.set(0, 0.20, 1.08);
      noseBridge.rotation.x = -0.24;
      headGroup.add(noseBridge);

      [-1, 1].forEach((s) => {
        const flare = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), faceRockMat);
        flare.position.set(s * 0.22, -0.14, 1.12);
        headGroup.add(flare);
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), darkCreviceMat);
        nostril.position.set(s * 0.20, -0.22, 1.24);
        headGroup.add(nostril);
      });

      // Rounded organic puffing cheek muscles (expand dramatically on inhale!)
      const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.50, 10, 8), faceRockMat);
      leftCheek.scale.set(0.92, 0.84, 0.86);
      leftCheek.position.set(-0.92, -0.14, 0.72);
      headGroup.add(leftCheek);

      const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.50, 10, 8), faceRockMat);
      rightCheek.scale.set(0.92, 0.84, 0.86);
      rightCheek.position.set(0.92, -0.14, 0.72);
      headGroup.add(rightCheek);

      // Roaring throat cavern + inner storm vortex glow
      const mouthBack = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 8), darkCreviceMat);
      mouthBack.scale.set(1.12, 0.68, 0.72);
      mouthBack.position.set(0, -0.60, 0.68);
      headGroup.add(mouthBack);

      const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), mouthGlowMat);
      mouthCavity.position.set(0, -0.60, 0.82);
      headGroup.add(mouthCavity);

      for (let t = -2; t <= 2; t++) {
        const h = (Math.abs(t) === 1) ? 0.36 : 0.24;
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.095, h, 7), teethMat);
        fang.rotation.x = Math.PI;
        fang.position.set(t * 0.25, -0.42 - h * 0.28, 1.10 - Math.abs(t) * 0.06);
        headGroup.add(fang);
      }

      // Articulated Sculpted Lower Jaw (curved horseshoe torus-arc + chin crest!)
      const jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.76, 0.24);

      const jawArc = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.28, 8, 14, Math.PI), faceRockMat);
      jawArc.rotation.x = Math.PI / 2;
      jawArc.position.set(0, -0.22, 0.26);
      jawGroup.add(jawArc);

      const chin = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), bodyRockMat);
      chin.scale.set(1.15, 0.78, 0.86);
      chin.position.set(0, -0.40, 0.96);
      jawGroup.add(chin);

      for (let t = -2; t <= 2; t++) {
        const h = (Math.abs(t) === 2) ? 0.32 : 0.22;
        const lfang = new THREE.Mesh(new THREE.ConeGeometry(0.088, h, 7), teethMat);
        lfang.position.set(t * 0.24, 0.08, 0.96 - Math.abs(t) * 0.06);
        jawGroup.add(lfang);
      }
      headGroup.add(jawGroup);

      // Volumetric 3D Wind Breath Cone & Expanding Storm Rings
      const breathGroup = new THREE.Group();
      breathGroup.position.set(0, -0.62, 1.25);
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

      const outerCone = new THREE.Mesh(new THREE.ConeGeometry(1.85, 7.6, 16, 1, true), outerConeMat);
      outerCone.rotation.x = -Math.PI / 2;
      outerCone.position.set(0, 0, 3.8);
      breathGroup.add(outerCone);

      const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.98, 7.0, 14, 1, true), innerConeMat);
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
        bodyPivot, chestGroup, chestCoreMat, headGroup, jawGroup,
        leftCheek, rightCheek, eyeMat, mouthGlowMat, breathGroup,
        outerCone, innerCone, outerConeMat, innerConeMat, breathRings, ringMat
      };
      return root;
    },

    /* ------------------------------------------------------------------
       11. ROCK-THROWING TOWER MONSTER (GARGOYLE / CAVERN TROLL THROWER)
       Replaces plain falling rocks! Perched on a jagged wall ledge above
       the balcony, lifts a boulder overhead & hurls it downward!
       ------------------------------------------------------------------ */
    createRockThrowerMonsterMesh(boulderMat, scale = 1.0) {
      const titanTex = this.getTitanRockTextures();
      const root = new THREE.Group();

      const skinMat = new THREE.MeshStandardMaterial({
        map: titanTex.map,
        bumpMap: titanTex.bumpMap,
        bumpScale: 0.14,
        color: 0x4c3f54,
        roughness: 0.80,
        metalness: 0.14
      });
      const darkPlateMat = new THREE.MeshStandardMaterial({
        color: 0x261f2e,
        roughness: 0.86,
        metalness: 0.18
      });
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0xd6d3d1,
        roughness: 0.42,
        metalness: 0.22
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 2.2,
        roughness: 0.15
      });

      // Jagged rocky perch anchored into the tower wall
      const perch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), darkPlateMat);
      perch.scale.set(1.25, 0.55, 1.15);
      perch.position.set(-0.22, -0.32, 0);
      perch.receiveShadow = true;
      root.add(perch);

      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      // Hunched muscular monster legs gripping the rock ledge
      [-1, 1].forEach(s => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.65, 8), skinMat);
        leg.position.set(0.05, 0.22, s * 0.36);
        leg.rotation.z = 0.22;
        bodyPivot.add(leg);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 6), darkPlateMat);
        foot.scale.set(1.3, 0.65, 0.9);
        foot.position.set(0.18, 0.0, s * 0.36);
        bodyPivot.add(foot);
      });

      // Sculpted broad muscular torso (+X faces outward from tower wall!)
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.38, 1.05, 10), skinMat);
      torso.scale.set(0.85, 1.0, 1.15);
      torso.position.set(0.02, 0.88, 0);
      torso.rotation.z = -0.20;
      torso.castShadow = true;
      bodyPivot.add(torso);

      // Dorsal spine ridges along hunched back
      for (let sp = 0; sp < 3; sp++) {
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), darkPlateMat);
        dorsal.position.set(-0.36, 0.68 + sp * 0.30, 0);
        dorsal.rotation.z = 1.15;
        bodyPivot.add(dorsal);
      }

      // Sculpted Fierce Gargoyle/Troll Head looking down at player
      const headGroup = new THREE.Group();
      headGroup.position.set(0.32, 1.48, 0);
      bodyPivot.add(headGroup);

      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), skinMat);
      skull.scale.set(1.12, 0.94, 0.98);
      headGroup.add(skull);

      // Curved swept horns
      [-1, 1].forEach(s => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.56, 7), hornMat);
        horn.position.set(-0.08, 0.34, s * 0.26);
        horn.rotation.x = s * 0.58;
        horn.rotation.z = 0.45;
        headGroup.add(horn);

        // Glowing amber predator eyes
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), eyeMat);
        eye.position.set(0.34, 0.08, s * 0.16);
        headGroup.add(eye);
      });

      // Snarling jaw with tusks
      const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8), darkPlateMat);
      jaw.position.set(0.20, -0.22, 0);
      headGroup.add(jaw);
      [-1, 1].forEach(s => {
        const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 5), hornMat);
        tusk.position.set(0.36, -0.10, s * 0.14);
        tusk.rotation.z = -0.35;
        headGroup.add(tusk);
      });

      // Articulated Throwing Arms Pivot (raises both arms overhead to hurl boulder!)
      const armsPivot = new THREE.Group();
      armsPivot.position.set(0.12, 1.24, 0);
      bodyPivot.add(armsPivot);

      [-1, 1].forEach(s => {
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 7), darkPlateMat);
        shoulder.position.set(0, 0, s * 0.62);
        armsPivot.add(shoulder);

        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.68, 8), skinMat);
        upperArm.position.set(0.24, -0.22, s * 0.66);
        upperArm.rotation.z = 0.72;
        armsPivot.add(upperArm);

        const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.64, 8), darkPlateMat);
        foreArm.position.set(0.62, -0.36, s * 0.52);
        foreArm.rotation.z = 1.25;
        foreArm.rotation.y = -s * 0.35;
        armsPivot.add(foreArm);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 6), skinMat);
        hand.position.set(0.88, -0.36, s * 0.34);
        armsPivot.add(hand);
      });

      // Held boulder cradled between the monster's hands during WINDUP!
      const heldBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 1), boulderMat);
      heldBoulder.position.set(0.95, -0.34, 0);
      heldBoulder.visible = false;
      armsPivot.add(heldBoulder);

      root.scale.setScalar(scale);
      root.userData = { bodyPivot, headGroup, armsPivot, heldBoulder, eyeMat };
      return root;
    },

    /* ------------------------------------------------------------------
       12. RECESSED STONE CAVE ALCOVE & ORNATE TREASURE CHEST (INSIDE TOWER!)
       Carves a realistic dark cavern mouth with stone arch, stalactites,
       glowing treasure aura, and curved-lid brass chest INSIDE the tower!
       ------------------------------------------------------------------ */
    createCaveChestGroup(towerRadius) {
      const stoneTex = this.getCarvedStoneTextures('cave_arch', '#475569', '#16a34a', true);
      const woodTex = this.getWoodPlankTextures();

      const archRockMat = new THREE.MeshStandardMaterial({
        map: stoneTex.map,
        bumpMap: stoneTex.bumpMap,
        bumpScale: 0.16,
        color: 0x64748b,
        roughness: 0.88,
        metalness: 0.08
      });
      const caveVoidMat = new THREE.MeshBasicMaterial({
        color: 0x05070e,
        side: THREE.DoubleSide
      });
      const chestWoodMat = new THREE.MeshStandardMaterial({
        map: woodTex.map,
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.10,
        color: 0x9a5b25,
        roughness: 0.58,
        metalness: 0.12
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xa16207,
        emissiveIntensity: 0.42,
        metalness: 0.88,
        roughness: 0.22
      });
      const glowFloorMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.30,
        side: THREE.DoubleSide
      });

      const group = new THREE.Group();
      const wallR = towerRadius - 0.16;

      // 1. Dark recessed cavern interior alcove jutting smoothly INTO the tower wall
      const caveMouth = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 1.35, 16, 1, false, 0, Math.PI), caveVoidMat);
      caveMouth.rotation.z = Math.PI / 2;
      caveMouth.rotation.y = Math.PI / 2;
      caveMouth.position.set(wallR - 0.42, 0.58, 0);
      group.add(caveMouth);

      // Dark backing plane sealing the cave depth so it looks genuinely hollowed into the tower
      const caveBack = new THREE.Mesh(new THREE.CircleGeometry(0.96, 14, 0, Math.PI), caveVoidMat);
      caveBack.rotation.y = Math.PI / 2;
      caveBack.position.set(wallR - 0.14, 0.02, 0);
      group.add(caveBack);

      // Rocky cavern threshold floor protruding slightly to meet the balcony
      const caveFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.15, 0.18, 12), archRockMat);
      caveFloor.position.set(wallR - 0.08, -0.06, 0);
      caveFloor.receiveShadow = true;
      group.add(caveFloor);

      // 2. Sculpted organic jagged stone cave archway framing the hole
      const archCount = 9;
      for (let i = 0; i < archCount; i++) {
        const t = (i / (archCount - 1)) * Math.PI; // 0 (right pillar) to PI (left pillar)
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 2) * 0.08, 1), archRockMat);
        rock.scale.set(0.85, 1.05, 0.92);
        rock.position.set(
          wallR + 0.08 + Math.sin(t) * 0.12,
          0.16 + Math.sin(t) * 1.04,
          Math.cos(t) * 0.96
        );
        rock.rotation.set(i * 0.5, i * 0.8, i * 0.4);
        rock.castShadow = true;
        group.add(rock);
      }

      // Hanging cave stalactites inside the upper cavern arch
      [-0.45, -0.12, 0.24, 0.50].forEach((sz, idx) => {
        const len = 0.28 + (idx % 2) * 0.14;
        const stal = new THREE.Mesh(new THREE.ConeGeometry(0.085, len, 6), archRockMat);
        stal.rotation.x = Math.PI;
        stal.position.set(wallR + 0.06, 1.12 - len * 0.45, sz);
        group.add(stal);
      });

      // Warm golden shimmer pool on the cave floor inviting the player
      const auraPool = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16), glowFloorMat);
      auraPool.rotation.x = -Math.PI / 2;
      auraPool.position.set(wallR + 0.12, 0.045, 0);
      group.add(auraPool);

      // 3. Ornate Curved-Lid Treasure Chest seated right INSIDE the cave opening!
      const chestAnchor = new THREE.Group();
      chestAnchor.position.set(wallR + 0.08, 0.04, 0);
      chestAnchor.rotation.y = Math.PI / 2; // Chest front faces outward (+X in tower local)
      group.add(chestAnchor);

      // Sculpted base body
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.36, 0.48), chestWoodMat);
      base.position.set(0, 0.18, 0);
      base.castShadow = true;
      chestAnchor.add(base);

      // Forged gold corner straps & central lock plate
      [-0.28, 0.28].forEach(sx => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.51), goldTrimMat);
        strap.position.set(sx, 0.19, 0);
        chestAnchor.add(strap);
      });
      const lockPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8), goldTrimMat);
      lockPlate.rotation.x = Math.PI / 2;
      lockPlate.position.set(0, 0.32, 0.25);
      chestAnchor.add(lockPlate);

      // Gleaming gold pile visible inside once lid swings open
      const goldPile = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), goldTrimMat);
      goldPile.scale.set(1.1, 0.48, 0.72);
      goldPile.position.set(0, 0.32, 0);
      chestAnchor.add(goldPile);

      // Rounded Barrel Vault Lid (pivots open smoothly!)
      const lidGroup = new THREE.Group();
      lidGroup.position.set(0, 0.36, -0.24);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.76, 12, 1, false, 0, Math.PI), chestWoodMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.set(0, 0, 0.24);
      lidGroup.add(lid);

      [-0.28, 0.28].forEach(sx => {
        const lidBand = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 6, 12, Math.PI), goldTrimMat);
        lidBand.rotation.y = Math.PI / 2;
        lidBand.position.set(sx, 0, 0.24);
        lidGroup.add(lidBand);
      });
      chestAnchor.add(lidGroup);

      // Subtle warm cavern point light illuminating the cave mouth & chest
      const caveLight = new THREE.PointLight(0xfbbf24, 1.45, 5.5);
      caveLight.position.set(wallR + 0.35, 0.65, 0);
      group.add(caveLight);

      return { group, lidGroup, auraPool, caveLight };
    },

    /* ------------------------------------------------------------------
       13. ALCHEMICAL POTION FLASKS (FPS 60s, HP HEAL, 30s TRAP SHIELD)
       ------------------------------------------------------------------ */
    createPotionMesh(potionType = 'HP') {
      const group = new THREE.Group();

      let liquidColor = 0xef4444;
      let emissiveColor = 0xb91c1c;
      let ringColor = 0xfca5a5;
      if (potionType === 'FPS') {
        liquidColor = 0x06b6d4;
        emissiveColor = 0x0891b2;
        ringColor = 0x67e8f9;
      } else if (potionType === 'SHIELD') {
        liquidColor = 0xf59e0b;
        emissiveColor = 0xd97706;
        ringColor = 0xfef08a;
      }

      // Glowing elixir core liquid inside round alchemical flask
      const liquidMat = new THREE.MeshStandardMaterial({
        color: liquidColor,
        emissive: emissiveColor,
        emissiveIntensity: 1.25,
        roughness: 0.14,
        metalness: 0.22
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.06,
        metalness: 0.15,
        transparent: true,
        opacity: 0.42
      });
      const corkMat = new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.88
      });
      const collarMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.85,
        roughness: 0.22
      });

      // Bulbous potion body
      const liquid = new THREE.Mesh(
        potionType === 'SHIELD' ? new THREE.OctahedronGeometry(0.24, 1) : new THREE.SphereGeometry(0.24, 14, 12),
        liquidMat
      );
      group.add(liquid);

      const glassShell = new THREE.Mesh(new THREE.SphereGeometry(0.285, 14, 12), glassMat);
      group.add(glassShell);

      // Slim glass neck + brass rim + cork stopper
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 10), glassMat);
      neck.position.y = 0.30;
      group.add(neck);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.025, 6, 14), collarMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.24;
      group.add(collar);

      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.12, 10), corkMat);
      cork.position.y = 0.43;
      group.add(cork);

      // Magical orbiting halo ring so players recognize potions immediately from afar!
      const haloMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 6, 22), haloMat);
      halo.rotation.x = Math.PI * 0.35;
      group.add(halo);

      // Unique emblem topper for instant readability
      if (potionType === 'FPS') {
        const eyeIris = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 6, 16), haloMat);
        eyeIris.position.set(0, 0, 0.30);
        group.add(eyeIris);
      } else if (potionType === 'SHIELD') {
        const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.026, 6, 6), haloMat);
        shieldRing.rotation.y = Math.PI / 3;
        group.add(shieldRing);
      }

      group.userData = { halo, liquid, potionType };
      return group;
    },

    /* ------------------------------------------------------------------
       14. DIMENSIONAL TOWER-TO-TOWER PORTAL GATE
       ------------------------------------------------------------------ */
    createPortalGateMesh(primaryHex = 0x38bdf8, secondaryHex = 0xa855f7) {
      const stoneTex = this.getCarvedStoneTextures('portal_arch', '#334155', '#38bdf8', false);
      const stoneMat = new THREE.MeshStandardMaterial({
        map: stoneTex.map,
        bumpMap: stoneTex.bumpMap,
        bumpScale: 0.14,
        roughness: 0.68,
        metalness: 0.25
      });
      const runeMat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        emissive: primaryHex,
        emissiveIntensity: 1.8,
        roughness: 0.18
      });
      const vortexMat = new THREE.MeshBasicMaterial({
        color: secondaryHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      });

      const root = new THREE.Group();

      // Carved stone gateway ring
      const outerArch = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.22, 10, 24), stoneMat);
      outerArch.position.y = 1.24;
      outerArch.castShadow = true;
      root.add(outerArch);

      // Glowing inner rune frame
      const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.065, 8, 28), runeMat);
      runeRing.position.y = 1.24;
      root.add(runeRing);

      // Swirling dimensional energy vortex disc
      const vortexDisc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), vortexMat);
      vortexDisc.position.y = 1.24;
      root.add(vortexDisc);

      // Counter-rotating inner starburst ring
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 6, 6), coreMat);
      innerRing.position.y = 1.24;
      root.add(innerRing);

      // Sculpted stone pedestal base
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.28, 12), stoneMat);
      plinth.position.y = 0.14;
      root.add(plinth);

      // Floating orbiting rune crystals around the portal
      const shards = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), runeMat);
        sh.position.set(Math.cos(a) * 1.48, 1.24 + Math.sin(a) * 1.48, 0);
        root.add(sh);
        shards.push({ mesh: sh, baseAngle: a });
      }

      // Skyward beacon pillar so player sees the Portal from below!
      const beamMat = new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.92, 9.5, 12, 1, true), beamMat);
      beam.position.y = 5.4;
      root.add(beam);

      const portalLight = new THREE.PointLight(primaryHex, 2.6, 12);
      portalLight.position.set(0, 1.3, 0.6);
      root.add(portalLight);

      root.userData = { runeRing, innerRing, vortexDisc, shards, beam, portalLight };
      return root;
    },

    /* ------------------------------------------------------------------
       15. EXTRA HIGH-ALTITUDE TRAPS: SWINGING BLADE & WALL FLAME JET
       ------------------------------------------------------------------ */
    createSwingBladeMesh() {
      const steelTex = this.getSteelTexture();
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34 });
      const bladeMat = new THREE.MeshStandardMaterial({
        map: steelTex,
        metalness: 0.90,
        roughness: 0.18,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.22
      });

      const root = new THREE.Group();
      // Wall bracket mount overhead
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.95, 10), ironMat);
      mount.rotation.z = Math.PI / 2;
      mount.position.set(-0.35, 0, 0);
      root.add(mount);

      const hinge = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), ironMat);
      root.add(hinge);

      // Swinging pendulum arm pivot
      const swingPivot = new THREE.Group();
      root.add(swingPivot);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.05, 8), ironMat);
      rod.position.y = -1.02;
      swingPivot.add(rod);

      // Double-sided crescent axe blade
      const bladeHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.20, 10), ironMat);
      bladeHub.rotation.z = Math.PI / 2;
      bladeHub.position.y = -2.02;
      swingPivot.add(bladeHub);

      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 16, 1, false, 0, Math.PI), bladeMat);
      blade.rotation.z = Math.PI / 2;
      blade.rotation.x = Math.PI;
      blade.position.y = -2.02;
      blade.castShadow = true;
      swingPivot.add(blade);

      root.userData = { swingPivot };
      return root;
    },

    createFlameVentMesh() {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85, metalness: 0.25 });
      const emberMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.5,
        roughness: 0.3
      });

      const root = new THREE.Group();

      // Sculpted stone dragon/demon wall nozzle
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.48, 10), stoneMat);
      nozzle.rotation.z = Math.PI / 2;
      root.add(nozzle);

      const mouthRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 7, 14), emberMat);
      mouthRing.rotation.y = Math.PI / 2;
      mouthRing.position.x = 0.22;
      root.add(mouthRing);

      // Volumetric layered flame jet cones (scale X from 0 to 1 when firing!)
      const flameGroup = new THREE.Group();
      flameGroup.position.x = 0.24;
      root.add(flameGroup);

      const outerFlameMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const innerFlameMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.55, 10, 1, true), outerFlameMat);
      outerFlame.rotation.z = Math.PI / 2;
      outerFlame.position.x = 0.78;
      flameGroup.add(outerFlame);

      const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.20, 1.25, 8, 1, true), innerFlameMat);
      innerFlame.rotation.z = Math.PI / 2;
      innerFlame.position.x = 0.62;
      flameGroup.add(innerFlame);

      root.userData = { flameGroup, outerFlame, innerFlame, outerFlameMat, innerFlameMat, emberMat };
      return root;
    }
  };

  global.ProceduralAssets = ProceduralAssets;
})(window);
