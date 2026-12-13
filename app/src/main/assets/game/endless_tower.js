/* ==========================================================================
   ENDLESS TOWER CLIMB 3D — INFINITE STREAMING ENGINE & 5 NEW HAZARDS
   - Infinite procedural tower streaming & memory recycling
   - Seamless 5-Biome progression every 15 floors
   - 5 New Dangerous Traps & Interactive Mechanics:
     1. Lantai Licin (ICE) — low-friction crystalline ice slabs with icicles
     2. Duri Muncul & Tenggelam (POPUP_SPIKE) — animated iron grate spikes
     3. Batu Jatuh (FALLING_ROCK) — telegraphed falling granite boulders
     4. Angin Kencang (WIND_GUST) — visual wind streams pushing the player
     5. Tangan Raksasa Penghancur Tower (GIANT_HAND) — smashes a tower platform
        and holds its massive walkable stone palm across the gap!
   ========================================================================== */
(function (global) {
  'use strict';

  const STEP_Y = 1.95;
  const SEGMENT_HEIGHT = 32.0;

  const BIOMES = [
    { id: 1, name: 'Hutan Menara Zamrud', skyColor: 0x0f2e24, ambient: 0x6ee7b7, baseHex: '#5c6b73', mossHex: '#22c55e', hasMoss: true, wallC1: '#4d5d53', wallC2: '#38463e', mortar: '#1e2823', moteHex: 0xfef08a, windowHex: 0xfde047 },
    { id: 2, name: 'Menara Kristal Es', skyColor: 0x082f49, ambient: 0x7dd3fc, baseHex: '#387699', mossHex: '#bae6fd', hasMoss: false, wallC1: '#3b647d', wallC2: '#23455c', mortar: '#0f2333', moteHex: 0x7dd3fc, windowHex: 0x38bdf8 },
    { id: 3, name: 'Benteng Magma Purba', skyColor: 0x2b1008, ambient: 0xfdba74, baseHex: '#7c2d12', mossHex: '#f97316', hasMoss: false, wallC1: '#52291c', wallC2: '#3b1c14', mortar: '#1a0a06', moteHex: 0xfb923c, windowHex: 0xf97316 },
    { id: 4, name: 'Kuil Langit Emas', skyColor: 0x1e293b, ambient: 0xfef08a, baseHex: '#a16207', mossHex: '#facc15', hasMoss: false, wallC1: '#856028', wallC2: '#634418', mortar: '#362309', moteHex: 0xfde047, windowHex: 0xfef08a },
    { id: 5, name: 'Takhta Bayangan Abadi', skyColor: 0x1e1035, ambient: 0xd8b4fe, baseHex: '#581c87', mossHex: '#c084fc', hasMoss: false, wallC1: '#3c2557', wallC2: '#251538', mortar: '#12091c', moteHex: 0xd8b4fe, windowHex: 0xc084fc }
  ];

  const EndlessTower = {
    active: false,
    startBiomeIndex: 0,
    currentBiomeIndex: 0,
    highestFloor: 0,
    currentAngle: 0,
    segmentTopY: 0,
    towerSegments: [],
    popupSpikes: [],
    fallingRocks: [],
    windZones: [],
    giantHands: [],
    bestFloor: 1,
    bestScore: 0,
    materials: {},

    loadRecords() {
      try {
        this.bestFloor = parseInt(localStorage.getItem('tt3d_endless_best_floor') || '1', 10) || 1;
        this.bestScore = parseInt(localStorage.getItem('tt3d_endless_best_score') || '0', 10) || 0;
      } catch (e) {}
    },

    saveRecords(floor, score) {
      let updated = false;
      if (floor > this.bestFloor) {
        this.bestFloor = floor;
        updated = true;
      }
      if (score > this.bestScore) {
        this.bestScore = score;
        updated = true;
      }
      if (updated) {
        try {
          localStorage.setItem('tt3d_endless_best_floor', String(this.bestFloor));
          localStorage.setItem('tt3d_endless_best_score', String(this.bestScore));
        } catch (e) {}
      }
    },

    getBiomeForFloor(floor) {
      const idx = (this.startBiomeIndex + Math.floor(Math.max(0, floor - 1) / 15)) % BIOMES.length;
      return BIOMES[idx];
    },

    _buildSharedMaterials(biome) {
      const PA = global.ProceduralAssets;
      const stoneTex = PA.getCarvedStoneTextures(`b${biome.id}`, biome.baseHex, biome.mossHex, biome.hasMoss);
      const crackedTex = PA.getCrackedBlockTextures();
      const woodTex = PA.getWoodPlankTextures();
      const iceTex = PA.getIceTextures();
      const bounceTex = PA.getBouncePadTexture();
      const runeTex = PA.getRunePlatformTexture();
      const steelTex = PA.getSteelTexture();
      const boulderTex = PA.getBoulderTextures();

      return {
        stone: new THREE.MeshStandardMaterial({
          map: stoneTex.map,
          bumpMap: stoneTex.bumpMap,
          bumpScale: 0.08,
          roughness: 0.72,
          metalness: 0.08
        }),
        cracked: new THREE.MeshStandardMaterial({
          map: crackedTex.map,
          bumpMap: crackedTex.bumpMap,
          bumpScale: 0.12,
          roughness: 0.65,
          metalness: 0.12,
          emissive: 0x9a3412,
          emissiveIntensity: 0.35
        }),
        fragile: new THREE.MeshStandardMaterial({
          map: woodTex.map,
          bumpMap: woodTex.bumpMap,
          bumpScale: 0.09,
          roughness: 0.80,
          metalness: 0.06,
          transparent: true,
          opacity: 0.96
        }),
        ice: new THREE.MeshStandardMaterial({
          map: iceTex.map,
          bumpMap: iceTex.bumpMap,
          bumpScale: 0.04,
          roughness: 0.10,
          metalness: 0.22,
          emissive: 0x0284c7,
          emissiveIntensity: 0.22,
          transparent: true,
          opacity: 0.90
        }),
        bounce: new THREE.MeshStandardMaterial({
          map: bounceTex,
          roughness: 0.35,
          metalness: 0.25,
          emissive: 0x065f46,
          emissiveIntensity: 0.25
        }),
        moving: new THREE.MeshStandardMaterial({
          map: runeTex,
          roughness: 0.40,
          metalness: 0.32,
          emissive: 0x0369a1,
          emissiveIntensity: 0.35
        }),
        steel: new THREE.MeshStandardMaterial({
          map: steelTex,
          roughness: 0.28,
          metalness: 0.82
        }),
        boulder: new THREE.MeshStandardMaterial({
          map: boulderTex.map,
          bumpMap: boulderTex.bumpMap,
          bumpScale: 0.14,
          roughness: 0.90,
          metalness: 0.08
        })
      };
    },

    clear(scene, cleanupMesh) {
      this.towerSegments.forEach(s => { if (s.mesh) { scene.remove(s.mesh); cleanupMesh(s.mesh); } });
      this.popupSpikes.forEach(ps => { if (ps.group) { scene.remove(ps.group); cleanupMesh(ps.group); } });
      this.fallingRocks.forEach(fr => {
        if (fr.rockGroup) { scene.remove(fr.rockGroup); cleanupMesh(fr.rockGroup); }
        if (fr.warnGroup) { scene.remove(fr.warnGroup); cleanupMesh(fr.warnGroup); }
      });
      this.windZones.forEach(wz => {
        if (wz.group) { scene.remove(wz.group); cleanupMesh(wz.group); }
        if (wz.giantGroup) { scene.remove(wz.giantGroup); cleanupMesh(wz.giantGroup); }
      });
      this.giantHands.forEach(gh => {
        if (gh.handMesh) { scene.remove(gh.handMesh); cleanupMesh(gh.handMesh); }
        if (gh.warnMesh) { scene.remove(gh.warnMesh); cleanupMesh(gh.warnMesh); }
      });

      this.towerSegments = [];
      this.popupSpikes = [];
      this.fallingRocks = [];
      this.windZones = [];
      this.giantHands = [];
      this.highestFloor = 0;
      this.segmentTopY = 0;
      this.active = false;
    },

    init(startLevel, ctx) {
      this.loadRecords();
      this.active = true;
      this.startBiomeIndex = Math.max(0, ((startLevel && startLevel.id) ? startLevel.id - 1 : 0)) % BIOMES.length;
      this.currentBiomeIndex = this.startBiomeIndex;
      this.highestFloor = 0;
      this.currentAngle = 0;
      this.segmentTopY = 0;

      const biome = BIOMES[this.currentBiomeIndex];
      this.materials = this._buildSharedMaterials(biome);

      ctx.setSceneBackdrop('TOWER_CLIMB', biome.id);
      ctx.scene.fog = new THREE.FogExp2(biome.skyColor, 0.0068);
      if (ctx.hemiLight) ctx.hemiLight.color.set(biome.ambient);
      if (ctx.atmosphericMotes && ctx.atmosphericMotes.material) {
        ctx.atmosphericMotes.material.color.setHex(biome.moteHex);
      }

      // Base foundation stone plinth
      const baseTex = global.ProceduralAssets.getCarvedStoneTextures('base_plinth', '#334155', '#15803d', true);
      baseTex.map.repeat.set(4, 2);
      const baseGeo = new THREE.CylinderGeometry(ctx.towerRadius + 2.8, ctx.towerRadius + 3.4, 2.2, 36);
      const baseMat = new THREE.MeshStandardMaterial({
        map: baseTex.map,
        bumpMap: baseTex.bumpMap,
        bumpScale: 0.08,
        roughness: 0.85,
        metalness: 0.1
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -1.1;
      baseMesh.receiveShadow = true;
      ctx.scene.add(baseMesh);
      ctx.towerExtras.push(baseMesh);

      const rimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5, metalness: 0.55 });
      const baseRim = new THREE.Mesh(new THREE.TorusGeometry(ctx.towerRadius + 2.82, 0.16, 8, 36), rimMat);
      baseRim.rotation.x = Math.PI / 2;
      ctx.scene.add(baseRim);
      ctx.towerExtras.push(baseRim);

      // Floor 1: Safe Entrance Platform
      ctx.addPlatform({
        id: 0,
        floor: 1,
        angle: 0,
        y: 0,
        arcWidth: 1.45,
        type: 'STONE',
        material: this.materials.stone,
        isCheckpoint: true
      });
      this.highestFloor = 1;

      // Stream initial tower segments & first 22 floors
      this._ensureTowerSegments(48, ctx);
      for (let f = 2; f <= 22; f++) {
        this._generateFloor(f, ctx);
      }
    },

    _ensureTowerSegments(targetY, ctx) {
      while (this.segmentTopY < targetY) {
        const segBottomY = this.segmentTopY;
        const floorApprox = Math.max(1, Math.floor(segBottomY / STEP_Y) + 1);
        const biome = this.getBiomeForFloor(floorApprox);

        const segGroup = new THREE.Group();
        const wallTex = ctx.createStoneTexture(biome.wallC1, biome.wallC2, biome.mortar, biome.hasMoss);
        wallTex.repeat.set(8, 12);
        const wallBump = ctx.createStoneBumpMap();
        wallBump.repeat.set(8, 12);

        const wallGeo = new THREE.CylinderGeometry(ctx.towerRadius - 0.2, ctx.towerRadius - 0.2, SEGMENT_HEIGHT, 36, 4, true);
        const wallMat = new THREE.MeshStandardMaterial({
          map: wallTex,
          bumpMap: wallBump,
          bumpScale: 0.10,
          roughness: 0.78,
          metalness: 0.08,
          side: THREE.DoubleSide
        });
        const wallMesh = new THREE.Mesh(wallGeo, wallMat);
        wallMesh.position.y = segBottomY + SEGMENT_HEIGHT / 2;
        wallMesh.receiveShadow = true;
        segGroup.add(wallMesh);

        // Cornice stone rings & glowing arched windows
        const corniceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.22 });
        const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
        const winGlowMat = new THREE.MeshBasicMaterial({ color: biome.windowHex });

        for (let localY = 6.0; localY < SEGMENT_HEIGHT; localY += 10.5) {
          const cy = segBottomY + localY;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(ctx.towerRadius - 0.14, 0.15, 6, 32), corniceMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = cy;
          segGroup.add(ring);

          for (let w = 0; w < 3; w++) {
            const wa = (w / 3) * Math.PI * 2 + cy * 0.17;
            const wg = new THREE.Group();
            const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.78), winFrameMat);
            frame.position.set(ctx.towerRadius - 0.16, cy + 3.4, 0);
            wg.add(frame);
            const pane = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.05, 0.50), winGlowMat);
            pane.position.set(ctx.towerRadius - 0.14, cy + 3.4, 0);
            wg.add(pane);
            wg.rotation.y = -wa;
            segGroup.add(wg);
          }
        }

        // Drifting clouds in HIGH graphics mode
        if (ctx.getGraphicsQuality() === 'HIGH') {
          const cloudMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.16 });
          for (let c = 0; c < 2; c++) {
            const cg = new THREE.Group();
            const ca = Math.random() * Math.PI * 2;
            const cr = ctx.towerRadius + 16 + c * 5;
            const cy = segBottomY + 8 + c * 15;
            for (let p = 0; p < 3; p++) {
              const puff = new THREE.Mesh(new THREE.SphereGeometry(2.1 + (p === 1 ? 0.8 : 0), 7, 5), cloudMat);
              puff.scale.set(1.6, 0.5, 1.0);
              puff.position.set((p - 1) * 2.0, p === 1 ? 0.35 : 0, 0);
              cg.add(puff);
            }
            cg.position.set(Math.cos(ca) * cr, cy, Math.sin(ca) * cr);
            cg.lookAt(0, cy, 0);
            cg.userData.isTowerCloud = true;
            cg.userData.orbitAngle = ca;
            cg.userData.orbitRadius = cr;
            cg.userData.orbitSpeed = 0.02 + c * 0.01;
            ctx.scene.add(cg);
            ctx.towerExtras.push(cg);
          }
        }

        ctx.scene.add(segGroup);
        this.towerSegments.push({ mesh: segGroup, topY: segBottomY + SEGMENT_HEIGHT, bottomY: segBottomY });
        this.segmentTopY += SEGMENT_HEIGHT;
      }
    },

    _generateFloor(floorNum, ctx) {
      const f = floorNum - 1; // 1-based index above floor 0
      const floorY = f * STEP_Y;
      const biome = this.getBiomeForFloor(floorNum);
      const mats = this._buildSharedMaterials(biome);
      const difficulty = Math.min(1.0, floorNum / 65.0);

      // Step angle counter-clockwise/clockwise right-hand spiral
      const angleStep = 0.43 + (Math.random() * 0.18 - 0.06) * (1 + difficulty * 0.22);
      this.currentAngle -= angleStep;

      let type = 'STONE';
      let mat = mats.stone;

      // Guaranteed checkpoints every 8 floors
      const isCheckpointFloor = (floorNum > 1 && floorNum % 8 === 0);
      // Guaranteed early showcases of all 5 new mechanics so player immediately experiences them!
      const isGiantHandFloor = (floorNum === 11) || (floorNum > 16 && floorNum % 13 === 0 && !isCheckpointFloor);
      const isIceShowcase = (floorNum === 4);
      const isPopupSpikeShowcase = (floorNum === 5);
      const isWindShowcase = (floorNum === 6);
      const isFallingRockShowcase = (floorNum === 7);

      const rand = Math.random();
      if (isCheckpointFloor) {
        type = 'CHECKPOINT';
        mat = mats.stone;
      } else if (isGiantHandFloor) {
        type = 'STONE';
        mat = mats.stone;
      } else if (isIceShowcase || (floorNum > 10 && rand < 0.15 + difficulty * 0.08)) {
        type = 'ICE';
        mat = mats.ice;
      } else if (!isPopupSpikeShowcase && !isFallingRockShowcase && !isWindShowcase) {
        if (rand < 0.30 && floorNum > 3) {
          type = 'FRAGILE';
          mat = mats.fragile;
        } else if (rand < 0.44 && floorNum > 3) {
          type = 'CRACKED';
          mat = mats.cracked;
        } else if (rand < 0.58 && floorNum > 4) {
          type = 'MOVING';
          mat = mats.moving;
        } else if (rand < 0.70 && floorNum > 2) {
          type = 'BOUNCE';
          mat = mats.bounce;
        }
      }

      let arcWidth = 0.64;
      if (type === 'BOUNCE') arcWidth = 0.46;
      else if (type === 'CHECKPOINT') arcWidth = 1.0;
      else if (type === 'ICE') arcWidth = 0.76; // Slightly wider so gliding feels fun & fair
      else if (isGiantHandFloor) arcWidth = 0.85;
      else if (difficulty > 0.45 && Math.random() < 0.35) arcWidth = 0.50;

      const platObj = ctx.addPlatform({
        id: floorNum,
        floor: floorNum,
        angle: this.currentAngle,
        y: floorY,
        arcWidth: arcWidth,
        type: type,
        material: mat,
        moveSpeed: type === 'MOVING' ? (0.65 + Math.random() * 0.55 * (1 + difficulty * 0.4)) : 0,
        moveRange: 0.45,
        isCheckpoint: isCheckpointFloor
      });

      // Platform architectural detailing & supports are built directly inside ctx.addPlatform()
      if (type === 'CHECKPOINT') {
        ctx.addCheckpointAltar(this.currentAngle, floorY + 0.3, floorNum);
      }

      // Treasure chest every 10 floors
      const isChestFloor = (floorNum % 10 === 0 && !isCheckpointFloor && !isGiantHandFloor);
      if (isChestFloor) {
        ctx.addChest(this.currentAngle, floorY + 0.35);
      }

      // ---------------------------------------------------------------
      // SPAWN THE 5 NEW HAZARDS + CLASSIC TRAPS
      // ---------------------------------------------------------------
      let hasLocalHazard = false;

      // 1. GIANT TITAN HAND SMASHER (Smashes platform & becomes walkable bridge!)
      if (isGiantHandFloor && platObj) {
        this._addGiantHand(platObj, floorY, this.currentAngle, ctx);
        hasLocalHazard = true;
      }

      // 2. POP-UP RETRACTABLE SPIKES (Duri Muncul & Tenggelam)
      if (!hasLocalHazard && !isCheckpointFloor && !isChestFloor && (type === 'STONE' || type === 'ICE') &&
          (isPopupSpikeShowcase || (floorNum > 5 && Math.random() < 0.22 + difficulty * 0.10))) {
        const offset = Math.random() < 0.5 ? 0.14 : -0.14;
        this._addPopupSpike(this.currentAngle + offset, floorY + 0.17, mats.steel, ctx);
        hasLocalHazard = true;
      }

      // 3. FALLING ROCK HAZARD (Batu Jatuh dari Atas)
      if (!hasLocalHazard && !isCheckpointFloor && !isChestFloor &&
          (isFallingRockShowcase || (floorNum > 8 && Math.random() < 0.14 + difficulty * 0.08))) {
        this._addFallingRockSpawner(this.currentAngle, floorY + 0.17, mats.boulder, ctx);
        hasLocalHazard = true;
      }

      // 4. COLOSSAL WIND-BREATHING GIANT BESIDE TOWER (Kanan / Kiri Menara — muncul lalu menghilang!)
      const isWindGiantFloor = !isCheckpointFloor && !isGiantHandFloor && (isWindShowcase || (floorNum > 6 && (floorNum - 6) % 11 === 0));
      if (isWindGiantFloor) {
        const side = (this.windZones.length % 2 === 0) ? 1 : -1; // +1 = Sisi Kiri Menara (tiup ke kanan), -1 = Sisi Kanan Menara (tiup ke kiri)
        this._addWindZone(floorY + 0.85, this.currentAngle, side, 1.95 + difficulty * 0.85, ctx);
      }

      // Classic patrol trap occasionally on high stone floors
      if (!hasLocalHazard && !isCheckpointFloor && !isChestFloor && type === 'STONE' && floorNum > 6 && Math.random() < 0.14 + difficulty * 0.08) {
        ctx.addPatrolTrap(this.currentAngle, floorY + 0.45, 0.35, 1.3 + difficulty * 0.4);
        hasLocalHazard = true;
      }

      // Coins & Gems on safe spots
      if (!isChestFloor && type !== 'CRACKED' && type !== 'FRAGILE' && Math.random() < 0.76) {
        const coinAngle = this.currentAngle + (hasLocalHazard ? -0.14 : 0);
        if (Math.random() < 0.28) {
          ctx.addGem(coinAngle, floorY + 0.72);
        } else {
          ctx.addCoin(coinAngle, floorY + 0.65);
        }
      }

      if (floorNum % 4 === 0) {
        ctx.addTorch(this.currentAngle + 0.52, floorY + 1.2);
      }

      this.highestFloor = floorNum;
    },

    _decorateIcePlatform(platObj, towerRadius) {
      const radius = towerRadius + 0.25;
      const icicleMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25,
        roughness: 0.12,
        transparent: true,
        opacity: 0.85
      });
      for (let i = -1; i <= 1; i++) {
        const len = 0.42 + (i === 0 ? 0.22 : 0);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, len, 5), icicleMat);
        cone.rotation.x = Math.PI;
        cone.position.set(radius + 0.35, platObj.y - 0.18 - len / 2, i * 0.85);
        platObj.mesh.add(cone);
      }
    },

    _decorateBouncePlatform(platObj, towerRadius) {
      const radius = towerRadius + 0.25;
      const coilMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.22 });
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 6, 16), coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(radius, platObj.y + 0.19, 0);
      platObj.mesh.add(coil);
    },

    /* ------------------------------------------------------------------
       HAZARD 2: DURI MUNCUL & TENGGELAM (POP-UP RETRACTABLE SPIKES)
       ------------------------------------------------------------------ */
    _addPopupSpike(angle, topY, steelMat, ctx) {
      const radius = ctx.towerRadius + 0.6;
      const group = new THREE.Group();

      // Recessed dark iron grate base flush on platform
      const grateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.7 });
      const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.07, 10), grateMat);
      grate.position.set(radius, topY + 0.02, 0);
      group.add(grate);

      // Warning indicator ring on grate
      const warnMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.25 });
      const warnRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 16), warnMat);
      warnRing.rotation.x = Math.PI / 2;
      warnRing.position.set(radius, topY + 0.06, 0);
      group.add(warnRing);

      // Cluster of 3 sharp forged steel spikes that slide up and down smoothly
      const spikePivot = new THREE.Group();
      spikePivot.position.set(radius, topY - 0.38, 0);
      const offsets = [[0, 0], [0.11, 0.09], [-0.11, -0.09]];
      offsets.forEach(([ox, oz]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.48, 6), steelMat);
        cone.position.set(ox, 0.24, oz);
        spikePivot.add(cone);
      });
      group.add(spikePivot);

      group.rotation.y = -angle;
      ctx.scene.add(group);

      this.popupSpikes.push({
        id: 'popup_' + this.popupSpikes.length,
        type: 'POPUP_SPIKE',
        angle: angle,
        y: topY,
        group: group,
        spikePivot: spikePivot,
        warnMat: warnMat,
        timer: Math.random() * 3.5,
        cycleLength: 4.2,
        extendRatio: 0,
        cooldown: 0
      });
    },

    /* ------------------------------------------------------------------
       HAZARD 3: BATU JATUH (FALLING GRANITE BOULDER)
       ------------------------------------------------------------------ */
    _addFallingRockSpawner(angle, floorTopY, boulderMat, ctx) {
      const radius = ctx.towerRadius + 0.6;

      // Ground target warning reticle
      const warnGroup = new THREE.Group();
      const warnMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
      const warnDisc = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.48, 16), warnMat);
      warnDisc.rotation.x = -Math.PI / 2;
      warnDisc.position.set(radius, floorTopY + 0.04, 0);
      warnGroup.add(warnDisc);
      warnGroup.rotation.y = -angle;
      ctx.scene.add(warnGroup);

      // Rugged granite boulder mesh
      const rockGroup = new THREE.Group();
      const rockMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), boulderMat);
      rockMesh.castShadow = true;
      rockMesh.position.set(radius, floorTopY + 9.0, 0);
      rockGroup.add(rockMesh);
      rockGroup.rotation.y = -angle;
      rockGroup.visible = false;
      ctx.scene.add(rockGroup);

      this.fallingRocks.push({
        id: 'frock_' + this.fallingRocks.length,
        type: 'FALLING_ROCK',
        angle: angle,
        targetY: floorTopY,
        rockY: floorTopY + 9.0,
        vy: 0,
        state: 'IDLE', // 'IDLE' | 'WARNING' | 'FALLING'
        timer: 1.5 + Math.random() * 2.0,
        rockGroup: rockGroup,
        rockMesh: rockMesh,
        warnGroup: warnGroup,
        warnMat: warnMat,
        cooldown: 0
      });
    },

    /* ------------------------------------------------------------------
       HAZARD 4: RAKSASA PENGHEMBUS ANGIN DI SAMPING KANAN / KIRI TOWER
       Muncul di samping menara (tidak menghalangi pijakan), menampilkan
       wajah penuh dalam sudut 3/4 ke kamera, menghembuskan badai angin,
       lalu mundur dan menghilang sepenuhnya!
       ------------------------------------------------------------------ */
    _addWindZone(y, centerAngle, side, strength, ctx) {
      // side = +1 => Giant on LEFT flank of tower, blows wind RIGHT (dir = -1)
      // side = -1 => Giant on RIGHT flank of tower, blows wind LEFT (dir = +1)
      const dir = -side;

      // 1. Flowing curved wind ribbons sweeping across the obstacle band
      const group = new THREE.Group();
      const streaks = [];
      const streakMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      for (let i = 0; i < 14; i++) {
        const a = centerAngle + ((i / 14) - 0.5) * Math.PI * 1.4;
        const sg = new THREE.Group();
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08 + (i % 2) * 0.04, 1.8 + (i % 3) * 0.55), streakMat);
        ribbon.position.set(ctx.towerRadius + 0.72 + (i % 3) * 0.38, y + ((i % 5) - 2) * 0.42, 0);
        sg.add(ribbon);
        sg.rotation.y = -a;
        group.add(sg);
        streaks.push({ sg: sg, angle: a });
      }
      ctx.scene.add(group);

      // 2. Sculpted Colossal Wind Giant framed cleanly beside the tower flank (never blocking player!)
      const frontX = Math.cos(centerAngle);
      const frontZ = Math.sin(centerAngle);
      const leftX = -Math.sin(centerAngle);
      const leftZ = Math.cos(centerAngle);

      // Emerged position: well clear to left/right beside tower & slightly behind player plane
      const sideOffset = ctx.towerRadius + 4.35; // 10.35m off tower centerline (clear of 7m balconies!)
      const frontOffset = ctx.towerRadius - 1.5; // 4.5m forward (behind player at 6.6m so zero overlap!)
      const emergedPos = new THREE.Vector3(
        side * leftX * sideOffset + frontX * frontOffset,
        y + 0.55,
        side * leftZ * sideOffset + frontZ * frontOffset
      );

      // Retreated/hidden position: tucked deep behind the tower silhouette
      const hiddenPos = new THREE.Vector3(
        side * leftX * (ctx.towerRadius + 1.4) - frontX * 3.8,
        y - 3.6,
        side * leftZ * (ctx.towerRadius + 1.4) - frontZ * 3.8
      );

      const baseScale = 0.96;
      const giantGroup = global.ProceduralAssets.createWindGiantMesh(baseScale, side);
      giantGroup.position.copy(hiddenPos);
      giantGroup.visible = false;
      ctx.scene.add(giantGroup);

      this.windZones.push({
        y: y,
        centerAngle: centerAngle,
        emergedPos: emergedPos,
        hiddenPos: hiddenPos,
        baseScale: baseScale,
        side: side, // +1 left flank, -1 right flank
        dir: dir,   // angular push direction
        strength: strength,
        group: group,
        streaks: streaks,
        streakMat: streakMat,
        giantGroup: giantGroup,
        emerge: 0,
        state: 'WAITING', // 'WAITING' | 'EMERGING' | 'INHALE' | 'BLOW' | 'RETREATING' | 'COOLDOWN' | 'DISMISSED'
        stateTimer: 0,
        isBlowing: false,
        hasAnnounced: false,
        hasPlayedBlowSfx: false
      });
    },

    /* ------------------------------------------------------------------
       HAZARD 5: TANGAN RAKSASA PENGHANCUR TOWER YANG BISA DIPIJAK!
       ------------------------------------------------------------------ */
    _addGiantHand(targetPlat, floorY, angle, ctx) {
      const radius = ctx.towerRadius + 0.45;
      const handPivot = new THREE.Group();
      const handModel = global.ProceduralAssets.createGiantHandMesh(0.88);
      // Position palm out at tower perimeter when fully extended
      handModel.position.set(radius + 6.8, floorY + 0.17, 0);
      handPivot.add(handModel);
      handPivot.rotation.y = -angle;
      handPivot.visible = false;
      ctx.scene.add(handPivot);

      // Warning glow ring on target platform before smash
      const warnGroup = new THREE.Group();
      const warnMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
      const warnPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.4), warnMat);
      warnPlane.rotation.x = -Math.PI / 2;
      warnPlane.position.set(ctx.towerRadius + 0.25, floorY + 0.20, 0);
      warnGroup.add(warnPlane);
      warnGroup.rotation.y = -angle;
      ctx.scene.add(warnGroup);

      this.giantHands.push({
        id: 'ghand_' + this.giantHands.length,
        targetPlat: targetPlat,
        floor: targetPlat.floor,
        y: floorY,
        angle: angle,
        handMesh: handPivot,
        handModel: handModel,
        warnMesh: warnGroup,
        warnMat: warnMat,
        state: 'WAITING', // 'WAITING' | 'TELEGRAPH' | 'SMASHING' | 'BRIDGE_HOLD'
        timer: 0,
        reachRadius: radius + 6.8,
        restRadius: radius + 0.10,
        bridgePlat: null
      });
    },

    update(dt, ctx) {
      if (!this.active) return;

      const pY = ctx.player.y;
      const pAngleNorm = ctx.normalizeAngle(ctx.player.angle);
      const curFloor = Math.max(1, Math.floor((pY + 0.6) / STEP_Y) + 1);

      // 1. Stream tower segments & floors infinitely ahead!
      this._ensureTowerSegments(pY + 46, ctx);
      while (this.highestFloor < curFloor + 20) {
        this._generateFloor(this.highestFloor + 1, ctx);
      }

      // 2. Smooth biome transition every 15 floors
      const newBiomeIdx = (this.startBiomeIndex + Math.floor(Math.max(0, curFloor - 1) / 15)) % BIOMES.length;
      if (newBiomeIdx !== this.currentBiomeIndex) {
        this.currentBiomeIndex = newBiomeIdx;
        const b = BIOMES[newBiomeIdx];
        ctx.setSceneBackdrop('TOWER_CLIMB', b.id);
        ctx.scene.fog = new THREE.FogExp2(b.skyColor, 0.0068);
        if (ctx.hemiLight) ctx.hemiLight.color.set(b.ambient);
        if (ctx.atmosphericMotes && ctx.atmosphericMotes.material) {
          ctx.atmosphericMotes.material.color.setHex(b.moteHex);
        }
        ctx.showChestToast(`🌟 ZONA BARU: ${b.name.toUpperCase()}!`);
      }

      // Save endless high floor/score records
      this.saveRecords(ctx.player.highestFloor || curFloor, ctx.player.score || 0);

      // 3. Update POP-UP SPIKES (Duri Muncul & Tenggelam)
      const charBottom = pY;
      const charTop = pY + 1.25;
      const charRadius = 0.24;

      for (let i = 0; i < this.popupSpikes.length; i++) {
        const ps = this.popupSpikes[i];
        if (ps.cooldown > 0) ps.cooldown = Math.max(0, ps.cooldown - dt);
        ps.timer = (ps.timer + dt) % ps.cycleLength;

        // 0..1.7s RETRACTED | 1.7..2.35s WARNING | 2.35..3.75s EXTENDED | 3.75..4.2s RETRACTING
        let targetRatio = 0;
        if (ps.timer < 1.7) {
          targetRatio = 0;
          ps.warnMat.opacity = 0.12;
          ps.warnMat.color.setHex(0x64748b);
        } else if (ps.timer < 2.35) {
          targetRatio = 0.12;
          ps.warnMat.opacity = 0.55 + Math.sin(ctx.gameTime * 24) * 0.35;
          ps.warnMat.color.setHex(0xf97316);
        } else if (ps.timer < 3.75) {
          targetRatio = 1.0;
          ps.warnMat.opacity = 0.85;
          ps.warnMat.color.setHex(0xef4444);
        } else {
          targetRatio = 0;
          ps.warnMat.opacity = 0.25;
          ps.warnMat.color.setHex(0xf59e0b);
        }

        ps.extendRatio += (targetRatio - ps.extendRatio) * Math.min(1.0, 18.0 * dt);
        ps.spikePivot.position.y = ps.y - 0.42 + ps.extendRatio * 0.45;

        // Valid physical collision ONLY when spikes are extended!
        if (ps.extendRatio > 0.55 && ps.cooldown <= 0 && ctx.player.invulnerableTimer <= 0 && !ctx.player.isRespawning) {
          const spikeTop = ps.y + 0.44 * ps.extendRatio;
          const spikeBottom = ps.y;
          const vOverlap = !(charBottom > spikeTop || charTop < spikeBottom);
          if (vOverlap) {
            const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(ps.angle)));
            const distArc = (ctx.towerRadius + 0.6) * da;
            if (distArc <= charRadius + 0.20) {
              ps.cooldown = 2.0;
              ctx.handleTrapDamage(ps, { distArc, distY: 0, da });
            }
          }
        }
      }

      // 4. Update FALLING ROCKS (Batu Jatuh)
      for (let i = 0; i < this.fallingRocks.length; i++) {
        const fr = this.fallingRocks[i];
        if (fr.cooldown > 0) fr.cooldown = Math.max(0, fr.cooldown - dt);

        // Only activate spawners near the player's vertical band
        if (Math.abs(fr.targetY - pY) > 14.0) {
          fr.rockGroup.visible = false;
          fr.warnMat.opacity = 0;
          continue;
        }

        if (fr.state === 'IDLE') {
          fr.timer -= dt;
          fr.warnMat.opacity = 0;
          fr.rockGroup.visible = false;
          if (fr.timer <= 0) {
            fr.state = 'WARNING';
            fr.timer = 1.05;
          }
        } else if (fr.state === 'WARNING') {
          fr.timer -= dt;
          fr.warnMat.opacity = 0.35 + Math.abs(Math.sin(ctx.gameTime * 18)) * 0.55;
          if (fr.timer <= 0) {
            fr.state = 'FALLING';
            fr.rockY = fr.targetY + 9.5;
            fr.vy = -3.0;
            fr.rockMesh.position.y = fr.rockY;
            fr.rockGroup.visible = true;
          }
        } else if (fr.state === 'FALLING') {
          fr.vy -= 22.0 * dt;
          fr.rockY += fr.vy * dt;
          fr.rockMesh.position.y = fr.rockY;
          fr.rockMesh.rotation.x += 5.5 * dt;
          fr.rockMesh.rotation.z += 3.5 * dt;
          fr.warnMat.opacity = 0.75;

          // Physical boulder contact check
          if (fr.cooldown <= 0 && ctx.player.invulnerableTimer <= 0 && !ctx.player.isRespawning) {
            const rockTop = fr.rockY + 0.44;
            const rockBottom = fr.rockY - 0.44;
            if (!(charBottom > rockTop || charTop < rockBottom)) {
              const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(fr.angle)));
              const distArc = (ctx.towerRadius + 0.6) * da;
              if (distArc <= charRadius + 0.42) {
                fr.cooldown = 2.0;
                ctx.handleTrapDamage(fr, { distArc, distY: 0, da });
              }
            }
          }

          // Impact on floor -> shatter into granite dust & reset cycle
          if (fr.rockY <= fr.targetY + 0.40) {
            const rx = (ctx.towerRadius + 0.6) * Math.cos(fr.angle);
            const rz = (ctx.towerRadius + 0.6) * Math.sin(fr.angle);
            ctx.spawnParticleBurst(rx, fr.targetY + 0.3, rz, 0x64748b, 12, 3.2);
            ctx.spawnParticleBurst(rx, fr.targetY + 0.3, rz, 0x334155, 6, 2.2);
            if (Math.abs(fr.targetY - pY) < 4.5) {
              ctx.cameraState.shake = Math.max(ctx.cameraState.shake, 0.14);
              ctx.sound.playImpact();
            }
            fr.state = 'IDLE';
            fr.timer = 2.4 + Math.random() * 1.4;
            fr.rockGroup.visible = false;
            fr.warnMat.opacity = 0;
          }
        }
      }

      // 5. Update COLOSSAL WIND-BREATHING SIDE GIANTS (Appear -> Inhale -> Blow -> Retreat & Disappear!)
      ctx.player.activeWindDir = 0;
      const dampW = (k) => 1 - Math.exp(-k * dt);
      const pR = ctx.towerRadius + 0.6;
      const playerPos = new THREE.Vector3(
        pR * Math.cos(ctx.player.angle),
        pY + 0.9,
        pR * Math.sin(ctx.player.angle)
      );

      for (let i = 0; i < this.windZones.length; i++) {
        const wz = this.windZones[i];
        const vertDist = Math.abs(pY - wz.y);
        const passedAbove = pY > wz.y + 2.4;
        const inTriggerBand = (pY >= wz.y - 2.8 && pY <= wz.y + 1.8);

        // Permanently dismissed once player climbs past this wind giant's floor
        if (wz.state === 'DISMISSED') {
          wz.giantGroup.visible = false;
          wz.streakMat.opacity = 0;
          wz.isBlowing = false;
          continue;
        }

        // If player climbs safely above the giant while it is active, make it retreat & vanish immediately!
        if (passedAbove && (wz.state === 'EMERGING' || wz.state === 'INHALE' || wz.state === 'BLOW')) {
          wz.state = 'RETREATING';
          wz.stateTimer = 0.95;
          wz.isBlowing = false;
        }

        // State machine transitions
        if (wz.state === 'WAITING') {
          wz.giantGroup.visible = false;
          wz.streakMat.opacity = 0;
          wz.isBlowing = false;
          if (passedAbove) {
            wz.state = 'DISMISSED';
          } else if (inTriggerBand) {
            wz.state = 'EMERGING';
            wz.stateTimer = 0.75;
            wz.emerge = 0;
            wz.giantGroup.visible = true;
            if (!wz.hasAnnounced) {
              wz.hasAnnounced = true;
              const sideLabel = wz.side > 0 ? 'KIRI' : 'KANAN';
              ctx.showChestToast(`🌬️ RAKSASA ANGIN MUNCUL DI SISI ${sideLabel}!`);
              if (ctx.sound && ctx.sound.playWarningRumble) ctx.sound.playWarningRumble();
            }
          }
          continue;
        } else if (wz.state === 'COOLDOWN') {
          wz.giantGroup.visible = false;
          wz.streakMat.opacity += (0 - wz.streakMat.opacity) * dampW(10);
          wz.isBlowing = false;
          if (passedAbove) {
            wz.state = 'DISMISSED';
            continue;
          }
          wz.stateTimer -= dt;
          if (wz.stateTimer <= 0 && inTriggerBand) {
            wz.state = 'EMERGING';
            wz.stateTimer = 0.75;
            wz.emerge = 0;
            wz.giantGroup.visible = true;
          }
          continue;
        }

        wz.stateTimer -= dt;
        if (wz.state === 'EMERGING') {
          wz.emerge = 1.0 - Math.max(0, wz.stateTimer / 0.75);
          wz.isBlowing = false;
          if (wz.stateTimer <= 0) {
            wz.state = 'INHALE';
            wz.stateTimer = 1.05;
            wz.emerge = 1.0;
          }
        } else if (wz.state === 'INHALE') {
          wz.emerge = 1.0;
          wz.isBlowing = false;
          wz.hasPlayedBlowSfx = false;
          if (wz.stateTimer <= 0) {
            wz.state = 'BLOW';
            wz.stateTimer = 2.25;
            wz.isBlowing = true;
          }
        } else if (wz.state === 'BLOW') {
          wz.emerge = 1.0;
          wz.isBlowing = true;
          if (!wz.hasPlayedBlowSfx && vertDist < 7.5) {
            wz.hasPlayedBlowSfx = true;
            if (ctx.sound && ctx.sound.playWindGust) ctx.sound.playWindGust();
          }
          if (wz.stateTimer <= 0) {
            wz.state = 'RETREATING';
            wz.stateTimer = 0.95;
            wz.isBlowing = false;
          }
        } else if (wz.state === 'RETREATING') {
          wz.emerge = Math.max(0, wz.stateTimer / 0.95);
          wz.isBlowing = false;
          if (wz.stateTimer <= 0) {
            wz.giantGroup.visible = false;
            wz.streakMat.opacity = 0;
            wz.state = passedAbove ? 'DISMISSED' : 'COOLDOWN';
            wz.stateTimer = 4.2;
            continue;
          }
        }

        // Smooth ease-out position & scale between hidden behind tower and flanking beside tower
        const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, wz.emerge)), 3);
        wz.giantGroup.visible = ease > 0.02;
        const bob = Math.sin(ctx.gameTime * 2.1 + i) * 0.14 * ease;
        wz.giantGroup.position.set(
          THREE.MathUtils.lerp(wz.hiddenPos.x, wz.emergedPos.x, ease),
          THREE.MathUtils.lerp(wz.hiddenPos.y, wz.emergedPos.y, ease) + bob,
          THREE.MathUtils.lerp(wz.hiddenPos.z, wz.emergedPos.z, ease)
        );
        wz.giantGroup.scale.setScalar(wz.baseScale * (0.28 + 0.72 * ease));

        // Frame the giant's sculpted FACE in a crystal-clear 3/4 view toward BOTH camera and player!
        const camPos = (ctx.camera && ctx.camera.position) ? ctx.camera.position : playerPos;
        const lookTargetX = playerPos.x * 0.42 + camPos.x * 0.58;
        const lookTargetY = wz.y + 0.75;
        const lookTargetZ = playerPos.z * 0.42 + camPos.z * 0.58;
        wz.giantGroup.lookAt(lookTargetX, lookTargetY, lookTargetZ);

        // Animate sculpted Wind Giant face (jaw, puffing cheeks, head lunge, glowing eyes & mouth wind cone)
        const ud = wz.giantGroup.userData;
        if (ud && ud.headGroup) {
          let targetJaw = 0.08;
          let targetHeadX = 0.0;
          let targetCheek = 1.0;
          let targetChest = 1.0;
          let targetEyeInt = 1.8;
          let targetConeOp = 0.0;
          let targetRingOp = 0.0;

          if (wz.state === 'INHALE') {
            const p = 1.0 - Math.max(0, wz.stateTimer / 1.05);
            targetJaw = 0.28 + p * 0.24;
            targetHeadX = -0.18 * p;
            targetCheek = 1.0 + p * 0.45;
            targetChest = 1.0 + p * 0.14;
            targetEyeInt = 2.4 + Math.sin(ctx.gameTime * 20) * 0.6;
            targetRingOp = 0.46 * p;
            for (let r = 0; r < ud.breathRings.length; r++) {
              const frac = (1.0 - ((ctx.gameTime * 1.7 + r * 0.2) % 1.0));
              ud.breathRings[r].position.z = 0.5 + frac * 4.8;
              ud.breathRings[r].scale.setScalar(0.55 + frac * 1.05);
            }
          } else if (wz.state === 'BLOW') {
            targetJaw = 0.76 + Math.sin(ctx.gameTime * 26) * 0.06;
            targetHeadX = 0.10;
            targetCheek = 0.94 + Math.sin(ctx.gameTime * 22) * 0.05;
            targetChest = 0.96;
            targetEyeInt = 3.0;
            targetConeOp = 0.34;
            targetRingOp = 0.64;
            for (let r = 0; r < ud.breathRings.length; r++) {
              const frac = (ctx.gameTime * 2.5 + r * 0.2) % 1.0;
              ud.breathRings[r].position.z = 0.45 + frac * 7.0;
              ud.breathRings[r].scale.setScalar(0.55 + frac * 1.55);
              ud.breathRings[r].rotation.z += dt * 4.5;
            }
            ud.outerCone.rotation.y += dt * 3.2;
            ud.innerCone.rotation.y -= dt * 4.8;
          }

          ud.jawGroup.rotation.x += (targetJaw - ud.jawGroup.rotation.x) * dampW(12);
          ud.headGroup.rotation.x += (targetHeadX - ud.headGroup.rotation.x) * dampW(8);
          const ck = ud.leftCheek.scale.x + (targetCheek - ud.leftCheek.scale.x) * dampW(10);
          ud.leftCheek.scale.setScalar(ck);
          ud.rightCheek.scale.setScalar(ck);
          const cs = ud.chestGroup.scale.x + (targetChest - ud.chestGroup.scale.x) * dampW(6);
          ud.chestGroup.scale.set(cs, 1 + (cs - 1) * 0.5, cs);
          ud.eyeMat.emissiveIntensity += (targetEyeInt - ud.eyeMat.emissiveIntensity) * dampW(10);
          ud.chestCoreMat.emissiveIntensity = ud.eyeMat.emissiveIntensity * 0.85;
          ud.outerConeMat.opacity += (targetConeOp - ud.outerConeMat.opacity) * dampW(10);
          ud.innerConeMat.opacity += (targetConeOp * 0.78 - ud.innerConeMat.opacity) * dampW(10);
          ud.ringMat.opacity += (targetRingOp - ud.ringMat.opacity) * dampW(12);
        }

        // Sweep curved air ribbons around the tower ONLY during active inhale/blow
        const targetRibbonOp = wz.isBlowing ? 0.56 : (wz.state === 'INHALE' ? 0.14 : 0.0);
        wz.streakMat.opacity += (targetRibbonOp - wz.streakMat.opacity) * dampW(9);

        const spinSpeed = wz.isBlowing ? (wz.dir * 3.1) : (wz.state === 'INHALE' ? (-wz.dir * 0.65) : (wz.dir * 0.25));
        for (let s = 0; s < wz.streaks.length; s++) {
          wz.streaks[s].angle += spinSpeed * dt;
          wz.streaks[s].sg.rotation.y = -wz.streaks[s].angle;
        }

        // Push player when inside active giant wind blast!
        if (wz.isBlowing && vertDist < 2.25) {
          ctx.player.angularVel += wz.dir * wz.strength * dt;
          ctx.player.activeWindDir = wz.dir;
          ctx.cameraState.shake = Math.max(ctx.cameraState.shake, 0.04);
        }
      }

      // 6. Update GIANT TITAN HANDS (Smashes platform & becomes walkable bridge!)
      for (let i = 0; i < this.giantHands.length; i++) {
        const gh = this.giantHands[i];

        if (gh.state === 'WAITING') {
          if (pY >= gh.y - 4.8) {
            gh.state = 'TELEGRAPH';
            gh.timer = 1.25;
            gh.handMesh.visible = true;
            gh.reachRadius = ctx.towerRadius + 7.2;
            gh.handModel.position.set(gh.reachRadius, gh.y + 1.4, 0);
            ctx.sound.playWarningRumble();
            ctx.showChestToast('🖐️ TANGAN RAKSASA MENGHANCURKAN MENARA! PIJAK TELAPAKNYA!');
          }
        } else if (gh.state === 'TELEGRAPH') {
          gh.timer -= dt;
          gh.warnMat.opacity = 0.35 + Math.abs(Math.sin(ctx.gameTime * 18)) * 0.55;
          // Hand looms closer and raises slightly before smashing
          const prog = 1.0 - Math.max(0, gh.timer / 1.25);
          gh.reachRadius = THREE.MathUtils.lerp(ctx.towerRadius + 7.2, ctx.towerRadius + 2.4, prog);
          gh.handModel.position.set(gh.reachRadius, gh.y + 1.5 - prog * 0.3, 0);
          if (gh.timer <= 0) {
            gh.state = 'SMASHING';
            gh.timer = 0.28;
          }
        } else if (gh.state === 'SMASHING') {
          gh.timer -= dt;
          const prog = 1.0 - Math.max(0, gh.timer / 0.28);
          gh.reachRadius = THREE.MathUtils.lerp(ctx.towerRadius + 2.4, gh.restRadius, prog);
          gh.handModel.position.set(gh.reachRadius, THREE.MathUtils.lerp(gh.y + 1.2, gh.y + 0.17, prog), 0);

          if (gh.timer <= 0) {
            gh.state = 'BRIDGE_HOLD';
            gh.warnMat.opacity = 0;
            gh.warnMesh.visible = false;
            gh.handModel.position.set(gh.restRadius, gh.y + 0.17, 0);

            // Destroy the original stone platform visually & physically
            if (gh.targetPlat && !gh.targetPlat.isDestroyed) {
              gh.targetPlat.isDestroyed = true;
              gh.targetPlat.isVanished = true;
              if (gh.targetPlat.mesh) gh.targetPlat.mesh.visible = false;
            }

            // Dramatic smash FX
            const hx = (ctx.towerRadius + 0.45) * Math.cos(gh.angle);
            const hz = (ctx.towerRadius + 0.45) * Math.sin(gh.angle);
            ctx.spawnParticleBurst(hx, gh.y + 0.3, hz, 0x78350f, 20, 4.2);
            ctx.spawnParticleBurst(hx, gh.y + 0.3, hz, 0xf59e0b, 12, 3.0);
            ctx.sound.playHeavyCrash();
            ctx.cameraState.shake = 0.42;

            // Register the Giant Hand's flat palm as a real walkable platform collider!
            gh.bridgePlat = {
              id: `hand_bridge_${gh.floor}`,
              floor: gh.floor,
              baseAngle: gh.angle,
              angle: gh.angle,
              y: gh.y,
              arcWidth: 0.72,
              type: 'GIANT_HAND_BRIDGE',
              mesh: gh.handMesh,
              moveSpeed: 0,
              moveRange: 0,
              deltaAngle: 0,
              isDestroyed: false,
              isVanished: false,
              respawnTimer: 0,
              wobbleTimer: 0,
              crumbleTimer: 0,
              isCheckpoint: false
            };
            ctx.platforms.push(gh.bridgePlat);
          }
        } else if (gh.state === 'BRIDGE_HOLD') {
          // Living colossal breathing & gentle finger animation while player walks across it!
          const breath = Math.sin(ctx.gameTime * 2.2) * 0.04;
          gh.handModel.position.y = gh.y + 0.17 + breath;
          if (gh.bridgePlat) {
            gh.bridgePlat.y = gh.y + breath;
          }
          if (gh.handModel.userData && gh.handModel.userData.fingers) {
            gh.handModel.userData.fingers.forEach((fg, idx) => {
              fg.rotation.z = Math.sin(ctx.gameTime * 2.0 + idx * 0.5) * 0.06;
            });
          }
        }
      }

      // 7. Prune far-below streamed objects to keep Android RAM rock-solid
      const pruneBelowY = Math.min(pY, (ctx.activeCheckpoint ? ctx.activeCheckpoint.y : 0)) - 26.0;
      if (pruneBelowY > 8.0) {
        this._pruneBelow(pruneBelowY, ctx);
      }
    },

    _pruneBelow(minY, ctx) {
      for (let i = this.towerSegments.length - 1; i >= 0; i--) {
        if (this.towerSegments[i].topY < minY - 10) {
          ctx.scene.remove(this.towerSegments[i].mesh);
          ctx.cleanupMesh(this.towerSegments[i].mesh);
          this.towerSegments.splice(i, 1);
        }
      }
      for (let i = this.popupSpikes.length - 1; i >= 0; i--) {
        if (this.popupSpikes[i].y < minY) {
          ctx.scene.remove(this.popupSpikes[i].group);
          ctx.cleanupMesh(this.popupSpikes[i].group);
          this.popupSpikes.splice(i, 1);
        }
      }
      for (let i = this.fallingRocks.length - 1; i >= 0; i--) {
        if (this.fallingRocks[i].targetY < minY) {
          ctx.scene.remove(this.fallingRocks[i].rockGroup);
          ctx.cleanupMesh(this.fallingRocks[i].rockGroup);
          ctx.scene.remove(this.fallingRocks[i].warnGroup);
          ctx.cleanupMesh(this.fallingRocks[i].warnGroup);
          this.fallingRocks.splice(i, 1);
        }
      }
      for (let i = this.windZones.length - 1; i >= 0; i--) {
        if (this.windZones[i].y < minY) {
          ctx.scene.remove(this.windZones[i].group);
          ctx.cleanupMesh(this.windZones[i].group);
          if (this.windZones[i].giantGroup) {
            ctx.scene.remove(this.windZones[i].giantGroup);
            ctx.cleanupMesh(this.windZones[i].giantGroup);
          }
          this.windZones.splice(i, 1);
        }
      }
      for (let i = this.giantHands.length - 1; i >= 0; i--) {
        if (this.giantHands[i].y < minY) {
          ctx.scene.remove(this.giantHands[i].handMesh);
          ctx.cleanupMesh(this.giantHands[i].handMesh);
          ctx.scene.remove(this.giantHands[i].warnMesh);
          ctx.cleanupMesh(this.giantHands[i].warnMesh);
          this.giantHands.splice(i, 1);
        }
      }
      for (let i = ctx.platforms.length - 1; i >= 0; i--) {
        const p = ctx.platforms[i];
        if (p.id !== 0 && p.y < minY && p.type !== 'GIANT_HAND_BRIDGE') {
          if (p.mesh) { ctx.scene.remove(p.mesh); ctx.cleanupMesh(p.mesh); }
          if (p.railMesh) { ctx.scene.remove(p.railMesh); ctx.cleanupMesh(p.railMesh); }
          ctx.platforms.splice(i, 1);
        } else if (p.type === 'GIANT_HAND_BRIDGE' && p.y < minY) {
          ctx.platforms.splice(i, 1);
        }
      }
    }
  };

  global.EndlessTower = EndlessTower;
})(window);
