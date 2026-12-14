/* ==========================================================================
   MENARA HARTA 3D — ADVENTURE SYSTEMS
   Boss Battles (5 Sculpted 3D Bosses), Rising Lava Mode, Mini-Puzzles
   (Gold Key + Locked Cave Vault, Stone Lever + Secret Bridge, Branch Gems),
   Lightweight Per-Area Weather, and 3D Character/Cosmetic Visuals.
   Optimized for Android WebView (ZERO PointLight, ZERO ShadowMap).
   ========================================================================== */
(function (global) {
  'use strict';

  const BOSS_DEFS = [
    {
      id: 1,
      name: 'Golem Batu Purba',
      subtitle: 'Penjaga Rimba Zamrud',
      bodyColor: 0x5d675b,
      accentColor: 0x3b7a3e,
      coreColor: 0x4ade80,
      projColor: 0x78716c,
      shockColor: 0x86efac,
      style: 'GOLEM'
    },
    {
      id: 2,
      name: 'Naga Es Abadi',
      subtitle: 'Penguasa Puncak Es',
      bodyColor: 0x38bdf8,
      accentColor: 0xe0f2fe,
      coreColor: 0x7dd3fc,
      projColor: 0xbae6fd,
      shockColor: 0x38bdf8,
      style: 'DRAGON'
    },
    {
      id: 3,
      name: 'Raja Magma',
      subtitle: 'Tiran Benteng Lava',
      bodyColor: 0x3f231e,
      accentColor: 0xf97316,
      coreColor: 0xfacc15,
      projColor: 0xea580c,
      shockColor: 0xfb923c,
      style: 'MAGMA'
    },
    {
      id: 4,
      name: 'Penjaga Langit',
      subtitle: 'Ksatria Kuil Langit',
      bodyColor: 0xf59e0b,
      accentColor: 0xfef3c7,
      coreColor: 0x38bdf8,
      projColor: 0xfde047,
      shockColor: 0xfef08a,
      style: 'SKY'
    },
    {
      id: 5,
      name: 'Penguasa Bayangan',
      subtitle: 'Raja Menara Bayangan',
      bodyColor: 0x2e1065,
      accentColor: 0x7e22ce,
      coreColor: 0xe879f9,
      projColor: 0xa855f7,
      shockColor: 0xd946ef,
      style: 'SHADOW'
    }
  ];

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function makeGlowHalo(radius, colorHex, opacity) {
    const geo = new THREE.SphereGeometry(radius, 10, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity || 0.28,
      depthWrite: false
    });
    return new THREE.Mesh(geo, mat);
  }

  // =========================================================================
  // 1. 3D HERO CHARACTER & COSMETICS APPLIER
  // =========================================================================
  function applyCharacterVisuals(heroRig, saveData, progression) {
    if (!heroRig || !saveData || !progression) return;

    const charDef = progression.getCharacter(saveData.equippedChar);
    const hatDef = (progression.getHats() || []).find(h => h.id === saveData.equippedHat) || { id: 'default' };
    const capeDef = (progression.getCapes() || []).find(c => c.id === saveData.equippedCape) || { id: 'default', color: null };

    // Apply character palette to shared materials
    if (heroRig.tunicMat && charDef.colors) {
      heroRig.tunicMat.color.set(charDef.colors.tunic);
    }
    if (heroRig.pantMat && charDef.colors) {
      heroRig.pantMat.color.set(charDef.colors.pant);
    }
    if (heroRig.hatMat && charDef.colors) {
      heroRig.hatMat.color.set(charDef.colors.hat);
    }
    if (heroRig.scarfMat && charDef.colors) {
      const scarfCol = capeDef.color != null ? capeDef.color : charDef.colors.scarf;
      heroRig.scarfMat.color.set(scarfCol);
    }

    // Flowing Cape visibility & color
    if (heroRig.capeMesh) {
      const showCape = (capeDef.id !== 'default') || (charDef.id === 'knight') || (charDef.id === 'wizard');
      heroRig.capeMesh.visible = showCape;
      if (showCape) {
        const cCol = capeDef.color != null
          ? capeDef.color
          : (charDef.id === 'knight' ? 0x1d4ed8 : 0x5b21b6);
        heroRig.capeMesh.material.color.setHex(cCol);
      }
    }

    // Rebuild custom headgear group
    if (heroRig.customHatGroup) {
      while (heroRig.customHatGroup.children.length > 0) {
        const ch = heroRig.customHatGroup.children.pop();
        heroRig.customHatGroup.remove(ch);
      }

      const useDefaultExplorerHat = (hatDef.id === 'default' && charDef.id === 'explorer');
      if (heroRig.defaultHatParts) {
        heroRig.defaultHatParts.forEach(p => { p.visible = useDefaultExplorerHat; });
      }

      if (!useDefaultExplorerHat) {
        const g = heroRig.customHatGroup;
        const type = hatDef.id !== 'default' ? hatDef.id : charDef.id;

        if (type === 'knight') {
          const helmMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.65 });
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), helmMat);
          dome.position.y = 0.03;
          g.add(dome);
          const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 }));
          visor.position.set(0, 0.01, 0.17);
          g.add(visor);
          const plume = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.7 }));
          plume.position.set(0, 0.25, -0.05);
          plume.rotation.x = -0.35;
          g.add(plume);
        } else if (type === 'ninja') {
          const hoodMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
          const hood = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), hoodMat);
          hood.position.y = 0.02;
          g.add(hood);
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 6, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 }));
          band.rotation.x = Math.PI / 2;
          band.position.y = 0.08;
          g.add(band);
          const knot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.04), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 }));
          knot.position.set(0.06, 0.04, -0.24);
          knot.rotation.z = -0.3;
          g.add(knot);
        } else if (type === 'wizard' || type === 'star_hat') {
          const col = type === 'star_hat' ? 0x312e81 : 0x5b21b6;
          const trimCol = type === 'star_hat' ? 0xfde047 : 0xf59e0b;
          const wizMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 });
          const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.035, 14), wizMat);
          brim.position.y = 0.08;
          g.add(brim);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 12), wizMat);
          cone.position.set(0, 0.34, -0.04);
          cone.rotation.x = -0.18;
          g.add(cone);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.026, 6, 14), new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.35, metalness: 0.6 }));
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.11;
          g.add(ring);
          if (type === 'star_hat') {
            const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
            star.position.set(0, 0.28, 0.14);
            g.add(star);
          }
        } else if (type === 'crown') {
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.12, 12), goldMat);
          base.position.y = 0.16;
          g.add(base);
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 5), goldMat);
            spike.position.set(Math.cos(a) * 0.18, 0.25, Math.sin(a) * 0.18);
            g.add(spike);
          }
          const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          ruby.position.set(0, 0.17, 0.21);
          g.add(ruby);
        } else if (type === 'viking') {
          const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.65 });
          const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), steelMat);
          dome.position.y = 0.04;
          g.add(dome);
          [-1, 1].forEach(side => {
            const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), hornMat);
            horn.position.set(side * 0.24, 0.19, 0);
            horn.rotation.z = -side * 0.75;
            g.add(horn);
          });
        } else if (type === 'snow_hood') {
          const hoodMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 });
          const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), hoodMat);
          cap.position.y = 0.05;
          g.add(cap);
          const trim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.045, 6, 16), furMat);
          trim.rotation.x = Math.PI / 2;
          trim.position.y = 0.08;
          g.add(trim);
          const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), furMat);
          pom.position.set(0, 0.30, -0.05);
          g.add(pom);
        }
      }
    }
  }

  // =========================================================================
  // 2. LIGHTWEIGHT PER-AREA WEATHER SYSTEM (Single GPU Points Buffer)
  // =========================================================================
  const WeatherSystem = {
    points: null,
    count: 46,
    type: 'LEAVES',
    data: [],

    clear(scene) {
      if (this.points && scene) {
        scene.remove(this.points);
        this.points.geometry.dispose();
        this.points.material.dispose();
      }
      this.points = null;
      this.data = [];
    },

    init(scene, weatherType, quality, towerRadius) {
      this.clear(scene);
      if (quality === 'low') return; // Zero particles in Ringan mode for extra FPS

      this.type = weatherType || 'LEAVES';
      const count = quality === 'high' ? 54 : 38;
      this.count = count;
      const baseR = (towerRadius || 5.0) + 0.35;

      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      this.data = [];

      const palettes = {
        LEAVES: [0x65a30d, 0x84cc16, 0xd97706, 0x22c55e],
        SNOW: [0xffffff, 0xe0f2fe, 0xbae6fd],
        EMBERS: [0xf97316, 0xfacc15, 0xef4444],
        LIGHT: [0xfef08a, 0xfde047, 0xffffff],
        SHADOW: [0xc084fc, 0x9333ea, 0xe879f9]
      };
      const pal = palettes[this.type] || palettes.LEAVES;
      const tmpColor = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = baseR + Math.random() * 3.8;
        const yOff = (Math.random() - 0.35) * 18.0;
        const speed = 0.9 + Math.random() * 1.4;
        const drift = (Math.random() - 0.5) * 0.45;
        this.data.push({ ang, rad, yOff, speed, drift, phase: Math.random() * Math.PI * 2 });

        positions[i * 3] = Math.cos(ang) * rad;
        positions[i * 3 + 1] = yOff;
        positions[i * 3 + 2] = Math.sin(ang) * rad;

        tmpColor.setHex(pal[i % pal.length]);
        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const sizeMap = { LEAVES: 0.28, SNOW: 0.20, EMBERS: 0.24, LIGHT: 0.26, SHADOW: 0.30 };
      const mat = new THREE.PointsMaterial({
        size: sizeMap[this.type] || 0.24,
        vertexColors: true,
        transparent: true,
        opacity: this.type === 'SHADOW' ? 0.65 : 0.85,
        depthWrite: false
      });

      this.points = new THREE.Points(geo, mat);
      this.points.frustumCulled = false;
      scene.add(this.points);
    },

    update(dt, playerY, time) {
      if (!this.points) return;
      const posAttr = this.points.geometry.attributes.position;
      const arr = posAttr.array;
      const rising = (this.type === 'EMBERS' || this.type === 'LIGHT');
      const orbiting = (this.type === 'SHADOW');

      for (let i = 0; i < this.count; i++) {
        const p = this.data[i];
        if (orbiting) {
          p.ang += dt * (0.28 + p.speed * 0.14);
          p.yOff += Math.sin(time * 1.4 + p.phase) * dt * 0.5;
        } else if (rising) {
          p.yOff += dt * p.speed * 1.6;
          p.ang += dt * p.drift * 0.35;
          if (p.yOff > 11.0) p.yOff = -7.0;
        } else {
          p.yOff -= dt * p.speed * (this.type === 'SNOW' ? 1.1 : 1.35);
          p.ang += dt * (p.drift * 0.45 + Math.sin(time * 2.0 + p.phase) * 0.12);
          if (p.yOff < -7.0) p.yOff = 11.0;
        }

        const r = p.rad + Math.sin(time * 1.5 + p.phase) * 0.35;
        arr[i * 3] = Math.cos(p.ang) * r;
        arr[i * 3 + 1] = playerY + p.yOff;
        arr[i * 3 + 2] = Math.sin(p.ang) * r;
      }
      posAttr.needsUpdate = true;
    }
  };

  // =========================================================================
  // 3. RISING LAVA SYSTEM (Mode: LAVA_RUSH)
  // =========================================================================
  const LavaSystem = {
    active: false,
    group: null,
    lavaY: -5.0,
    riseSpeed: 0.52,
    ringMesh: null,
    crestMesh: null,

    clear(scene) {
      if (this.group && scene) {
        scene.remove(this.group);
      }
      this.group = null;
      this.ringMesh = null;
      this.crestMesh = null;
      this.active = false;
    },

    init(scene, towerNum, towerRadius) {
      this.clear(scene);
      this.active = true;
      this.lavaY = -4.6;
      this.riseSpeed = Math.min(0.84, 0.48 + (towerNum - 1) * 0.055);
      const tr = towerRadius || 5.0;

      const g = new THREE.Group();
      // Main molten ring wrapping the tower
      const ringGeo = new THREE.CylinderGeometry(tr + 4.8, tr + 5.4, 2.2, 24, 1, false);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xea580c,
        transparent: true,
        opacity: 0.92
      });
      this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
      this.ringMesh.position.y = -1.1;
      g.add(this.ringMesh);

      // Glowing yellow-orange lava crest torus right at the walk path radius
      const crestGeo = new THREE.TorusGeometry(tr + 0.72, 0.44, 8, 28);
      const crestMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.88
      });
      this.crestMesh = new THREE.Mesh(crestGeo, crestMat);
      this.crestMesh.rotation.x = Math.PI / 2;
      g.add(this.crestMesh);

      // Subtle rising heat shimmer halo
      const haloGeo = new THREE.CylinderGeometry(tr + 2.4, tr + 3.0, 1.35, 20, 1, true);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.7;
      g.add(halo);

      g.position.y = this.lavaY;
      this.group = g;
      scene.add(g);
    },

    update(dt, time, ctx) {
      if (!this.active || !this.group) {
        return { active: false, distance: 99, danger: false };
      }

      const player = ctx.player;
      // Rise steadily; smoothly catch up if player climbs very far ahead (>15m)
      let speed = this.riseSpeed;
      const gap = player.y - this.lavaY;
      if (gap > 15.0) speed += 0.9;
      this.lavaY += speed * dt;

      this.group.position.y = this.lavaY;
      if (this.crestMesh) {
        this.crestMesh.rotation.z = time * 0.45;
        const pulse = 1.0 + Math.sin(time * 5.0) * 0.035;
        this.crestMesh.scale.set(pulse, pulse, 1.0);
      }

      // Check lava contact with player
      if (player.y <= this.lavaY + 0.55) {
        if ((player.invulnerableTimer || 0) <= 0) {
          if (ctx.onLavaBurn) ctx.onLavaBurn();
        }
        // Launch surviving player cleanly upward out of lava AFTER handleTrapDamage recoil
        if (player.lives > 0 && !player.isRespawning) {
          player.vy = 19.5;
          player.isGrounded = false;
          player.groundPlatformId = null;
          player.isBouncing = true;
        }
      }

      const dist = Math.max(0, player.y - this.lavaY);
      return {
        active: true,
        lavaY: this.lavaY,
        distance: dist,
        danger: dist < 5.5
      };
    }
  };

  // =========================================================================
  // 4. MINI-PUZZLES & SECRET PATHS (Key + Locked Cave, Lever + Secret Bridge, Branch Gems)
  // =========================================================================
  const PuzzleSystem = {
    group: null,
    goldKey: null,
    lockedVault: null,
    lever: null,
    secretBridge: null,
    secretGems: [],
    branchGems: [],
    vaultHintCooldown: 0,

    clear(scene) {
      if (this.group && scene) {
        scene.remove(this.group);
      }
      this.group = null;
      this.goldKey = null;
      this.lockedVault = null;
      this.lever = null;
      this.secretBridge = null;
      this.secretGems = [];
      this.branchGems = [];
      this.vaultHintCooldown = 0;
    },

    init(scene, platforms, walkRadius, towerRadius, stepY, biomeId) {
      this.clear(scene);
      const g = new THREE.Group();
      this.group = g;
      scene.add(g);

      const R = walkRadius || 10.2;
      const TR = towerRadius || 8.4;

      // Helper: find a platform closest to target floor height so puzzles sit on real reachable spots
      const pickPlatformNearFloor = (targetFloor) => {
        const targetY = targetFloor * stepY;
        let best = null;
        let bestD = 999;
        for (let i = 0; i < platforms.length; i++) {
          const p = platforms[i];
          if (p.type === 'CRUMBLE' || p.type === 'SPIKE') continue;
          const d = Math.abs(p.y - targetY);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        return best;
      };

      // --- A. GOLD KEY (around Floor 4-5) ---
      const keyPlat = pickPlatformNearFloor(4.5);
      if (keyPlat) {
        const keyAngle = keyPlat.angle;
        const keyY = keyPlat.y + 1.15;
        const keyGroup = new THREE.Group();

        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.45,
          roughness: 0.22,
          metalness: 0.85
        });
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.055, 8, 14), goldMat);
        bow.position.y = 0.22;
        keyGroup.add(bow);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.48, 8), goldMat);
        shaft.position.y = -0.14;
        keyGroup.add(shaft);
        const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.055), goldMat);
        tooth1.position.set(0.08, -0.26, 0);
        keyGroup.add(tooth1);
        const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.055), goldMat);
        tooth2.position.set(0.07, -0.35, 0);
        keyGroup.add(tooth2);
        keyGroup.add(makeGlowHalo(0.55, 0xfef08a, 0.24));

        keyGroup.position.set(Math.cos(keyAngle) * R, keyY, Math.sin(keyAngle) * R);
        g.add(keyGroup);
        this.goldKey = { mesh: keyGroup, angle: keyAngle, y: keyY, collected: false };
      }

      // --- B. LOCKED CAVE VAULT (around Floor 9-10) ---
      const vaultPlat = pickPlatformNearFloor(9.5);
      if (vaultPlat) {
        const vAngle = vaultPlat.angle;
        const vY = vaultPlat.y + 0.17;
        const vaultGroup = new THREE.Group();

        // Embedded stone alcove arch inside tower wall
        const archMat = new THREE.MeshStandardMaterial({ color: 0x3b332b, roughness: 0.92 });
        const darkMat = new THREE.MeshBasicMaterial({ color: 0x120e0b });
        const backHole = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.75, 0.9), darkMat);
        backHole.position.set(0, 0.9, -0.4);
        vaultGroup.add(backHole);

        const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.22, 8, 14, Math.PI), archMat);
        archRing.position.set(0, 0.95, 0.05);
        vaultGroup.add(archRing);

        // Golden Royal Chest inside
        const chestBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, 0.56, 0.62),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55, metalness: 0.25 })
        );
        chestBase.position.set(0, 0.30, 0.15);
        vaultGroup.add(chestBase);

        const chestTrim = new THREE.Mesh(
          new THREE.BoxGeometry(0.96, 0.14, 0.66),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 })
        );
        chestTrim.position.set(0, 0.54, 0.15);
        vaultGroup.add(chestTrim);

        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.58, -0.15);
        const chestLid = new THREE.Mesh(
          new THREE.BoxGeometry(0.94, 0.28, 0.64),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.35 })
        );
        chestLid.position.set(0, 0.12, 0.30);
        lidPivot.add(chestLid);
        vaultGroup.add(lidPivot);

        // Floating Golden Padlock Icon in front
        const lockGroup = new THREE.Group();
        const lockMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xb45309,
          emissiveIntensity: 0.5,
          metalness: 0.8,
          roughness: 0.25
        });
        const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.12), lockMat);
        lockGroup.add(lockBody);
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12, Math.PI), lockMat);
        shackle.position.y = 0.14;
        lockGroup.add(shackle);
        lockGroup.position.set(0, 1.38, 0.52);
        vaultGroup.add(lockGroup);

        const radialDist = TR - 0.05;
        vaultGroup.position.set(Math.cos(vAngle) * radialDist, vY, Math.sin(vAngle) * radialDist);
        vaultGroup.rotation.y = Math.atan2(Math.cos(vAngle), Math.sin(vAngle));
        g.add(vaultGroup);

        this.lockedVault = {
          mesh: vaultGroup,
          lidPivot,
          lockGroup,
          angle: vAngle,
          y: vY,
          opened: false
        };
      }

      // --- C. STONE LEVER + SECRET RUNIC BRIDGE (around Floor 6-7) ---
      const leverPlat = pickPlatformNearFloor(6.8);
      if (leverPlat) {
        const lAngle = leverPlat.angle;
        const lY = leverPlat.y + 0.17;
        const leverGroup = new THREE.Group();

        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
        const runeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const ped = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.52), stoneMat);
        ped.position.y = 0.18;
        leverGroup.add(ped);

        const runeBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.54), runeMat);
        runeBar.position.y = 0.22;
        leverGroup.add(runeBar);

        const armPivot = new THREE.Group();
        armPivot.position.y = 0.32;
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.82, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
        stick.position.y = 0.40;
        armPivot.add(stick);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        knob.position.y = 0.82;
        armPivot.add(knob);
        armPivot.rotation.z = 0.58;
        leverGroup.add(armPivot);

        leverGroup.position.set(Math.cos(lAngle) * (R - 0.55), lY, Math.sin(lAngle) * (R - 0.55));
        leverGroup.rotation.y = -lAngle;
        g.add(leverGroup);

        this.lever = {
          mesh: leverGroup,
          armPivot,
          knob,
          runeBar,
          angle: lAngle,
          y: lY,
          activated: false,
          bridgeCenterAngle: lAngle + 0.52,
          bridgeY: lY + 0.75
        };

        // Create hidden Secret Bridge (solid platform only added when lever activated)
        const bAng = this.lever.bridgeCenterAngle;
        const bY = this.lever.bridgeY;
        const bridgeGroup = new THREE.Group();
        const bridgeMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.86,
          roughness: 0.3
        });

        // Curved glowing 3-slab runic bridge (top surface matches plat.y + 0.17 collision height)
        for (let s = -1; s <= 1; s++) {
          const sa = bAng + s * 0.16;
          const slab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 1.45), bridgeMat);
          slab.position.set(Math.cos(sa) * R, bY, Math.sin(sa) * R);
          slab.rotation.y = -sa;
          bridgeGroup.add(slab);
        }
        bridgeGroup.visible = false;
        g.add(bridgeGroup);

        this.secretBridge = {
          group: bridgeGroup,
          angle: bAng,
          y: bY,
          width: 0.54,
          active: false,
          platformRef: null
        };

        // 4 Glowing Gems on the secret bridge
        const gemGeo = new THREE.OctahedronGeometry(0.24, 0);
        const gemMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.6,
          roughness: 0.15,
          metalness: 0.4
        });
        for (let k = -1.5; k <= 1.5; k += 1.0) {
          const ga = bAng + k * 0.12;
          const gem = new THREE.Mesh(gemGeo, gemMat);
          gem.position.set(Math.cos(ga) * R, bY + 0.78, Math.sin(ga) * R);
          gem.visible = false;
          g.add(gem);
          this.secretGems.push({ mesh: gem, angle: ga, y: bY + 0.78, collected: false });
        }
      }

      // --- D. RISK/REWARD BRANCH GEM LEDGE (around Floor 11-12) ---
      const brPlat = pickPlatformNearFloor(11.8);
      if (brPlat) {
        const brAng = brPlat.angle + 0.42;
        const brY = brPlat.y + 1.25;
        const ledgeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65, metalness: 0.2 });
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.34, 2.50), ledgeMat);
        ledge.position.set(Math.cos(brAng) * R, brY, Math.sin(brAng) * R);
        ledge.rotation.y = -brAng;
        g.add(ledge);

        // Register branch ledge as full solid walkable platform matching index.html schema
        platforms.push({
          id: 910,
          floor: 12,
          baseAngle: brAng,
          angle: brAng,
          y: brY,
          arcWidth: 0.38,
          type: 'STONE',
          mesh: ledge,
          moveSpeed: 0,
          moveRange: 0,
          moveTime: 0,
          deltaAngle: 0,
          isDestroyed: false,
          hasGivenSmashCoin: false,
          crumbleTimer: 0,
          wobbleTimer: 0,
          respawnTimer: 0,
          isVanished: false,
          isCheckpoint: false
        });

        const rubyGeo = new THREE.OctahedronGeometry(0.25, 0);
        const rubyMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xbe123c,
          emissiveIntensity: 0.55,
          roughness: 0.18
        });
        for (let m = -1; m <= 1; m++) {
          const ga = brAng + m * 0.08;
          const gem = new THREE.Mesh(rubyGeo, rubyMat);
          gem.position.set(Math.cos(ga) * R, brY + 0.78, Math.sin(ga) * R);
          g.add(gem);
          this.branchGems.push({ mesh: gem, angle: ga, y: brY + 0.78, collected: false });
        }
      }
    },

    update(dt, time, ctx) {
      const player = ctx.player;
      if (this.vaultHintCooldown > 0) this.vaultHintCooldown -= dt;

      // 1. Gold Key
      if (this.goldKey && !this.goldKey.collected) {
        this.goldKey.mesh.rotation.y = time * 2.4;
        this.goldKey.mesh.position.y = this.goldKey.y + Math.sin(time * 3.5) * 0.18;
        const da = Math.abs(angleDiff(player.angle, this.goldKey.angle));
        const dy = Math.abs((player.y + 0.65) - this.goldKey.y);
        if (da < 0.22 && dy < 1.35) {
          this.goldKey.collected = true;
          this.goldKey.mesh.visible = false;
          if (ctx.onGoldKeyCollected) ctx.onGoldKeyCollected();
        }
      }

      // 2. Locked Cave Vault
      if (this.lockedVault) {
        if (!this.lockedVault.opened) {
          this.lockedVault.lockGroup.position.y = 1.38 + Math.sin(time * 3.2) * 0.10;
          this.lockedVault.lockGroup.rotation.y = Math.sin(time * 2.0) * 0.25;
          const da = Math.abs(angleDiff(player.angle, this.lockedVault.angle));
          const dy = Math.abs(player.y - this.lockedVault.y);
          if (da < 0.26 && dy < 1.55) {
            if (ctx.hasGoldKey) {
              this.lockedVault.opened = true;
              this.lockedVault.lockGroup.visible = false;
              this.lockedVault.lidPivot.rotation.x = -1.18;
              if (ctx.onLockedVaultOpened) ctx.onLockedVaultOpened(this.lockedVault.angle, this.lockedVault.y);
            } else if (this.vaultHintCooldown <= 0) {
              this.vaultHintCooldown = 4.0;
              if (ctx.showToast) ctx.showToast('🔒 CARI KUNCI EMAS DI LANTAI BAWAH!');
            }
          }
        }
      }

      // 3. Stone Lever -> Secret Bridge
      if (this.lever && !this.lever.activated) {
        const da = Math.abs(angleDiff(player.angle, this.lever.angle));
        const dy = Math.abs(player.y - this.lever.y);
        if (da < 0.24 && dy < 1.35) {
          this.lever.activated = true;
          this.lever.armPivot.rotation.z = -0.58;
          this.lever.knob.material.color.setHex(0x4ade80);
          this.lever.runeBar.material.color.setHex(0x4ade80);

          if (this.secretBridge && !this.secretBridge.active) {
            this.secretBridge.active = true;
            this.secretBridge.group.visible = true;
            this.secretGems.forEach(sg => { sg.mesh.visible = true; });
            if (ctx.platforms) {
              const platObj = {
                id: 905,
                floor: 8,
                baseAngle: this.secretBridge.angle,
                angle: this.secretBridge.angle,
                y: this.secretBridge.y,
                arcWidth: 0.54,
                type: 'STONE',
                mesh: this.secretBridge.group,
                moveSpeed: 0,
                moveRange: 0,
                moveTime: 0,
                deltaAngle: 0,
                isDestroyed: false,
                hasGivenSmashCoin: false,
                crumbleTimer: 0,
                wobbleTimer: 0,
                respawnTimer: 0,
                isVanished: false,
                isCheckpoint: false
              };
              ctx.platforms.push(platObj);
              this.secretBridge.platformRef = platObj;
            }
          }
          if (ctx.onLeverActivated) ctx.onLeverActivated(this.lever.angle, this.lever.y);
        }
      }

      // 4. Secret Bridge Gems + Branch Gems
      const collectGemList = (list, coinVal, scoreVal) => {
        for (let i = 0; i < list.length; i++) {
          const gem = list[i];
          if (gem.collected || !gem.mesh.visible) continue;
          gem.mesh.rotation.y = time * 2.8 + i;
          gem.mesh.position.y = gem.y + Math.sin(time * 3.5 + i) * 0.14;
          const da = Math.abs(angleDiff(player.angle, gem.angle));
          const dy = Math.abs((player.y + 0.65) - gem.y);
          const pullR = ctx.magnetRadius || 0;
          if (pullR > 0 && da < 0.45 && dy < 2.5) {
            gem.angle += angleDiff(player.angle, gem.angle) * Math.min(1, dt * 8.0);
            gem.y += ((player.y + 0.75) - gem.y) * Math.min(1, dt * 8.0);
            gem.mesh.position.set(Math.cos(gem.angle) * (ctx.walkRadius || 10.2), gem.y, Math.sin(gem.angle) * (ctx.walkRadius || 10.2));
          }
          if (da < 0.22 && dy < 1.35) {
            gem.collected = true;
            gem.mesh.visible = false;
            if (ctx.onSecretGemCollected) ctx.onSecretGemCollected(coinVal, scoreVal, gem.mesh.position);
          }
        }
      };
      collectGemList(this.secretGems, 4, 300);
      collectGemList(this.branchGems, 4, 300);
    }
  };

  // =========================================================================
  // 5. INTERACTIVE 3D BOSS FIGHT SYSTEM (5 Unique Kingdom Bosses)
  // =========================================================================
  const BossSystem = {
    active: false,
    engaged: false,
    defeated: false,
    def: null,
    group: null,
    coreMesh: null,
    targetRing: null,
    leftArm: null,
    rightArm: null,
    wingL: null,
    wingR: null,
    bossChest: null,
    hp: 4,
    maxHp: 4,
    angle: 0,
    summitY: 28.5,
    walkRadius: 10.2,
    state: 'DORMANT', // DORMANT, IDLE, TELEGRAPH, ATTACK, EXHAUSTED, HURT, DEFEATED
    stateTimer: 0,
    attackIndex: 0,
    projectiles: [],
    shockwaves: [],
    hurtFlash: 0,

    clear(scene) {
      if (this.group && scene) scene.remove(this.group);
      if (this.bossChest && scene) scene.remove(this.bossChest);
      this.projectiles.forEach(p => { if (scene) scene.remove(p.mesh); });
      this.shockwaves.forEach(s => { if (scene) scene.remove(s.mesh); });
      this.projectiles = [];
      this.shockwaves = [];
      this.group = null;
      this.bossChest = null;
      this.coreMesh = null;
      this.targetRing = null;
      this.active = false;
      this.engaged = false;
      this.defeated = false;
      this.state = 'DORMANT';
    },

    isPortalLocked() {
      return this.active && !this.defeated;
    },

    getHudState() {
      if (!this.active || !this.engaged || this.defeated) {
        return { visible: false };
      }
      return {
        visible: true,
        name: this.def.name,
        subtitle: this.def.subtitle,
        hp: this.hp,
        maxHp: this.maxHp,
        phase: this.hp <= 2 ? 2 : 1,
        state: this.state,
        vulnerable: this.state === 'EXHAUSTED'
      };
    },

    init(scene, biomeId, summitY, portalAngle, walkRadius) {
      this.clear(scene);
      const idx = ((biomeId - 1) % BOSS_DEFS.length + BOSS_DEFS.length) % BOSS_DEFS.length;
      this.def = BOSS_DEFS[idx];
      this.active = true;
      this.engaged = false;
      this.defeated = false;
      this.maxHp = 4;
      this.hp = 4;
      this.summitY = summitY;
      this.walkRadius = walkRadius || 10.2;
      this.portalAngle = portalAngle;
      this.angle = portalAngle + 0.55;
      this.state = 'DORMANT';
      this.stateTimer = 0;
      this.attackIndex = 0;
      this.hurtFlash = 0;

      const root = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: this.def.bodyColor,
        roughness: 0.52,
        metalness: this.def.style === 'SKY' ? 0.55 : 0.25
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: this.def.accentColor,
        roughness: 0.4,
        metalness: 0.35
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      // Sculpted Torso
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), bodyMat);
      torso.scale.set(1.15, 1.28, 0.92);
      torso.position.y = 1.45;
      root.add(torso);

      // Shoulders / Armor / Crown depending on Boss Style
      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), bodyMat);
      head.position.set(0, 2.75, 0.12);
      root.add(head);

      // Glowing Eyes
      [-0.24, 0.24].forEach(ex => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
        eye.position.set(ex, 2.82, 0.68);
        root.add(eye);
      });

      if (this.def.style === 'GOLEM') {
        [-1.15, 1.15].forEach(sx => {
          const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), accentMat);
          sh.position.set(sx, 2.35, 0);
          root.add(sh);
        });
      } else if (this.def.style === 'DRAGON' || this.def.style === 'SKY') {
        const wingGeo = new THREE.ConeGeometry(0.75, 2.25, 4);
        this.wingL = new THREE.Mesh(wingGeo, accentMat);
        this.wingL.position.set(-1.45, 2.05, -0.35);
        this.wingL.rotation.z = 1.15;
        root.add(this.wingL);

        this.wingR = new THREE.Mesh(wingGeo, accentMat);
        this.wingR.position.set(1.45, 2.05, -0.35);
        this.wingR.rotation.z = -1.15;
        root.add(this.wingR);

        if (this.def.style === 'SKY') {
          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          halo.position.set(0, 3.35, -0.2);
          root.add(halo);
        }
      } else if (this.def.style === 'MAGMA' || this.def.style === 'SHADOW') {
        for (let h = -1; h <= 1; h++) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 6), accentMat);
          horn.position.set(h * 0.36, 3.45, 0.05);
          horn.rotation.z = -h * 0.35;
          root.add(horn);
        }
      }

      // Massive Expressive Arms / Fists
      const fistGeo = new THREE.DodecahedronGeometry(0.52, 0);
      this.leftArm = new THREE.Mesh(fistGeo, accentMat);
      this.leftArm.position.set(-1.45, 1.35, 0.55);
      root.add(this.leftArm);

      this.rightArm = new THREE.Mesh(fistGeo, accentMat);
      this.rightArm.position.set(1.45, 1.35, 0.55);
      root.add(this.rightArm);

      // Glowing Weak-Point Crystal Core on chest/forehead
      const coreMat = new THREE.MeshStandardMaterial({
        color: this.def.coreColor,
        emissive: this.def.coreColor,
        emissiveIntensity: 0.75,
        roughness: 0.15
      });
      this.coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), coreMat);
      this.coreMesh.position.set(0, 1.55, 0.98);
      root.add(this.coreMesh);

      // Pulsing target ring shown when EXHAUSTED (SMASH indicator!)
      this.targetRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.09, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.92 })
      );
      this.targetRing.position.set(0, 1.55, 1.05);
      this.targetRing.visible = false;
      root.add(this.targetRing);

      root.position.set(
        Math.cos(this.angle) * this.walkRadius,
        this.summitY + 1.0,
        Math.sin(this.angle) * this.walkRadius
      );
      root.rotation.y = Math.atan2(Math.cos(this.angle), Math.sin(this.angle));
      this.group = root;
      scene.add(root);
    },

    _spawnProjectile(scene, dirSign, speed) {
      const mesh = new THREE.Group();
      const orb = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: this.def.projColor,
          emissive: this.def.accentColor,
          emissiveIntensity: 0.65,
          roughness: 0.3
        })
      );
      mesh.add(orb);
      mesh.add(makeGlowHalo(0.65, this.def.coreColor, 0.28));

      const ang = this.angle + dirSign * 0.15;
      const y = this.summitY + 1.1;
      mesh.position.set(Math.cos(ang) * this.walkRadius, y, Math.sin(ang) * this.walkRadius);
      scene.add(mesh);

      this.projectiles.push({
        mesh,
        angle: ang,
        y,
        angVel: dirSign * speed,
        life: 3.4
      });
    },

    _spawnShockwave(scene) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.9, 0.18, 8, 22),
        new THREE.MeshBasicMaterial({
          color: this.def.shockColor,
          transparent: true,
          opacity: 0.9
        })
      );
      ring.rotation.x = Math.PI / 2;
      const y = this.summitY + 0.35;
      ring.position.set(Math.cos(this.angle) * this.walkRadius, y, Math.sin(this.angle) * this.walkRadius);
      scene.add(ring);

      this.shockwaves.push({
        mesh: ring,
        originAngle: this.angle,
        y,
        radiusAng: 0.08,
        speedAng: this.hp <= 2 ? 0.52 : 0.42,
        maxAng: 1.05,
        hitPlayer: false
      });
    },

    _spawnDefeatChest(scene) {
      const cg = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.78, 0.92),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.3 })
      );
      base.position.y = 0.39;
      cg.add(base);
      const goldBand = new THREE.Mesh(
        new THREE.BoxGeometry(1.40, 0.18, 0.96),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 })
      );
      goldBand.position.y = 0.72;
      cg.add(goldBand);
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.34, 0.92),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45 })
      );
      lid.position.set(0, 1.05, -0.35);
      lid.rotation.x = -0.95;
      cg.add(lid);
      cg.add(makeGlowHalo(1.1, 0xfef08a, 0.25));

      cg.position.set(Math.cos(this.angle) * this.walkRadius, this.summitY + 0.17, Math.sin(this.angle) * this.walkRadius);
      cg.rotation.y = Math.atan2(Math.cos(this.angle), Math.sin(this.angle));
      this.bossChest = cg;
      scene.add(cg);
    },

    update(dt, time, ctx) {
      if (!this.active || !this.group) return;
      const player = ctx.player;
      const scene = ctx.scene;

      // Update active boss projectiles even after defeat
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.angle += pr.angVel * dt;
        pr.mesh.position.set(Math.cos(pr.angle) * this.walkRadius, pr.y + Math.sin(time * 8 + i) * 0.14, Math.sin(pr.angle) * this.walkRadius);
        pr.mesh.rotation.x += dt * 4.5;
        pr.mesh.rotation.y += dt * 3.5;

        const da = Math.abs(angleDiff(player.angle, pr.angle));
        const dy = Math.abs((player.y + 0.7) - pr.y);
        if (da < 0.16 && dy < 1.15 && !player.dashTimer) {
          pr.life = 0;
          if (ctx.onBossHazardHit) ctx.onBossHazardHit('Serangan Boss');
        }
        if (pr.life <= 0) {
          scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
      }

      // Update active shockwaves (jump over them!)
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radiusAng += sw.speedAng * dt;
        const sc = 1.0 + sw.radiusAng * 5.2;
        sw.mesh.scale.set(sc, sc, 1.0);
        sw.mesh.material.opacity = Math.max(0, 0.92 * (1.0 - sw.radiusAng / sw.maxAng));

        if (!sw.hitPlayer) {
          const da = Math.abs(angleDiff(player.angle, sw.originAngle));
          const dy = player.y - this.summitY;
          if (Math.abs(da - sw.radiusAng) < 0.11 && dy < 0.85 && dy > -0.6 && !player.dashTimer) {
            sw.hitPlayer = true;
            if (ctx.onBossHazardHit) ctx.onBossHazardHit('Gelombang Kejut Boss');
          }
        }
        if (sw.radiusAng >= sw.maxAng) {
          scene.remove(sw.mesh);
          this.shockwaves.splice(i, 1);
        }
      }

      if (this.defeated) {
        if (this.bossChest) {
          this.bossChest.rotation.y += dt * 0.4;
        }
        return;
      }

      // Engage boss when player climbs near Summit Floor 15
      if (!this.engaged) {
        this.group.position.y = this.summitY + 1.2 + Math.sin(time * 2.2) * 0.25;
        if (player.y >= this.summitY - 3.6) {
          this.engaged = true;
          this.state = 'IDLE';
          this.stateTimer = 1.4;
          if (ctx.showToast) ctx.showToast(`⚔️ ${this.def.name.toUpperCase()} MENGHADANG PUNCAK!`);
        }
        return;
      }

      // Disengage boss if player falls far below summit (e.g. respawned at checkpoint)
      if (this.engaged && player.y < this.summitY - 6.5) {
        this.engaged = false;
        this.state = 'DORMANT';
        this.stateTimer = 0;
        if (this.targetRing) this.targetRing.visible = false;
        return;
      }

      const phase2 = this.hp <= 2;
      this.stateTimer -= dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // Gently orbit boss near player while keeping boss strictly over Summit Floor 15 platform
      const diffToPlayer = angleDiff(player.angle, this.angle);
      if (this.state === 'IDLE' || this.state === 'TELEGRAPH') {
        const desiredOffset = diffToPlayer > 0 ? -0.42 : 0.42;
        const targetAngle = player.angle + desiredOffset;
        this.angle += angleDiff(targetAngle, this.angle) * Math.min(1, dt * (phase2 ? 1.8 : 1.25));
        const offFromPortal = angleDiff(this.angle, this.portalAngle);
        const maxBossArc = 0.92;
        if (offFromPortal > maxBossArc) this.angle = this.portalAngle + maxBossArc;
        else if (offFromPortal < -maxBossArc) this.angle = this.portalAngle - maxBossArc;
      }

      // Visual animations per state
      let hoverY = this.summitY + 1.35 + Math.sin(time * (phase2 ? 4.5 : 2.8)) * 0.26;
      if (this.state === 'TELEGRAPH') {
        this.leftArm.position.y = 2.55 + Math.sin(time * 16) * 0.14;
        this.rightArm.position.y = 2.55 + Math.cos(time * 16) * 0.14;
        this.coreMesh.material.emissive.setHex(0xef4444);
        this.targetRing.visible = false;
      } else if (this.state === 'EXHAUSTED') {
        hoverY = this.summitY + 0.35 + Math.sin(time * 6.0) * 0.08;
        this.leftArm.position.y = 0.75;
        this.rightArm.position.y = 0.75;
        this.coreMesh.material.emissive.setHex(0x4ade80);
        this.coreMesh.rotation.y += dt * 5.0;
        this.targetRing.visible = true;
        this.targetRing.rotation.z = time * 4.0;
        const pulse = 1.0 + Math.sin(time * 9.0) * 0.16;
        this.targetRing.scale.set(pulse, pulse, 1.0);
      } else if (this.state === 'HURT') {
        hoverY = this.summitY + 1.45;
        this.coreMesh.material.emissive.setHex(0xffffff);
        this.targetRing.visible = false;
      } else {
        this.leftArm.position.y = 1.35 + Math.sin(time * 3.0) * 0.22;
        this.rightArm.position.y = 1.35 + Math.cos(time * 3.0) * 0.22;
        this.coreMesh.material.emissive.setHex(this.def.coreColor);
        this.targetRing.visible = false;
      }

      if (this.wingL && this.wingR) {
        const flap = Math.sin(time * (phase2 ? 7.5 : 4.5)) * 0.32;
        this.wingL.rotation.z = 1.15 + flap;
        this.wingR.rotation.z = -1.15 - flap;
      }

      this.group.position.set(Math.cos(this.angle) * this.walkRadius, hoverY, Math.sin(this.angle) * this.walkRadius);
      this.group.rotation.y = Math.atan2(Math.cos(this.angle), Math.sin(this.angle));
      if (this.hurtFlash > 0) {
        this.group.scale.setScalar(1.0 + Math.sin(time * 40) * 0.08);
      } else {
        this.group.scale.setScalar(1.0);
      }

      // Check Player SMASH Hit on Vulnerable Boss!
      if (this.state === 'EXHAUSTED') {
        const da = Math.abs(angleDiff(player.angle, this.angle));
        const dy = Math.abs(player.y - this.summitY);
        const smashActive = player.isSmashing || (player.recentSmashTimer && player.recentSmashTimer > 0);
        if (smashActive && da < 0.62 && dy < 3.6) {
          this.hp -= 1;
          this.hurtFlash = 0.55;
          player.vy = 13.8;
          player.isGrounded = false;
          player.groundPlatformId = null;
          player.isSmashing = false;
          player.recentSmashTimer = 0;
          player.invulnerableTimer = Math.max(player.invulnerableTimer || 0, 1.2);

          if (this.hp <= 0) {
            this.defeated = true;
            this.state = 'DEFEATED';
            this.group.visible = false;
            this._spawnDefeatChest(scene);
            if (ctx.onBossDefeated) ctx.onBossDefeated(this.def, this.group.position);
            return;
          } else {
            this.state = 'HURT';
            this.stateTimer = 0.95;
            if (ctx.onBossDamaged) ctx.onBossDamaged(this.hp, this.maxHp, this.group.position);
            return;
          }
        }
      }

      // Boss AI State Transitions
      if (this.stateTimer <= 0) {
        if (this.state === 'IDLE' || this.state === 'HURT') {
          this.state = 'TELEGRAPH';
          this.stateTimer = phase2 ? 0.85 : 1.05;
        } else if (this.state === 'TELEGRAPH') {
          this.state = 'ATTACK';
          this.attackIndex++;
          const dirToP = diffToPlayer >= 0 ? 1 : -1;
          if (this.attackIndex % 2 === 1) {
            this._spawnShockwave(scene);
            if (phase2) this._spawnProjectile(scene, dirToP, 0.95);
          } else {
            this._spawnProjectile(scene, dirToP, phase2 ? 1.12 : 0.88);
            this._spawnProjectile(scene, -dirToP, phase2 ? 1.05 : 0.82);
          }
          this.stateTimer = phase2 ? 1.25 : 1.45;
        } else if (this.state === 'ATTACK') {
          // After 2 attacks (or every attack in phase 1), boss gets exhausted and opens weak point!
          if (!phase2 || this.attackIndex % 2 === 0) {
            this.state = 'EXHAUSTED';
            this.stateTimer = 4.8;
            if (ctx.showToast) ctx.showToast('⚡ BOSS KELELAHAN! TEKAN SMASH DI DEKATNYA!');
          } else {
            this.state = 'IDLE';
            this.stateTimer = 0.9;
          }
        } else if (this.state === 'EXHAUSTED') {
          this.state = 'IDLE';
          this.stateTimer = phase2 ? 1.0 : 1.35;
        }
      }
    }
  };

  // =========================================================================
  // PUBLIC FACADE: window.AdventureSystems
  // =========================================================================
  const AdventureSystems = {
    Weather: WeatherSystem,
    Lava: LavaSystem,
    Puzzles: PuzzleSystem,
    Boss: BossSystem,
    applyCharacterVisuals,

    clear(scene) {
      WeatherSystem.clear(scene);
      LavaSystem.clear(scene);
      PuzzleSystem.clear(scene);
      BossSystem.clear(scene);
    },

    initForTower(opts) {
      const {
        scene,
        platforms,
        mode,
        biomeId,
        towerNum,
        weatherType,
        quality,
        walkRadius,
        towerRadius,
        stepY,
        summitY,
        portalAngle
      } = opts;

      this.clear(scene);
      WeatherSystem.init(scene, weatherType, quality, towerRadius);
      PuzzleSystem.init(scene, platforms, walkRadius, towerRadius, stepY, biomeId);

      if (mode === 'LAVA_RUSH') {
        LavaSystem.init(scene, towerNum, towerRadius);
      }

      // Boss appears at Summit Floor 15 in Adventure mode (every Kingdom) and every 3rd tower in Endless
      const shouldSpawnBoss = (mode === 'ADVENTURE') || (mode === 'ENDLESS' && towerNum % 3 === 0);
      if (shouldSpawnBoss) {
        BossSystem.init(scene, biomeId, summitY, portalAngle, walkRadius);
      }
    },

    update(dt, time, ctx) {
      WeatherSystem.update(dt, ctx.player.y, time);
      PuzzleSystem.update(dt, time, ctx);
      const lavaInfo = LavaSystem.update(dt, time, ctx);
      BossSystem.update(dt, time, ctx);
      return {
        lava: lavaInfo,
        boss: BossSystem.getHudState()
      };
    },

    isPortalLocked() {
      return BossSystem.isPortalLocked();
    }
  };

  global.AdventureSystems = AdventureSystems;
})(window);
