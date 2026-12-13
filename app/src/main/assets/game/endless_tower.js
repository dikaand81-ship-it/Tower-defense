/* ==========================================================================
   ENDLESS TOWER CLIMB 3D — MULTI-TOWER PORTAL & ESCALATING HAZARD ENGINE (V2)
   - Fixed Tower Vanish Bug: Full unbroken masonry cylinder & zero destructive
     mid-tower pruning so falling from any height NEVER deletes the tower!
   - 15-Floor Towers connected by glowing 3D Dimensional Portals with cinematic
     scene transitions between distinct realistic Biomes!
   - Escalating difficulty & denser trap combinations as tower height grows:
     1. Lantai Licin (ICE)
     2. Duri Muncul & Tenggelam (POPUP_SPIKE)
     3. Monster Pelempar Batu (ROCK_THROWER — perched gargoyle hurling boulders!)
     4. Raksasa Penghembus Angin (WIND_ZONE — organic side colossus, auto-hides!)
     5. Tangan Raksasa Berjari Bergerak Muncul-Tenggelam (GIANT_HAND)
     6. Kapak Bandul Ayun (SWING_BLADE — high-altitude swinging blade)
     7. Semburan Api Dinding (FLAME_JET — wall dragon fire vent)
   - 3 Alchemical Potions: FPS Camera (60s), HP Heal (+1 Heart), Shield (30s)
   ========================================================================== */
(function (global) {
  'use strict';

  const STEP_Y = 1.98;
  const FLOORS_PER_TOWER = 15;

  const BIOMES = [
    {
      id: 1,
      name: 'Menara Rimba Zamrud',
      subtitle: 'Reruntuhan kuno berlumut di ngarai air terjun',
      skyColor: 0x0e2a20,
      ambient: 0x86efac,
      baseHex: '#5d6c70',
      mossHex: '#22c55e',
      hasMoss: true,
      wallC1: '#4c5d52',
      wallC2: '#35433a',
      mortar: '#1a231e',
      moteHex: 0xfef08a,
      windowHex: 0xfde047,
      portalPrimary: 0x38bdf8,
      portalSecondary: 0x0ea5e9
    },
    {
      id: 2,
      name: 'Menara Glasier Aurora',
      subtitle: 'Puncak es abadi di bawah cahaya aurora utara',
      skyColor: 0x07263b,
      ambient: 0x7dd3fc,
      baseHex: '#3e7a9e',
      mossHex: '#bae6fd',
      hasMoss: false,
      wallC1: '#3a627c',
      wallC2: '#224259',
      mortar: '#0d1f2e',
      moteHex: 0x7dd3fc,
      windowHex: 0x38bdf8,
      portalPrimary: 0xf97316,
      portalSecondary: 0xea580c
    },
    {
      id: 3,
      name: 'Benteng Magma Purba',
      subtitle: 'Kawah vulkanik membara penjaga harta karun',
      skyColor: 0x260d07,
      ambient: 0xfdba74,
      baseHex: '#7c3318',
      mossHex: '#f97316',
      hasMoss: false,
      wallC1: '#542a1d',
      wallC2: '#391b13',
      mortar: '#180905',
      moteHex: 0xfb923c,
      windowHex: 0xf97316,
      portalPrimary: 0xfacc15,
      portalSecondary: 0xeab308
    },
    {
      id: 4,
      name: 'Kuil Langit Emas',
      subtitle: 'Menara awan megah bermahkota cahaya surya',
      skyColor: 0x1b263b,
      ambient: 0xfef08a,
      baseHex: '#a36b18',
      mossHex: '#facc15',
      hasMoss: false,
      wallC1: '#86622b',
      wallC2: '#634519',
      mortar: '#332109',
      moteHex: 0xfde047,
      windowHex: 0xfef08a,
      portalPrimary: 0xc084fc,
      portalSecondary: 0x9333ea
    },
    {
      id: 5,
      name: 'Takhta Gerhana Obsidian',
      subtitle: 'Jurang bayangan di bawah gerhana bulan purba',
      skyColor: 0x180d2c,
      ambient: 0xd8b4fe,
      baseHex: '#52227a',
      mossHex: '#c084fc',
      hasMoss: false,
      wallC1: '#392352',
      wallC2: '#231434',
      mortar: '#11081b',
      moteHex: 0xd8b4fe,
      windowHex: 0xc084fc,
      portalPrimary: 0x34d399,
      portalSecondary: 0x10b981
    }
  ];

  const EndlessTower = {
    active: false,
    towerNumber: 1,
    floorsPerTower: FLOORS_PER_TOWER,
    startBiomeIndex: 0,
    currentBiomeIndex: 0,
    highestLocalFloor: 0,
    currentAngle: 0,
    towerSegments: [],
    popupSpikes: [],
    rockThrowers: [],
    windZones: [],
    giantHands: [],
    swingBlades: [],
    flameJets: [],
    potions: [],
    portal: null,
    portalTriggered: false,
    bestFloor: 1,
    bestScore: 0,
    materials: {},

    getBiomes() {
      return BIOMES;
    },

    getBiomeByIndex(idx) {
      return BIOMES[((idx % BIOMES.length) + BIOMES.length) % BIOMES.length];
    },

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
          bumpScale: 0.10,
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
          bumpScale: 0.10,
          roughness: 0.80,
          metalness: 0.06,
          transparent: true,
          opacity: 0.96
        }),
        ice: new THREE.MeshStandardMaterial({
          map: iceTex.map,
          bumpMap: iceTex.bumpMap,
          bumpScale: 0.05,
          roughness: 0.08,
          metalness: 0.24,
          emissive: 0x0284c7,
          emissiveIntensity: 0.24,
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
          roughness: 0.38,
          metalness: 0.34,
          emissive: 0x0369a1,
          emissiveIntensity: 0.36
        }),
        steel: new THREE.MeshStandardMaterial({
          map: steelTex,
          roughness: 0.24,
          metalness: 0.84
        }),
        boulder: new THREE.MeshStandardMaterial({
          map: boulderTex.map,
          bumpMap: boulderTex.bumpMap,
          bumpScale: 0.16,
          roughness: 0.88,
          metalness: 0.08
        })
      };
    },

    clear(scene, cleanupMesh) {
      this.towerSegments.forEach(s => { if (s.mesh) { scene.remove(s.mesh); cleanupMesh(s.mesh); } });
      this.popupSpikes.forEach(ps => { if (ps.group) { scene.remove(ps.group); cleanupMesh(ps.group); } });
      this.rockThrowers.forEach(rt => {
        if (rt.monsterGroup) { scene.remove(rt.monsterGroup); cleanupMesh(rt.monsterGroup); }
        if (rt.rockGroup) { scene.remove(rt.rockGroup); cleanupMesh(rt.rockGroup); }
        if (rt.warnGroup) { scene.remove(rt.warnGroup); cleanupMesh(rt.warnGroup); }
      });
      this.windZones.forEach(wz => {
        if (wz.group) { scene.remove(wz.group); cleanupMesh(wz.group); }
        if (wz.giantGroup) { scene.remove(wz.giantGroup); cleanupMesh(wz.giantGroup); }
      });
      this.giantHands.forEach(gh => {
        if (gh.handMesh) { scene.remove(gh.handMesh); cleanupMesh(gh.handMesh); }
        if (gh.warnMesh) { scene.remove(gh.warnMesh); cleanupMesh(gh.warnMesh); }
      });
      this.swingBlades.forEach(sb => { if (sb.group) { scene.remove(sb.group); cleanupMesh(sb.group); } });
      this.flameJets.forEach(fj => { if (fj.group) { scene.remove(fj.group); cleanupMesh(fj.group); } });
      this.potions.forEach(pt => { if (pt.group) { scene.remove(pt.group); cleanupMesh(pt.group); } });
      if (this.portal && this.portal.group) {
        scene.remove(this.portal.group);
        cleanupMesh(this.portal.group);
      }

      this.towerSegments = [];
      this.popupSpikes = [];
      this.rockThrowers = [];
      this.windZones = [];
      this.giantHands = [];
      this.swingBlades = [];
      this.flameJets = [];
      this.potions = [];
      this.portal = null;
      this.portalTriggered = false;
      this.highestLocalFloor = 0;
      this.active = false;
    },

    init(startLevel, ctx, towerNum = 1) {
      this.loadRecords();
      this.active = true;
      this.towerNumber = Math.max(1, towerNum || 1);
      if (this.towerNumber === 1) {
        this.startBiomeIndex = Math.max(0, ((startLevel && startLevel.id) ? startLevel.id - 1 : 0)) % BIOMES.length;
      }
      this.currentBiomeIndex = (this.startBiomeIndex + (this.towerNumber - 1)) % BIOMES.length;
      this.highestLocalFloor = 0;
      this.currentAngle = 0;
      this.portalTriggered = false;

      const biome = BIOMES[this.currentBiomeIndex];
      const nextBiome = BIOMES[(this.currentBiomeIndex + 1) % BIOMES.length];
      this.materials = this._buildSharedMaterials(biome);

      ctx.setSceneBackdrop('TOWER_CLIMB', biome.id);
      ctx.scene.fog = new THREE.FogExp2(biome.skyColor, 0.0058);
      if (ctx.hemiLight) ctx.hemiLight.color.set(biome.ambient);
      if (ctx.atmosphericMotes && ctx.atmosphericMotes.material) {
        ctx.atmosphericMotes.material.color.setHex(biome.moteHex);
      }

      // 1. Build ONE complete, unbroken cylindrical stone tower shaft from y = -16 up to y = +46
      //    so falling from ANY height NEVER causes the tower to vanish!
      this._buildSolidTowerShaft(biome, ctx);

      // Base foundation stone plinth
      const baseTex = global.ProceduralAssets.getCarvedStoneTextures(`base_plinth_${biome.id}`, biome.baseHex, biome.mossHex, biome.hasMoss);
      baseTex.map.repeat.set(4, 2);
      const baseGeo = new THREE.CylinderGeometry(ctx.towerRadius + 2.8, ctx.towerRadius + 3.5, 2.6, 36);
      const baseMat = new THREE.MeshStandardMaterial({
        map: baseTex.map,
        bumpMap: baseTex.bumpMap,
        bumpScale: 0.10,
        roughness: 0.84,
        metalness: 0.10
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -1.3;
      baseMesh.receiveShadow = true;
      ctx.scene.add(baseMesh);
      ctx.towerExtras.push(baseMesh);

      const rimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.62 });
      const baseRim = new THREE.Mesh(new THREE.TorusGeometry(ctx.towerRadius + 2.84, 0.17, 8, 36), rimMat);
      baseRim.rotation.x = Math.PI / 2;
      ctx.scene.add(baseRim);
      ctx.towerExtras.push(baseRim);

      // Floor 1: Safe Entrance Sanctuary Balcony
      ctx.addPlatform({
        id: 0,
        floor: 1,
        angle: 0,
        y: 0,
        arcWidth: 1.55,
        type: 'STONE',
        material: this.materials.stone,
        isCheckpoint: true
      });
      this.highestLocalFloor = 1;

      // Generate Floors 2..15 of this Tower Area (Floor 15 = Dimensional Portal Summit!)
      for (let f = 2; f <= FLOORS_PER_TOWER; f++) {
        this._generateFloor(f, biome, nextBiome, ctx);
      }
    },

    _buildSolidTowerShaft(biome, ctx) {
      const segGroup = new THREE.Group();
      const shaftBottom = -18.0;
      const shaftTop = FLOORS_PER_TOWER * STEP_Y + 18.0;
      const shaftHeight = shaftTop - shaftBottom;

      const wallTex = ctx.createStoneTexture(biome.wallC1, biome.wallC2, biome.mortar, biome.hasMoss);
      wallTex.repeat.set(9, Math.round(shaftHeight / 2.6));
      const wallBump = ctx.createStoneBumpMap();
      wallBump.repeat.set(9, Math.round(shaftHeight / 2.6));

      const wallGeo = new THREE.CylinderGeometry(ctx.towerRadius - 0.18, ctx.towerRadius - 0.18, shaftHeight, 40, 8, false);
      const wallMat = new THREE.MeshStandardMaterial({
        map: wallTex,
        bumpMap: wallBump,
        bumpScale: 0.12,
        roughness: 0.78,
        metalness: 0.08,
        side: THREE.DoubleSide
      });
      const wallMesh = new THREE.Mesh(wallGeo, wallMat);
      wallMesh.position.y = (shaftBottom + shaftTop) * 0.5;
      wallMesh.receiveShadow = true;
      segGroup.add(wallMesh);

      // Sculpted stone cornice bands & arched stained-glass/glowing windows
      const corniceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, metalness: 0.24 });
      const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });
      const winGlowMat = new THREE.MeshBasicMaterial({ color: biome.windowHex });

      for (let cy = 4.5; cy < shaftTop - 6.0; cy += 8.8) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(ctx.towerRadius - 0.10, 0.16, 7, 36), corniceMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = cy;
        segGroup.add(ring);

        for (let w = 0; w < 4; w++) {
          const wa = (w / 4) * Math.PI * 2 + cy * 0.19;
          const wg = new THREE.Group();
          const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10), winFrameMat);
          frame.rotation.z = Math.PI / 2;
          frame.position.set(ctx.towerRadius - 0.16, cy + 3.0, 0);
          wg.add(frame);

          const pane = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.28, 10), winGlowMat);
          pane.rotation.z = Math.PI / 2;
          pane.position.set(ctx.towerRadius - 0.13, cy + 3.0, 0);
          wg.add(pane);

          wg.rotation.y = -wa;
          segGroup.add(wg);
        }
      }

      // Drifting volumetric clouds around upper altitudes in HIGH graphics
      if (ctx.getGraphicsQuality() === 'HIGH') {
        const cloudMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.15 });
        for (let c = 0; c < 5; c++) {
          const cg = new THREE.Group();
          const ca = (c / 5) * Math.PI * 2 + Math.random() * 0.6;
          const cr = ctx.towerRadius + 16 + (c % 2) * 5;
          const cy = 7 + c * 6.5;
          for (let p = 0; p < 3; p++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + (p === 1 ? 0.8 : 0), 8, 6), cloudMat);
            puff.scale.set(1.65, 0.48, 1.0);
            puff.position.set((p - 1) * 2.0, p === 1 ? 0.35 : 0, 0);
            cg.add(puff);
          }
          cg.position.set(Math.cos(ca) * cr, cy, Math.sin(ca) * cr);
          cg.lookAt(0, cy, 0);
          cg.userData.isTowerCloud = true;
          cg.userData.orbitAngle = ca;
          cg.userData.orbitRadius = cr;
          cg.userData.orbitSpeed = 0.018 + (c % 3) * 0.008;
          ctx.scene.add(cg);
          ctx.towerExtras.push(cg);
        }
      }

      ctx.scene.add(segGroup);
      this.towerSegments.push({ mesh: segGroup, topY: shaftTop, bottomY: shaftBottom });
    },

    _generateFloor(localFloor, biome, nextBiome, ctx) {
      const f = localFloor - 1;
      const floorY = f * STEP_Y;
      const totalFloor = (this.towerNumber - 1) * FLOORS_PER_TOWER + localFloor;
      const mats = this.materials;
      // Progressive difficulty scales smoothly with height & tower count!
      const difficulty = Math.min(1.0, (totalFloor - 1) / 42.0);
      const towerTier = this.towerNumber;

      const angleStep = 0.44 + (Math.random() * 0.16 - 0.05) * (1 + difficulty * 0.25);
      this.currentAngle -= angleStep;

      const isPortalSummit = (localFloor === FLOORS_PER_TOWER);
      const isCheckpointFloor = (!isPortalSummit && localFloor === 8);
      const isGiantHandFloor = (!isPortalSummit && !isCheckpointFloor && (localFloor === 11 || (towerTier >= 2 && localFloor === 5)));
      const isCaveChestFloor = (!isPortalSummit && !isCheckpointFloor && !isGiantHandFloor && (localFloor === 6 || localFloor === 13));

      let type = 'STONE';
      let mat = mats.stone;

      const rand = Math.random();
      if (isPortalSummit) {
        type = 'PORTAL_SUMMIT';
        mat = mats.stone;
      } else if (isCheckpointFloor) {
        type = 'CHECKPOINT';
        mat = mats.stone;
      } else if (isGiantHandFloor || isCaveChestFloor) {
        type = 'STONE';
        mat = mats.stone;
      } else if (localFloor === 3 || (biome.id === 2 && rand < 0.34) || (rand < 0.16 + difficulty * 0.10)) {
        type = 'ICE';
        mat = mats.ice;
      } else if (rand < 0.34 + difficulty * 0.06 && localFloor > 2) {
        type = 'FRAGILE';
        mat = mats.fragile;
      } else if (rand < 0.48 + difficulty * 0.06 && localFloor > 3) {
        type = 'CRACKED';
        mat = mats.cracked;
      } else if (rand < 0.64 + difficulty * 0.06 && localFloor > 3) {
        type = 'MOVING';
        mat = mats.moving;
      } else if (rand < 0.74 && localFloor > 2) {
        type = 'BOUNCE';
        mat = mats.bounce;
      }

      let arcWidth = 0.66;
      if (isPortalSummit) arcWidth = 1.55;
      else if (type === 'CHECKPOINT') arcWidth = 1.05;
      else if (isCaveChestFloor) arcWidth = 1.02;
      else if (isGiantHandFloor) arcWidth = 0.88;
      else if (type === 'BOUNCE') arcWidth = 0.48;
      else if (type === 'ICE') arcWidth = 0.76;
      else if (difficulty > 0.35 && Math.random() < 0.40) arcWidth = 0.52;

      const platObj = ctx.addPlatform({
        id: localFloor,
        floor: localFloor,
        angle: this.currentAngle,
        y: floorY,
        arcWidth: arcWidth,
        type: isPortalSummit ? 'CHECKPOINT' : type,
        material: mat,
        moveSpeed: type === 'MOVING' ? (0.70 + Math.random() * 0.55 * (1 + difficulty * 0.55)) : 0,
        moveRange: 0.45,
        isCheckpoint: isCheckpointFloor || isPortalSummit
      });

      if (isCheckpointFloor) {
        ctx.addCheckpointAltar(this.currentAngle, floorY + 0.3, localFloor);
      }

      // SUMMIT DIMENSIONAL PORTAL to the Next Tower Area!
      if (isPortalSummit) {
        this._addPortalGate(this.currentAngle, floorY + 0.17, nextBiome, ctx);
        this.highestLocalFloor = localFloor;
        return;
      }

      // CAVE TREASURE CHEST embedded inside a stone cavern in the tower wall!
      if (isCaveChestFloor) {
        ctx.addChest(this.currentAngle, floorY + 0.17);
      }

      // ---------------------------------------------------------------
      // ESCALATING TRAPS & MONSTERS (More frequent & varied at higher floors!)
      // ---------------------------------------------------------------
      let localTrapCount = 0;
      const maxTrapsThisFloor = (difficulty > 0.45 || towerTier >= 2) ? 2 : 1;

      // 1. GIANT TITAN HAND (Moving articulated fingers + Emerge & Submerge!)
      if (isGiantHandFloor && platObj) {
        this._addGiantHand(platObj, floorY, this.currentAngle, difficulty, ctx);
        localTrapCount = 2;
      }

      // 2. ROCK-THROWING GARGOYLE MONSTER (replaces plain falling rocks!)
      const forceThrower = (localFloor === 5) || (towerTier >= 2 && localFloor === 10);
      if (localTrapCount < maxTrapsThisFloor && !isCheckpointFloor && !isCaveChestFloor &&
          (forceThrower || (localFloor >= 4 && Math.random() < 0.22 + difficulty * 0.22))) {
        this._addRockThrowerMonster(this.currentAngle, floorY + 0.17, mats.boulder, difficulty, ctx);
        localTrapCount++;
      }

      // 3. SWINGING PENDULUM CRESCENT BLADE (high-altitude & escalating trap!)
      const forceBlade = (localFloor === 9) || (towerTier >= 2 && localFloor === 4);
      if (localTrapCount < maxTrapsThisFloor && !isCheckpointFloor && !isCaveChestFloor && type !== 'MOVING' &&
          (forceBlade || (totalFloor >= 7 && Math.random() < 0.18 + difficulty * 0.22))) {
        this._addSwingBlade(this.currentAngle, floorY + 0.17, difficulty, ctx);
        localTrapCount++;
      }

      // 4. WALL DRAGON FLAME JET (periodic telegraphed fire stream!)
      const forceFlame = (localFloor === 12) || (biome.id === 3 && localFloor === 4);
      if (localTrapCount < maxTrapsThisFloor && !isCheckpointFloor && !isCaveChestFloor && type !== 'MOVING' &&
          (forceFlame || (totalFloor >= 6 && Math.random() < 0.18 + difficulty * 0.20))) {
        const flameOff = localTrapCount > 0 ? 0.18 : 0.0;
        this._addFlameJet(this.currentAngle + flameOff, floorY + 0.17, difficulty, ctx);
        localTrapCount++;
      }

      // 5. POP-UP RETRACTABLE STEEL SPIKES
      const forceSpike = (localFloor === 4);
      if (localTrapCount < maxTrapsThisFloor && !isCheckpointFloor && !isCaveChestFloor && (type === 'STONE' || type === 'ICE') &&
          (forceSpike || (localFloor >= 3 && Math.random() < 0.28 + difficulty * 0.24))) {
        const offset = (localTrapCount > 0) ? -0.18 : (Math.random() < 0.5 ? 0.14 : -0.14);
        this._addPopupSpike(this.currentAngle + offset, floorY + 0.17, mats.steel, difficulty, ctx);
        localTrapCount++;
      }

      // 6. CLASSIC PATROL SPIKED ORB
      if (localTrapCount < maxTrapsThisFloor && !isCheckpointFloor && !isCaveChestFloor && type === 'STONE' &&
          localFloor >= 5 && Math.random() < 0.20 + difficulty * 0.22) {
        ctx.addPatrolTrap(this.currentAngle, floorY + 0.48, 0.36, 1.35 + difficulty * 0.95);
        localTrapCount++;
      }

      // 7. SIDE WIND-BREATHING COLOSSUS (Left or Right tower flank, appears -> blows -> vanishes!)
      const isWindFloor = !isCheckpointFloor && !isGiantHandFloor && (localFloor === 7 || (towerTier >= 2 && localFloor === 14));
      if (isWindFloor) {
        const side = ((this.towerNumber + this.windZones.length) % 2 === 0) ? 1 : -1;
        this._addWindZone(floorY + 0.85, this.currentAngle, side, 2.0 + difficulty * 1.15, ctx);
      }

      // ---------------------------------------------------------------
      // 3 ALCHEMICAL POTIONS (FPS 60s, SHIELD 30s, HP HEAL)
      // ---------------------------------------------------------------
      let spawnedPotion = false;
      if (!isCaveChestFloor && !isGiantHandFloor && type !== 'CRACKED' && type !== 'FRAGILE') {
        if (localFloor === 3 || (towerTier >= 2 && localFloor === 10 && Math.random() < 0.55)) {
          this._addPotion('FPS', this.currentAngle, floorY + 0.78, ctx);
          spawnedPotion = true;
        } else if (localFloor === 7 || (localFloor === 14 && Math.random() < 0.5)) {
          this._addPotion('SHIELD', this.currentAngle - 0.16, floorY + 0.78, ctx);
          spawnedPotion = true;
        } else if (localFloor === 10 || (isCheckpointFloor && Math.random() < 0.55)) {
          this._addPotion('HP', this.currentAngle + 0.22, floorY + 0.78, ctx);
          spawnedPotion = true;
        }
      }

      // Coins & Gems on safe spots
      if (!isCaveChestFloor && !spawnedPotion && type !== 'CRACKED' && type !== 'FRAGILE' && Math.random() < 0.78) {
        const coinAngle = this.currentAngle + (localTrapCount > 0 ? -0.15 : 0);
        if (Math.random() < 0.30) {
          ctx.addGem(coinAngle, floorY + 0.74);
        } else {
          ctx.addCoin(coinAngle, floorY + 0.66);
        }
      }

      if (localFloor % 3 === 0) {
        ctx.addTorch(this.currentAngle + 0.50, floorY + 1.25);
      }

      this.highestLocalFloor = localFloor;
    },

    /* ------------------------------------------------------------------
       POTIONS: FPS (60s), HP (+1 Heart), SHIELD (30s Trap Immunity)
       ------------------------------------------------------------------ */
    _addPotion(potionType, angle, y, ctx) {
      const radius = ctx.towerRadius + 0.6;
      const mesh = global.ProceduralAssets.createPotionMesh(potionType);
      const group = new THREE.Group();
      mesh.position.set(radius, y, 0);
      group.add(mesh);
      group.rotation.y = -angle;
      ctx.scene.add(group);

      this.potions.push({
        type: potionType,
        angle: angle,
        y: y,
        baseY: y,
        group: group,
        mesh: mesh,
        collected: false
      });
    },

    /* ------------------------------------------------------------------
       DIMENSIONAL PORTAL GATE AT FLOOR 15 SUMMIT
       ------------------------------------------------------------------ */
    _addPortalGate(angle, floorTopY, nextBiome, ctx) {
      const radius = ctx.towerRadius + 0.45;
      const group = new THREE.Group();
      const gate = global.ProceduralAssets.createPortalGateMesh(nextBiome.portalPrimary, nextBiome.portalSecondary);
      gate.position.set(radius, floorTopY, 0);
      gate.rotation.y = Math.PI / 2; // Gate opens tangent to balcony walk path!
      group.add(gate);
      group.rotation.y = -angle;
      ctx.scene.add(group);

      this.portal = {
        angle: angle,
        y: floorTopY,
        nextBiome: nextBiome,
        group: group,
        gate: gate
      };
    },

    /* ------------------------------------------------------------------
       TRAP 2: POP-UP RETRACTABLE STEEL SPIKES
       ------------------------------------------------------------------ */
    _addPopupSpike(angle, topY, steelMat, difficulty, ctx) {
      const radius = ctx.towerRadius + 0.6;
      const group = new THREE.Group();

      const grateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.7 });
      const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.07, 10), grateMat);
      grate.position.set(radius, topY + 0.02, 0);
      group.add(grate);

      const warnMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.25 });
      const warnRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 16), warnMat);
      warnRing.rotation.x = Math.PI / 2;
      warnRing.position.set(radius, topY + 0.06, 0);
      group.add(warnRing);

      const spikePivot = new THREE.Group();
      spikePivot.position.set(radius, topY - 0.38, 0);
      const offsets = [[0, 0], [0.11, 0.09], [-0.11, -0.09]];
      offsets.forEach(([ox, oz]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.48, 7), steelMat);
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
        timer: Math.random() * 3.0,
        cycleLength: Math.max(2.6, 4.1 - difficulty * 1.25),
        extendRatio: 0,
        cooldown: 0
      });
    },

    /* ------------------------------------------------------------------
       TRAP 3: ROCK-THROWING GARGOYLE MONSTER (replaces plain falling rocks!)
       Perched on a rocky outcrop higher on the tower wall; lifts boulder
       overhead with both arms and hurls it onto the target balcony below!
       ------------------------------------------------------------------ */
    _addRockThrowerMonster(angle, floorTopY, boulderMat, difficulty, ctx) {
      const radius = ctx.towerRadius + 0.6;
      const monsterAngle = angle + 0.16; // Perched slightly offset above & beside so clearly visible!
      const monsterY = floorTopY + 3.85;

      // Perched Monster Group anchored into tower wall
      const monsterGroup = new THREE.Group();
      const monsterModel = global.ProceduralAssets.createRockThrowerMonsterMesh(boulderMat, 0.88);
      monsterModel.position.set(ctx.towerRadius + 0.25, monsterY, 0);
      monsterGroup.add(monsterModel);
      monsterGroup.rotation.y = -monsterAngle;
      ctx.scene.add(monsterGroup);

      // Ground target warning reticle
      const warnGroup = new THREE.Group();
      const warnMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
      const warnDisc = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.52, 18), warnMat);
      warnDisc.rotation.x = -Math.PI / 2;
      warnDisc.position.set(radius, floorTopY + 0.045, 0);
      warnGroup.add(warnDisc);
      warnGroup.rotation.y = -angle;
      ctx.scene.add(warnGroup);

      // Thrown granite boulder projectile
      const rockGroup = new THREE.Group();
      const rockMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), boulderMat);
      rockMesh.castShadow = true;
      rockGroup.add(rockMesh);
      rockGroup.visible = false;
      ctx.scene.add(rockGroup);

      this.rockThrowers.push({
        id: 'rthrow_' + this.rockThrowers.length,
        type: 'ROCK_THROWER',
        angle: angle,
        monsterAngle: monsterAngle,
        targetY: floorTopY,
        monsterY: monsterY,
        monsterGroup: monsterGroup,
        monsterModel: monsterModel,
        rockGroup: rockGroup,
        rockMesh: rockMesh,
        warnGroup: warnGroup,
        warnMat: warnMat,
        state: 'IDLE', // 'IDLE' | 'WINDUP' | 'THROWING' | 'RECOVER'
        timer: 1.0 + Math.random() * 1.4,
        idleCadence: Math.max(1.25, 2.35 - difficulty * 0.95),
        throwTime: 0,
        throwDur: Math.max(0.58, 0.82 - difficulty * 0.18),
        startPos: new THREE.Vector3(),
        endPos: new THREE.Vector3(),
        curRockAngle: angle,
        curRockY: monsterY,
        cooldown: 0
      });
    },

    /* ------------------------------------------------------------------
       TRAP 4: SIDE WIND-BREATHING COLOSSUS
       ------------------------------------------------------------------ */
    _addWindZone(y, centerAngle, side, strength, ctx) {
      const dir = -side;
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
        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9 + (i % 3) * 0.5, 5), streakMat);
        ribbon.rotation.x = Math.PI / 2;
        ribbon.position.set(ctx.towerRadius + 0.72 + (i % 3) * 0.36, y + ((i % 5) - 2) * 0.42, 0);
        sg.add(ribbon);
        sg.rotation.y = -a;
        group.add(sg);
        streaks.push({ sg: sg, angle: a });
      }
      ctx.scene.add(group);

      const frontX = Math.cos(centerAngle);
      const frontZ = Math.sin(centerAngle);
      const leftX = -Math.sin(centerAngle);
      const leftZ = Math.cos(centerAngle);

      const sideOffset = ctx.towerRadius + 4.35;
      const frontOffset = ctx.towerRadius - 1.4;
      const emergedPos = new THREE.Vector3(
        side * leftX * sideOffset + frontX * frontOffset,
        y + 0.55,
        side * leftZ * sideOffset + frontZ * frontOffset
      );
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
        side: side,
        dir: dir,
        strength: strength,
        group: group,
        streaks: streaks,
        streakMat: streakMat,
        giantGroup: giantGroup,
        emerge: 0,
        state: 'WAITING',
        stateTimer: 0,
        isBlowing: false,
        hasAnnounced: false,
        hasPlayedBlowSfx: false
      });
    },

    /* ------------------------------------------------------------------
       TRAP 5: GIANT TITAN HAND (MOVING FINGERS + EMERGE & SUBMERGE!)
       ------------------------------------------------------------------ */
    _addGiantHand(targetPlat, floorY, angle, difficulty, ctx) {
      const radius = ctx.towerRadius + 0.45;
      const handPivot = new THREE.Group();
      const handModel = global.ProceduralAssets.createGiantHandMesh(0.88);
      handModel.position.set(radius + 6.8, floorY + 0.17, 0);
      handPivot.add(handModel);
      handPivot.rotation.y = -angle;
      handPivot.visible = false;
      ctx.scene.add(handPivot);

      const warnGroup = new THREE.Group();
      const warnMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
      const warnPlane = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.05, 18), warnMat);
      warnPlane.rotation.x = -Math.PI / 2;
      warnPlane.position.set(ctx.towerRadius + 0.45, floorY + 0.21, 0);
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
        state: 'WAITING', // 'WAITING' | 'TELEGRAPH' | 'SMASHING' | 'BRIDGE_HOLD' | 'SUBMERGE_WARN' | 'SUBMERGING' | 'SUBMERGED' | 'REEMERGING'
        timer: 0,
        holdDur: Math.max(3.2, 4.8 - difficulty * 1.1),
        submergeDur: 2.2,
        reachRadius: radius + 6.8,
        restRadius: radius + 0.10,
        bridgePlat: null
      });
    },

    /* ------------------------------------------------------------------
       TRAP 6: SWINGING PENDULUM CRESCENT BLADE
       ------------------------------------------------------------------ */
    _addSwingBlade(angle, floorTopY, difficulty, ctx) {
      const group = new THREE.Group();
      const bladeMesh = global.ProceduralAssets.createSwingBladeMesh();
      bladeMesh.position.set(ctx.towerRadius + 0.58, floorTopY + 2.48, 0);
      group.add(bladeMesh);
      group.rotation.y = -angle;
      ctx.scene.add(group);

      this.swingBlades.push({
        id: 'sblade_' + this.swingBlades.length,
        type: 'SWING_BLADE',
        angle: angle,
        y: floorTopY,
        group: group,
        swingPivot: bladeMesh.userData.swingPivot,
        speed: 2.0 + difficulty * 1.15,
        phase: Math.random() * Math.PI * 2,
        maxSwing: 0.78,
        cooldown: 0
      });
    },

    /* ------------------------------------------------------------------
       TRAP 7: WALL DRAGON FLAME JET
       ------------------------------------------------------------------ */
    _addFlameJet(angle, floorTopY, difficulty, ctx) {
      const group = new THREE.Group();
      const ventMesh = global.ProceduralAssets.createFlameVentMesh();
      ventMesh.position.set(ctx.towerRadius - 0.14, floorTopY + 0.52, 0);
      group.add(ventMesh);
      group.rotation.y = -angle;
      ctx.scene.add(group);

      this.flameJets.push({
        id: 'fjet_' + this.flameJets.length,
        type: 'FLAME_JET',
        angle: angle,
        y: floorTopY + 0.52,
        group: group,
        ud: ventMesh.userData,
        timer: Math.random() * 3.8,
        cycleLength: Math.max(3.0, 4.4 - difficulty * 1.0),
        isFiring: false,
        cooldown: 0
      });
    },

    /* ------------------------------------------------------------------
       MAIN UPDATE LOOP
       ------------------------------------------------------------------ */
    update(dt, ctx) {
      if (!this.active) return;

      const pY = ctx.player.y;
      const pAngleNorm = ctx.normalizeAngle(ctx.player.angle);
      const localFloor = Math.max(1, Math.min(FLOORS_PER_TOWER, Math.floor((pY + 0.6) / STEP_Y) + 1));
      const totalFloor = (this.towerNumber - 1) * FLOORS_PER_TOWER + localFloor;
      const isShielded = ctx.isPlayerTrapImmune ? ctx.isPlayerTrapImmune() : (ctx.player.invulnerableTimer > 0);
      const hasAegisShield = (ctx.player.shieldTimer > 0);

      // Save high floor/score records
      this.saveRecords(Math.max(ctx.player.highestFloor || totalFloor, totalFloor), ctx.player.score || 0);

      const charBottom = pY;
      const charTop = pY + 1.25;
      const charRadius = 0.24;
      const pR = ctx.towerRadius + 0.6;

      // Helper: deflect hit cleanly if Golden Aegis Shield is active!
      const handleOrDeflectTrap = (trapObj, diagInfo) => {
        if (hasAegisShield) {
          if (trapObj) trapObj.cooldown = 1.2;
          const px = pR * Math.cos(ctx.player.angle);
          const pz = pR * Math.sin(ctx.player.angle);
          ctx.spawnParticleBurst(px, pY + 0.7, pz, 0xfacc15, 10, 2.8);
          ctx.spawnFloatingText(px, pY + 1.35, pz, '🛡️ KEBAL!', '#fde047');
          return;
        }
        ctx.handleTrapDamage(trapObj, diagInfo);
      };

      // 1. Update ALCHEMICAL POTIONS (FPS 60s, HP Heal, Shield 30s)
      for (let i = this.potions.length - 1; i >= 0; i--) {
        const pt = this.potions[i];
        if (pt.collected) continue;
        pt.mesh.rotation.y += 2.6 * dt;
        pt.mesh.position.y = pt.baseY + Math.sin(ctx.gameTime * 3.4 + pt.angle) * 0.11;
        if (pt.mesh.userData && pt.mesh.userData.halo) {
          pt.mesh.userData.halo.rotation.z += 2.8 * dt;
        }

        const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(pt.angle)));
        if (da <= 0.30 && pt.baseY >= charBottom - 0.35 && pt.baseY <= charTop + 0.35) {
          pt.collected = true;
          ctx.scene.remove(pt.group);
          ctx.cleanupMesh(pt.group);
          this.potions.splice(i, 1);
          if (ctx.onPotionCollected) {
            ctx.onPotionCollected(pt.type, pR * Math.cos(pt.angle), pt.baseY, pR * Math.sin(pt.angle));
          }
        }
      }

      // 2. Update DIMENSIONAL PORTAL GATE at Summit Floor 15!
      if (this.portal && this.portal.gate) {
        const ud = this.portal.gate.userData;
        if (ud.runeRing) ud.runeRing.rotation.z += 1.4 * dt;
        if (ud.innerRing) ud.innerRing.rotation.z -= 2.4 * dt;
        if (ud.vortexDisc) ud.vortexDisc.scale.setScalar(0.95 + Math.sin(ctx.gameTime * 5.0) * 0.06);
        if (ud.shards) {
          for (let s = 0; s < ud.shards.length; s++) {
            const sh = ud.shards[s];
            const a = sh.baseAngle + ctx.gameTime * 1.1;
            sh.mesh.position.set(Math.cos(a) * 1.46, 1.24 + Math.sin(a) * 1.46, Math.sin(ctx.gameTime * 2.5 + s) * 0.15);
            sh.mesh.rotation.y += 2.5 * dt;
          }
        }

        // Trigger Portal Transition when player enters the glowing summit portal!
        if (!this.portalTriggered && !ctx.player.isRespawning) {
          const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(this.portal.angle)));
          const dy = Math.abs(pY - this.portal.y);
          if (da < 0.28 && dy < 1.85) {
            this.portalTriggered = true;
            if (ctx.enterNextTowerPortal) {
              ctx.enterNextTowerPortal(this.portal.nextBiome, this.towerNumber + 1);
            }
            return;
          }
        }
      }

      // 3. Update POP-UP SPIKES
      for (let i = 0; i < this.popupSpikes.length; i++) {
        const ps = this.popupSpikes[i];
        if (ps.cooldown > 0) ps.cooldown = Math.max(0, ps.cooldown - dt);
        ps.timer = (ps.timer + dt) % ps.cycleLength;

        const frac = ps.timer / ps.cycleLength;
        let targetRatio = 0;
        if (frac < 0.40) {
          targetRatio = 0;
          ps.warnMat.opacity = 0.12;
          ps.warnMat.color.setHex(0x64748b);
        } else if (frac < 0.56) {
          targetRatio = 0.14;
          ps.warnMat.opacity = 0.55 + Math.sin(ctx.gameTime * 24) * 0.35;
          ps.warnMat.color.setHex(0xf97316);
        } else if (frac < 0.88) {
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

        if (ps.extendRatio > 0.55 && ps.cooldown <= 0 && !ctx.player.isRespawning && (!isShielded || hasAegisShield)) {
          const spikeTop = ps.y + 0.44 * ps.extendRatio;
          if (!(charBottom > spikeTop || charTop < ps.y)) {
            const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(ps.angle)));
            const distArc = pR * da;
            if (distArc <= charRadius + 0.20) {
              ps.cooldown = 1.9;
              handleOrDeflectTrap(ps, { distArc, distY: 0, da });
            }
          }
        }
      }

      // 4. Update ROCK-THROWING GARGOYLE MONSTERS
      const damp = (k) => 1 - Math.exp(-k * dt);
      for (let i = 0; i < this.rockThrowers.length; i++) {
        const rt = this.rockThrowers[i];
        if (rt.cooldown > 0) rt.cooldown = Math.max(0, rt.cooldown - dt);
        const ud = rt.monsterModel.userData;

        // Subtle idle breathing
        if (ud && ud.bodyPivot) {
          ud.bodyPivot.position.y = Math.sin(ctx.gameTime * 3.0 + i) * 0.04;
        }

        // Only throw actively when player is within reasonable vertical distance
        if (Math.abs(rt.targetY - pY) > 13.5) {
          rt.rockGroup.visible = false;
          rt.warnMat.opacity = 0;
          if (ud && ud.heldBoulder) ud.heldBoulder.visible = false;
          if (ud && ud.armsPivot) ud.armsPivot.rotation.z += (0 - ud.armsPivot.rotation.z) * damp(8);
          continue;
        }

        if (rt.state === 'IDLE') {
          rt.timer -= dt;
          rt.warnMat.opacity = 0;
          rt.rockGroup.visible = false;
          if (ud) {
            ud.heldBoulder.visible = false;
            ud.armsPivot.rotation.z += (0.15 - ud.armsPivot.rotation.z) * damp(8);
            ud.headGroup.rotation.z += (-0.22 - ud.headGroup.rotation.z) * damp(6);
            ud.eyeMat.emissiveIntensity = 1.6;
          }
          if (rt.timer <= 0) {
            rt.state = 'WINDUP';
            rt.timer = 0.95;
          }
        } else if (rt.state === 'WINDUP') {
          rt.timer -= dt;
          rt.warnMat.opacity = 0.35 + Math.abs(Math.sin(ctx.gameTime * 20)) * 0.55;
          if (ud) {
            // Monster hoists the massive boulder high overhead!
            ud.heldBoulder.visible = true;
            const prog = 1.0 - Math.max(0, rt.timer / 0.95);
            ud.heldBoulder.scale.setScalar(0.55 + prog * 0.45);
            ud.armsPivot.rotation.z += (1.75 - ud.armsPivot.rotation.z) * damp(10);
            ud.headGroup.rotation.z += (0.15 - ud.headGroup.rotation.z) * damp(10);
            ud.eyeMat.emissiveIntensity = 2.8 + Math.sin(ctx.gameTime * 25) * 0.7;
          }
          if (rt.timer <= 0) {
            rt.state = 'THROWING';
            rt.throwTime = 0;
            if (ud) ud.heldBoulder.visible = false;

            // Compute world launch position from monster's raised hands to target balcony!
            const launchR = ctx.towerRadius + 0.95;
            rt.startPos.set(
              launchR * Math.cos(rt.monsterAngle),
              rt.monsterY + 1.65,
              launchR * Math.sin(rt.monsterAngle)
            );
            rt.endPos.set(
              pR * Math.cos(rt.angle),
              rt.targetY + 0.42,
              pR * Math.sin(rt.angle)
            );
            rt.rockGroup.position.copy(rt.startPos);
            rt.rockGroup.visible = true;
            if (Math.abs(rt.targetY - pY) < 6.5 && ctx.sound && ctx.sound.playBoulderRumble) {
              ctx.sound.playBoulderRumble();
            }
          }
        } else if (rt.state === 'THROWING') {
          rt.throwTime += dt;
          const t = Math.min(1.0, rt.throwTime / rt.throwDur);
          if (ud) {
            // Arms slam downward in throwing follow-through!
            ud.armsPivot.rotation.z += (-0.85 - ud.armsPivot.rotation.z) * damp(18);
          }

          // Smooth parabolic arc hurling from monster's hands onto the balcony!
          const curX = THREE.MathUtils.lerp(rt.startPos.x, rt.endPos.x, t);
          const curZ = THREE.MathUtils.lerp(rt.startPos.z, rt.endPos.z, t);
          const arcLift = Math.sin(t * Math.PI) * 1.45;
          const curY = THREE.MathUtils.lerp(rt.startPos.y, rt.endPos.y, t * t) + arcLift;

          rt.rockGroup.position.set(curX, curY, curZ);
          rt.rockMesh.rotation.x += 7.5 * dt;
          rt.rockMesh.rotation.z += 5.0 * dt;
          rt.warnMat.opacity = 0.78;

          rt.curRockAngle = Math.atan2(curZ, curX);
          rt.curRockY = curY;

          // Physical thrown boulder collision
          if (rt.cooldown <= 0 && !ctx.player.isRespawning && (!isShielded || hasAegisShield)) {
            if (!(charBottom > curY + 0.44 || charTop < curY - 0.44)) {
              const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(rt.curRockAngle)));
              const distArc = pR * da;
              if (distArc <= charRadius + 0.42) {
                rt.cooldown = 1.8;
                handleOrDeflectTrap(rt, { distArc, distY: 0, da });
              }
            }
          }

          if (t >= 1.0) {
            ctx.spawnParticleBurst(rt.endPos.x, rt.targetY + 0.35, rt.endPos.z, 0x64748b, 12, 3.2);
            ctx.spawnParticleBurst(rt.endPos.x, rt.targetY + 0.35, rt.endPos.z, 0xf97316, 5, 2.2);
            if (Math.abs(rt.targetY - pY) < 5.0) {
              ctx.cameraState.shake = Math.max(ctx.cameraState.shake, 0.14);
              ctx.sound.playImpact();
            }
            rt.rockGroup.visible = false;
            rt.warnMat.opacity = 0;
            rt.state = 'IDLE';
            rt.timer = rt.idleCadence + Math.random() * 0.9;
          }
        }
      }

      // 5. Update SIDE WIND-BREATHING COLOSSUS
      ctx.player.activeWindDir = 0;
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

        if (wz.state === 'DISMISSED') {
          wz.giantGroup.visible = false;
          wz.streakMat.opacity = 0;
          wz.isBlowing = false;
          continue;
        }

        if (passedAbove && (wz.state === 'EMERGING' || wz.state === 'INHALE' || wz.state === 'BLOW')) {
          wz.state = 'RETREATING';
          wz.stateTimer = 0.95;
          wz.isBlowing = false;
        }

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
          wz.streakMat.opacity += (0 - wz.streakMat.opacity) * damp(10);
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

        const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, wz.emerge)), 3);
        wz.giantGroup.visible = ease > 0.02;
        const bob = Math.sin(ctx.gameTime * 2.1 + i) * 0.14 * ease;
        wz.giantGroup.position.set(
          THREE.MathUtils.lerp(wz.hiddenPos.x, wz.emergedPos.x, ease),
          THREE.MathUtils.lerp(wz.hiddenPos.y, wz.emergedPos.y, ease) + bob,
          THREE.MathUtils.lerp(wz.hiddenPos.z, wz.emergedPos.z, ease)
        );
        wz.giantGroup.scale.setScalar(wz.baseScale * (0.28 + 0.72 * ease));

        const camPos = (ctx.camera && ctx.camera.position) ? ctx.camera.position : playerPos;
        wz.giantGroup.lookAt(
          playerPos.x * 0.42 + camPos.x * 0.58,
          wz.y + 0.75,
          playerPos.z * 0.42 + camPos.z * 0.58
        );

        const ud = wz.giantGroup.userData;
        if (ud && ud.headGroup) {
          let targetJaw = 0.08, targetHeadX = 0.0, targetCheek = 1.0, targetChest = 1.0;
          let targetEyeInt = 1.8, targetConeOp = 0.0, targetRingOp = 0.0;

          if (wz.state === 'INHALE') {
            const p = 1.0 - Math.max(0, wz.stateTimer / 1.05);
            targetJaw = 0.28 + p * 0.24;
            targetHeadX = -0.18 * p;
            targetCheek = 1.0 + p * 0.48;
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

          ud.jawGroup.rotation.x += (targetJaw - ud.jawGroup.rotation.x) * damp(12);
          ud.headGroup.rotation.x += (targetHeadX - ud.headGroup.rotation.x) * damp(8);
          const ck = ud.leftCheek.scale.x + (targetCheek - ud.leftCheek.scale.x) * damp(10);
          ud.leftCheek.scale.setScalar(ck);
          ud.rightCheek.scale.setScalar(ck);
          const cs = ud.chestGroup.scale.x + (targetChest - ud.chestGroup.scale.x) * damp(6);
          ud.chestGroup.scale.set(cs, 1 + (cs - 1) * 0.5, cs);
          ud.eyeMat.emissiveIntensity += (targetEyeInt - ud.eyeMat.emissiveIntensity) * damp(10);
          ud.chestCoreMat.emissiveIntensity = ud.eyeMat.emissiveIntensity * 0.85;
          ud.outerConeMat.opacity += (targetConeOp - ud.outerConeMat.opacity) * damp(10);
          ud.innerConeMat.opacity += (targetConeOp * 0.78 - ud.innerConeMat.opacity) * damp(10);
          ud.ringMat.opacity += (targetRingOp - ud.ringMat.opacity) * damp(12);
        }

        const targetRibbonOp = wz.isBlowing ? 0.56 : (wz.state === 'INHALE' ? 0.14 : 0.0);
        wz.streakMat.opacity += (targetRibbonOp - wz.streakMat.opacity) * damp(9);

        const spinSpeed = wz.isBlowing ? (wz.dir * 3.1) : (wz.state === 'INHALE' ? (-wz.dir * 0.65) : (wz.dir * 0.25));
        for (let s = 0; s < wz.streaks.length; s++) {
          wz.streaks[s].angle += spinSpeed * dt;
          wz.streaks[s].sg.rotation.y = -wz.streaks[s].angle;
        }

        // Shield potion grants immunity even to wind knockback!
        if (wz.isBlowing && vertDist < 2.25 && !hasAegisShield) {
          ctx.player.angularVel += wz.dir * wz.strength * dt;
          ctx.player.activeWindDir = wz.dir;
          ctx.cameraState.shake = Math.max(ctx.cameraState.shake, 0.04);
        }
      }

      // 6. Update GIANT TITAN HANDS (LIVING MOVING FINGERS + MUNCUL TENGGELAM!)
      for (let i = 0; i < this.giantHands.length; i++) {
        const gh = this.giantHands[i];
        const hud = gh.handModel.userData || {};

        // Always animate articulated multi-joint fingers & opposable thumb dynamically!
        const animateFingers = (curlBase, curlMid, waveAmp, speed) => {
          if (hud.fingers) {
            for (let f = 0; f < hud.fingers.length; f++) {
              const fg = hud.fingers[f];
              const wave = Math.sin(ctx.gameTime * speed + fg.phase) * waveAmp;
              fg.base.rotation.z += ((curlBase + wave) - fg.base.rotation.z) * damp(10);
              fg.mid.rotation.z += ((curlMid + wave * 1.45) - fg.mid.rotation.z) * damp(10);
            }
          }
          if (hud.thumb) {
            const tw = Math.sin(ctx.gameTime * speed + 1.2) * waveAmp;
            hud.thumb.base.rotation.z += ((curlBase * 0.8 + tw) - hud.thumb.base.rotation.z) * damp(10);
            hud.thumb.mid.rotation.z += ((curlMid * 0.9 + tw) - hud.thumb.mid.rotation.z) * damp(10);
          }
        };

        if (gh.state === 'WAITING') {
          if (pY >= gh.y - 5.2) {
            gh.state = 'TELEGRAPH';
            gh.timer = 1.15;
            gh.handMesh.visible = true;
            gh.reachRadius = ctx.towerRadius + 7.2;
            gh.handModel.position.set(gh.reachRadius, gh.y + 1.4, 0);
            ctx.sound.playWarningRumble();
            ctx.showChestToast('🖐️ TANGAN RAKSASA MUNCUL! PIJAK SAAT TELAPAKNYA TERBUKA!');
          }
        } else if (gh.state === 'TELEGRAPH') {
          gh.timer -= dt;
          gh.warnMat.opacity = 0.35 + Math.abs(Math.sin(ctx.gameTime * 18)) * 0.55;
          const prog = 1.0 - Math.max(0, gh.timer / 1.15);
          gh.reachRadius = THREE.MathUtils.lerp(ctx.towerRadius + 7.2, ctx.towerRadius + 2.4, prog);
          gh.handModel.position.set(gh.reachRadius, gh.y + 1.4 - prog * 0.3, 0);
          animateFingers(0.35, 0.55, 0.16, 6.5);
          if (gh.timer <= 0) {
            gh.state = 'SMASHING';
            gh.timer = 0.26;
          }
        } else if (gh.state === 'SMASHING') {
          gh.timer -= dt;
          const prog = 1.0 - Math.max(0, gh.timer / 0.26);
          gh.reachRadius = THREE.MathUtils.lerp(ctx.towerRadius + 2.4, gh.restRadius, prog);
          gh.handModel.position.set(gh.reachRadius, THREE.MathUtils.lerp(gh.y + 1.1, gh.y + 0.17, prog), 0);
          animateFingers(0.06, 0.14, 0.08, 8.0);

          if (gh.timer <= 0) {
            gh.state = 'BRIDGE_HOLD';
            gh.timer = gh.holdDur;
            gh.warnMat.opacity = 0;
            gh.warnMesh.visible = false;
            gh.handModel.position.set(gh.restRadius, gh.y + 0.17, 0);

            if (gh.targetPlat && !gh.targetPlat.isDestroyed) {
              gh.targetPlat.isDestroyed = true;
              gh.targetPlat.isVanished = true;
              if (gh.targetPlat.mesh) gh.targetPlat.mesh.visible = false;
            }

            const hx = (ctx.towerRadius + 0.45) * Math.cos(gh.angle);
            const hz = (ctx.towerRadius + 0.45) * Math.sin(gh.angle);
            ctx.spawnParticleBurst(hx, gh.y + 0.3, hz, 0x78350f, 18, 4.0);
            ctx.spawnParticleBurst(hx, gh.y + 0.3, hz, 0xf59e0b, 10, 2.8);
            ctx.sound.playHeavyCrash();
            ctx.cameraState.shake = 0.38;

            gh.bridgePlat = {
              id: `hand_bridge_${gh.floor}`,
              floor: gh.floor,
              baseAngle: gh.angle,
              angle: gh.angle,
              y: gh.y,
              arcWidth: 0.78,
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
          gh.timer -= dt;
          const breath = Math.sin(ctx.gameTime * 2.5) * 0.04;
          gh.handModel.position.set(gh.restRadius, gh.y + 0.17 + breath, 0);
          if (gh.bridgePlat) {
            gh.bridgePlat.isVanished = false;
            gh.bridgePlat.y = gh.y + breath;
          }
          if (hud.runePadMat) {
            hud.runePadMat.color.setHex(0xf59e0b);
            hud.runePadMat.opacity = 0.42;
          }
          // Living flexing finger wave while open as a walkable palm!
          animateFingers(0.14, 0.28, 0.24, 3.6);

          if (gh.timer <= 0) {
            gh.state = 'SUBMERGE_WARN';
            gh.timer = 1.15;
          }
        } else if (gh.state === 'SUBMERGE_WARN') {
          // Trembles & curls fingers upward to warn player before submerging!
          gh.timer -= dt;
          const shakeX = Math.sin(ctx.gameTime * 42) * 0.06;
          gh.handModel.position.set(gh.restRadius + shakeX, gh.y + 0.17, 0);
          if (hud.runePadMat) {
            hud.runePadMat.color.setHex(0xef4444);
            hud.runePadMat.opacity = 0.4 + Math.abs(Math.sin(ctx.gameTime * 22)) * 0.5;
          }
          // Fingers curl sharply upward as it prepares to submerge!
          animateFingers(-0.55, -0.68, 0.18, 9.0);

          if (gh.timer <= 0) {
            gh.state = 'SUBMERGING';
            gh.timer = 0.65;
            if (gh.bridgePlat) gh.bridgePlat.isVanished = true;
          }
        } else if (gh.state === 'SUBMERGING') {
          gh.timer -= dt;
          const prog = 1.0 - Math.max(0, gh.timer / 0.65);
          const ease = prog * prog;
          gh.handModel.position.set(
            THREE.MathUtils.lerp(gh.restRadius, ctx.towerRadius + 6.8, ease),
            THREE.MathUtils.lerp(gh.y + 0.17, gh.y - 2.6, ease),
            0
          );
          animateFingers(-0.82, -0.95, 0.12, 6.0);
          if (gh.timer <= 0) {
            gh.state = 'SUBMERGED';
            gh.timer = gh.submergeDur;
            gh.handMesh.visible = false;
          }
        } else if (gh.state === 'SUBMERGED') {
          gh.timer -= dt;
          if (gh.timer <= 0) {
            gh.state = 'REEMERGING';
            gh.timer = 0.72;
            gh.handMesh.visible = true;
          }
        } else if (gh.state === 'REEMERGING') {
          gh.timer -= dt;
          const prog = 1.0 - Math.max(0, gh.timer / 0.72);
          const ease = 1 - Math.pow(1 - prog, 3);
          gh.handModel.position.set(
            THREE.MathUtils.lerp(ctx.towerRadius + 6.8, gh.restRadius, ease),
            THREE.MathUtils.lerp(gh.y - 2.4, gh.y + 0.17, ease),
            0
          );
          animateFingers(0.18, 0.30, 0.22, 5.0);
          if (gh.timer <= 0) {
            gh.state = 'BRIDGE_HOLD';
            gh.timer = gh.holdDur;
            if (gh.bridgePlat) {
              gh.bridgePlat.isVanished = false;
              gh.bridgePlat.y = gh.y;
            }
          }
        }
      }

      // 7. Update SWINGING PENDULUM CRESCENT BLADES
      for (let i = 0; i < this.swingBlades.length; i++) {
        const sb = this.swingBlades[i];
        if (sb.cooldown > 0) sb.cooldown = Math.max(0, sb.cooldown - dt);
        const swingAngle = Math.sin(ctx.gameTime * sb.speed + sb.phase) * sb.maxSwing;
        sb.swingPivot.rotation.x = swingAngle;

        if (sb.cooldown <= 0 && !ctx.player.isRespawning && (!isShielded || hasAegisShield)) {
          // Blade tip position in angular-vertical space
          const bladeOffsetArc = Math.sin(swingAngle) * 2.02;
          const bladeY = (sb.y + 2.48) - Math.cos(swingAngle) * 2.02;
          const bladeAngle = sb.angle + (bladeOffsetArc / pR);

          if (!(charBottom > bladeY + 0.42 || charTop < bladeY - 0.42)) {
            const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(bladeAngle)));
            const distArc = pR * da;
            if (distArc <= charRadius + 0.34) {
              sb.cooldown = 1.8;
              handleOrDeflectTrap(sb, { distArc, distY: 0, da });
            }
          }
        }
      }

      // 8. Update WALL DRAGON FLAME JETS
      for (let i = 0; i < this.flameJets.length; i++) {
        const fj = this.flameJets[i];
        if (fj.cooldown > 0) fj.cooldown = Math.max(0, fj.cooldown - dt);
        fj.timer = (fj.timer + dt) % fj.cycleLength;
        const frac = fj.timer / fj.cycleLength;
        const ud = fj.ud;

        if (frac < 0.46) {
          fj.isFiring = false;
          ud.outerFlameMat.opacity = 0;
          ud.innerFlameMat.opacity = 0;
          ud.emberMat.emissiveIntensity = 0.6;
        } else if (frac < 0.62) {
          // Telegraph: glowing hot nozzle
          fj.isFiring = false;
          ud.outerFlameMat.opacity = 0.14;
          ud.innerFlameMat.opacity = 0.10;
          ud.flameGroup.scale.set(0.22, 0.5, 0.5);
          ud.emberMat.emissiveIntensity = 2.6 + Math.sin(ctx.gameTime * 28) * 1.0;
        } else if (frac < 0.90) {
          // Active fire stream blasting across balcony!
          fj.isFiring = true;
          const flick = 0.92 + Math.sin(ctx.gameTime * 36 + i) * 0.12;
          ud.flameGroup.scale.set(flick, flick, flick);
          ud.outerFlameMat.opacity = 0.78;
          ud.innerFlameMat.opacity = 0.88;
          ud.emberMat.emissiveIntensity = 3.2;
        } else {
          fj.isFiring = false;
          ud.outerFlameMat.opacity = Math.max(0, ud.outerFlameMat.opacity - dt * 4);
          ud.innerFlameMat.opacity = Math.max(0, ud.innerFlameMat.opacity - dt * 4);
        }

        if (fj.isFiring && fj.cooldown <= 0 && !ctx.player.isRespawning && (!isShielded || hasAegisShield)) {
          if (!(charBottom > fj.y + 0.34 || charTop < fj.y - 0.34)) {
            const da = Math.abs(ctx.angularDistance(pAngleNorm, ctx.normalizeAngle(fj.angle)));
            const distArc = pR * da;
            if (distArc <= charRadius + 0.28) {
              fj.cooldown = 1.8;
              handleOrDeflectTrap(fj, { distArc, distY: 0, da });
            }
          }
        }
      }
    }
  };

  global.EndlessTower = EndlessTower;
})(window);
