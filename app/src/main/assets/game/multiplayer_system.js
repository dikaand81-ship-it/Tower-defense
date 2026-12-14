/* ==========================================================================
   MENARA HARTA 3D — REAL-TIME MULTIPLAYER SYSTEM (FIRESTORE BRIDGE + 3D AVATARS)
   - Synchronizes 2-4 players in real time via AndroidMultiplayer bridge
   - Deterministic seeded tower generation so all players climb the same tower
   - Lightweight 3D remote player rigs with nameplates, cosmetics & smooth lerp
   - Parchment Lobby Browser, Room Code Creation/Join, Live Race Standings & Emotes
   ========================================================================== */
(function (global) {
  'use strict';

  const KINGDOM_NAMES = {
    1: 'Rimba Zamrud',
    2: 'Puncak Es',
    3: 'Benteng Lava',
    4: 'Kuil Langit',
    5: 'Menara Bayangan'
  };

  const CHAR_PALETTES = {
    explorer: { tunic: 0x1e6b45, cape: 0xb91c1c, hat: 0x9a4318, label: 'Penjelajah' },
    knight: { tunic: 0x64748b, cape: 0x1d4ed8, hat: 0x94a3b8, label: 'Ksatria' },
    ninja: { tunic: 0x1f2937, cape: 0xdc2626, hat: 0x111827, label: 'Ninja' },
    wizard: { tunic: 0x4c1d95, cape: 0xf59e0b, hat: 0x5b21b6, label: 'Penyihir' }
  };

  const CAPE_COLORS = {
    royal_gold: 0xeab308,
    frost_cape: 0x0ea5e9,
    shadow_cape: 0x7c3aed,
    magma_cape: 0xea580c
  };

  const HAT_COLORS = {
    snow_hood: 0x38bdf8,
    crown: 0xfacc15,
    viking: 0x64748b,
    star_hat: 0x312e81
  };

  function angleDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Deterministic Mulberry32 PRNG for synchronized multiplayer tower layouts
  function createSeededRandom(seed) {
    let a = (seed >>> 0) || 12345;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createNameplateTexture(name, floor, emote, isFinished) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 72;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, 256, 72);

    // Background pill
    ctx.fillStyle = isFinished ? 'rgba(20, 83, 45, 0.88)' : 'rgba(20, 15, 11, 0.84)';
    ctx.strokeStyle = isFinished ? '#4ade80' : '#f2c96b';
    ctx.lineWidth = 3;
    const x = 10, y = 16, w = 236, h = 44, r = 12;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const shortName = String(name || 'Pemain').slice(0, 12);
    const label = emote ? `${emote} ${shortName}` : (isFinished ? `🏆 ${shortName}` : `${shortName} • ${floor}F`);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#fffbeb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 38);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createRemoteAvatarMesh(playerData) {
    const pal = CHAR_PALETTES[playerData.charId] || CHAR_PALETTES.explorer;
    const capeHex = CAPE_COLORS[playerData.capeId] || pal.cape;
    const hatHex = HAT_COLORS[playerData.hatId] || pal.hat;

    const root = new THREE.Group();

    // Glowing floor indicator ring so other climbers stand out clearly
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.46, 18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    root.add(ring);

    const body = new THREE.Group();
    root.add(body);

    const tunicMat = new THREE.MeshStandardMaterial({ color: pal.tunic, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.75 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x2c1e16, roughness: 0.85 });
    const capeMat = new THREE.MeshStandardMaterial({ color: capeHex, roughness: 0.6, side: THREE.DoubleSide });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.45, metalness: playerData.hatId === 'crown' ? 0.7 : 0.15 });

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.44, 7);
    const leftLeg = new THREE.Mesh(legGeo, bootMat);
    leftLeg.position.set(-0.11, 0.24, 0);
    body.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, bootMat);
    rightLeg.position.set(0.11, 0.24, 0);
    body.add(rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.50, 8), tunicMat);
    torso.position.y = 0.68;
    body.add(torso);

    // Cape
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), capeMat);
    cape.position.set(0, 0.66, -0.22);
    cape.rotation.x = 0.22;
    body.add(cape);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.065, 0.058, 0.40, 6);
    const leftArm = new THREE.Mesh(armGeo, tunicMat);
    leftArm.position.set(-0.27, 0.72, 0);
    body.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, tunicMat);
    rightArm.position.set(0.27, 0.72, 0);
    body.add(rightArm);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), skinMat);
    head.position.y = 1.12;
    body.add(head);

    // Hat / Helmet / Crown
    let hatMesh;
    if (playerData.hatId === 'crown') {
      hatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.15, 8), hatMat);
      hatMesh.position.y = 1.32;
    } else if (playerData.charId === 'wizard' || playerData.hatId === 'star_hat') {
      hatMesh = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.46, 8), hatMat);
      hatMesh.position.y = 1.46;
    } else {
      hatMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
      hatMesh.position.y = 1.17;
    }
    body.add(hatMesh);

    // Floating Nameplate Sprite
    const tex = createNameplateTexture(playerData.displayName, playerData.floor || 1, playerData.emote || '', !!playerData.finished);
    const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const nameSprite = new THREE.Sprite(spriteMat);
    nameSprite.position.set(0, 1.92, 0);
    nameSprite.scale.set(2.15, 0.60, 1);
    root.add(nameSprite);

    return {
      root,
      body,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      cape,
      nameSprite,
      lastLabelKey: `${playerData.displayName}|${playerData.floor || 1}|${playerData.emote || ''}|${!!playerData.finished}`,
      curAngle: Number(playerData.angle) || 0,
      curY: Number(playerData.posY) || 0.17,
      curFacing: Number(playerData.facingAngle) || 0,
      targetAngle: Number(playerData.angle) || 0,
      targetY: Number(playerData.posY) || 0.17,
      targetFacing: Number(playerData.facingAngle) || 0,
      grounded: playerData.grounded !== false,
      animPhase: Math.random() * 6.28
    };
  }

  const MultiplayerSystem = {
    state: {
      uid: '',
      displayName: 'Petualang',
      mpWins: 0,
      mpRaces: 0,
      isBusy: false,
      error: null,
      room: null,
      players: [],
      publicRooms: []
    },
    inMatch: false,
    activeMatchRoomCode: null,
    matchStartedSeed: null,
    finishShownForRoom: null,
    localFinished: false,
    pendingEmote: '',
    emoteClearTimer: 0,
    syncAccum: 0,
    lastSentFloor: 1,
    remoteAvatars: {}, // uid -> avatar obj
    sceneRef: null,
    callbacks: null,

    // Lobby form draft values
    draftKingdomId: 1,
    draftGameMode: 'RACE',
    draftPublicRoom: true,

    init(callbacks) {
      this.callbacks = callbacks || {};
      this._hydrateAccountFromBridge();
      this._bindLobbyUI();
      this._renderLobbyUI();
      this._updateMenuAccountChip();
    },

    isAvailable() {
      return typeof window.AndroidMultiplayer !== 'undefined' && window.AndroidMultiplayer !== null;
    },

    isActiveMatch() {
      return this.inMatch && this.state.room && this.state.room.status !== 'WAITING';
    },

    _hydrateAccountFromBridge() {
      if (!this.isAvailable()) return;
      try {
        const raw = window.AndroidMultiplayer.getAccountInfo();
        if (raw) {
          const info = JSON.parse(raw);
          this.state.uid = info.uid || '';
          this.state.displayName = info.displayName || 'Petualang';
          this.state.mpWins = info.mpWins || 0;
          this.state.mpRaces = info.mpRaces || 0;
        }
      } catch (e) {}
    },

    _getEquippedCosmetics() {
      if (window.GameProgression && GameProgression.data) {
        return {
          charId: GameProgression.data.equippedChar || 'explorer',
          hatId: GameProgression.data.equippedHat || 'default',
          capeId: GameProgression.data.equippedCape || 'default'
        };
      }
      return { charId: 'explorer', hatId: 'default', capeId: 'default' };
    },

    runWithSeed(seed, fn) {
      if (!seed) return fn();
      const origRandom = Math.random;
      Math.random = createSeededRandom(seed);
      try {
        return fn();
      } finally {
        Math.random = origRandom;
      }
    },

    // Called from Kotlin MainActivity whenever Firestore session changes
    onNativeState(nextState) {
      if (!nextState) return;
      const prevRoom = this.state.room;
      this.state = {
        uid: nextState.uid || this.state.uid,
        displayName: nextState.displayName || this.state.displayName,
        mpWins: nextState.mpWins || 0,
        mpRaces: nextState.mpRaces || 0,
        isBusy: !!nextState.isBusy,
        error: nextState.error || null,
        room: nextState.room || null,
        players: Array.isArray(nextState.players) ? nextState.players : [],
        publicRooms: Array.isArray(nextState.publicRooms) ? nextState.publicRooms : []
      };

      this._updateMenuAccountChip();
      this._renderLobbyUI();

      const room = this.state.room;
      if (!room) {
        if (this.inMatch) {
          this.inMatch = false;
          this.activeMatchRoomCode = null;
          this.clearAvatars();
          this._updateRaceHud();
          if (this.callbacks && this.callbacks.onRoomClosedDuringMatch) {
            this.callbacks.onRoomClosedDuringMatch(this.state.error || 'Ruang ditutup oleh Host.');
          }
        }
        return;
      }

      // Sync draft settings when Host or guest is in WAITING room
      if (room.status === 'WAITING') {
        this.draftKingdomId = Number(room.kingdomId) || 1;
        this.draftGameMode = room.gameMode || 'RACE';
        this.draftPublicRoom = !!room.publicRoom;
      }

      // Auto-launch 3D match when room transitions to PLAYING!
      if (room.status === 'PLAYING' && (!this.inMatch || this.activeMatchRoomCode !== room.roomCode)) {
        this.inMatch = true;
        this.activeMatchRoomCode = room.roomCode;
        this.matchStartedSeed = Number(room.towerSeed) || 12345;
        this.finishShownForRoom = null;
        this.localFinished = false;
        this.syncAccum = 0;
        this.lastSentFloor = 1;
        if (this.callbacks && this.callbacks.onStartMultiplayerMatch) {
          this.callbacks.onStartMultiplayerMatch(room);
        }
      }

      // Update remote player targets immediately
      if (this.inMatch) {
        this._syncRemotePlayerTargets();
        this._updateRaceHud();
      }

      // Handle match FINISHED broadcast from Firestore
      if (room.status === 'FINISHED' && this.finishShownForRoom !== room.roomCode && this.activeMatchRoomCode === room.roomCode) {
        this.finishShownForRoom = room.roomCode;
        this._showMatchResultModal(room);
      }

      if (prevRoom && !room && this.callbacks && this.callbacks.showToast && this.state.error) {
        this.callbacks.showToast(this.state.error);
      }
    },

    openLobbyModal() {
      const modal = document.getElementById('menu-multiplayer');
      const menuMain = document.getElementById('menu-main');
      if (menuMain) menuMain.classList.remove('active');
      if (modal) modal.classList.add('active');
      if (this.isAvailable()) {
        window.AndroidMultiplayer.clearError();
        window.AndroidMultiplayer.openLobbyBrowser();
      }
      this._renderLobbyUI();
    },

    closeLobbyModal() {
      const modal = document.getElementById('menu-multiplayer');
      const menuMain = document.getElementById('menu-main');
      if (modal) modal.classList.remove('active');
      if (menuMain) menuMain.classList.add('active');
      if (this.isAvailable() && !this.state.room) {
        window.AndroidMultiplayer.closeLobbyBrowser();
      }
    },

    leaveMatchAndRoom() {
      this.inMatch = false;
      this.activeMatchRoomCode = null;
      this.localFinished = false;
      this.clearAvatars();
      this._updateRaceHud();
      if (this.isAvailable()) {
        window.AndroidMultiplayer.leaveRoom();
      }
    },

    reportLocalSummitVictory() {
      if (!this.inMatch || this.localFinished) return;
      this.localFinished = true;
      if (this.isAvailable()) {
        window.AndroidMultiplayer.reportVictory();
      }
    },

    sendEmote(emote) {
      if (!this.inMatch) return;
      this.pendingEmote = emote;
      this.emoteClearTimer = 2.6;
      this.syncAccum = 999; // Push immediately
      if (this.callbacks && this.callbacks.showToast) {
        this.callbacks.showToast(`${emote} ${this.state.displayName}`);
      }
    },

    clearAvatars() {
      if (this.sceneRef) {
        Object.keys(this.remoteAvatars).forEach(uid => {
          const av = this.remoteAvatars[uid];
          if (av && av.root) this.sceneRef.remove(av.root);
        });
      }
      this.remoteAvatars = {};
    },

    _syncRemotePlayerTargets() {
      if (!this.sceneRef) return;
      const myUid = this.state.uid;
      const seen = new Set();

      this.state.players.forEach(p => {
        if (!p.userId || p.userId === myUid) return;
        seen.add(p.userId);

        let av = this.remoteAvatars[p.userId];
        if (!av) {
          av = createRemoteAvatarMesh(p);
          this.sceneRef.add(av.root);
          this.remoteAvatars[p.userId] = av;
        }

        av.targetAngle = Number(p.angle) || 0;
        av.targetY = Number(p.posY) || 0.17;
        av.targetFacing = Number(p.facingAngle) || 0;
        av.grounded = p.grounded !== false;

        const labelKey = `${p.displayName}|${p.floor || 1}|${p.emote || ''}|${!!p.finished}`;
        if (av.lastLabelKey !== labelKey && av.nameSprite && av.nameSprite.material) {
          av.lastLabelKey = labelKey;
          if (av.nameSprite.material.map) av.nameSprite.material.map.dispose();
          av.nameSprite.material.map = createNameplateTexture(p.displayName, p.floor || 1, p.emote || '', !!p.finished);
          av.nameSprite.material.needsUpdate = true;
        }
      });

      // Remove disconnected players
      Object.keys(this.remoteAvatars).forEach(uid => {
        if (!seen.has(uid)) {
          const av = this.remoteAvatars[uid];
          if (av && av.root) this.sceneRef.remove(av.root);
          delete this.remoteAvatars[uid];
        }
      });
    },

    update(dt, time, ctx) {
      this.sceneRef = ctx.scene;
      if (!this.inMatch || !this.state.room) return;

      const walkR = ctx.walkRadius || 6.6;
      const player = ctx.player;

      if (this.emoteClearTimer > 0) {
        this.emoteClearTimer -= dt;
        if (this.emoteClearTimer <= 0) this.pendingEmote = '';
      }

      // 1. Ensure remote avatars exist & smoothly interpolate their 3D transforms at 60fps
      this._syncRemotePlayerTargets();
      const lerpK = Math.min(1, dt * 11.0);
      Object.keys(this.remoteAvatars).forEach(uid => {
        const av = this.remoteAvatars[uid];
        const prevAng = av.curAngle;
        av.curAngle += angleDiff(av.targetAngle, av.curAngle) * lerpK;
        av.curY += (av.targetY - av.curY) * lerpK;
        av.curFacing += angleDiff(av.targetFacing, av.curFacing) * lerpK;

        av.root.position.set(
          Math.cos(av.curAngle) * walkR,
          av.curY,
          Math.sin(av.curAngle) * walkR
        );
        av.body.rotation.y = av.curFacing;

        const moveSpeed = Math.abs(angleDiff(av.curAngle, prevAng)) / Math.max(0.008, dt);
        if (!av.grounded) {
          av.leftLeg.rotation.x = -0.45;
          av.rightLeg.rotation.x = 0.35;
          av.leftArm.rotation.x = -1.1;
          av.rightArm.rotation.x = -0.9;
        } else if (moveSpeed > 0.15) {
          av.animPhase += dt * 13.0;
          const s = Math.sin(av.animPhase);
          av.leftLeg.rotation.x = s * 0.75;
          av.rightLeg.rotation.x = -s * 0.75;
          av.leftArm.rotation.x = -s * 0.65;
          av.rightArm.rotation.x = s * 0.65;
        } else {
          av.leftLeg.rotation.x *= 0.85;
          av.rightLeg.rotation.x *= 0.85;
          av.leftArm.rotation.x *= 0.85;
          av.rightArm.rotation.x *= 0.85;
        }
        av.cape.rotation.x = 0.22 + Math.min(0.4, moveSpeed * 0.12) + Math.sin(time * 7 + av.animPhase) * 0.06;
      });

      // 2. Throttled local player state broadcast (~120ms or immediate on floor change)
      this.syncAccum += dt;
      const curFloor = Math.max(1, Math.floor(player.currentFloor || 1));
      const floorChanged = curFloor !== this.lastSentFloor;
      if (this.isAvailable() && this.state.room.status === 'PLAYING' && (this.syncAccum >= 0.12 || floorChanged)) {
        this.syncAccum = 0;
        this.lastSentFloor = curFloor;
        try {
          window.AndroidMultiplayer.sendPlayerState(
            Number(player.angle) || 0,
            Number(player.y) || 0.17,
            Number(player.facingAngle) || 0,
            curFloor,
            Math.max(0, Math.floor(player.coins || 0)),
            Math.max(0, Math.floor(player.score || 0)),
            !!player.isGrounded,
            !!this.localFinished,
            this.pendingEmote || ''
          );
        } catch (e) {}
      }
    },

    _updateRaceHud() {
      const hudEl = document.getElementById('mp-race-hud');
      const listEl = document.getElementById('mp-race-list');
      const emoteBar = document.getElementById('mp-emote-bar');
      if (!hudEl || !listEl) return;

      if (!this.inMatch || !this.state.room) {
        hudEl.style.display = 'none';
        if (emoteBar) emoteBar.style.display = 'none';
        return;
      }

      hudEl.style.display = 'flex';
      if (emoteBar) emoteBar.style.display = 'flex';

      const sorted = [...this.state.players].sort((a, b) => {
        if (!!b.finished !== !!a.finished) return b.finished ? 1 : -1;
        if ((b.floor || 1) !== (a.floor || 1)) return (b.floor || 1) - (a.floor || 1);
        return (b.posY || 0) - (a.posY || 0);
      });

      const codeEl = document.getElementById('mp-race-code');
      if (codeEl) codeEl.textContent = `RUANG ${this.state.room.roomCode}`;

      listEl.innerHTML = sorted.map((p, idx) => {
        const isMe = p.userId === this.state.uid;
        const badge = p.finished ? '🏆' : `#${idx + 1}`;
        return `<div class="mp-race-row ${isMe ? 'me' : ''}">
          <span class="mp-race-rank">${badge}</span>
          <span class="mp-race-name">${escapeHtml(p.displayName)}</span>
          <span class="mp-race-floor">${p.floor || 1}F</span>
        </div>`;
      }).join('');
    },

    _showMatchResultModal(room) {
      const iWon = room.winnerId === this.state.uid;
      const bonusGold = iWon ? 50 : 25;
      if (window.GameProgression) {
        GameProgression.addGold(bonusGold);
      }

      const sorted = [...this.state.players].sort((a, b) => {
        if (a.userId === room.winnerId) return -1;
        if (b.userId === room.winnerId) return 1;
        if (!!b.finished !== !!a.finished) return b.finished ? 1 : -1;
        if ((b.floor || 1) !== (a.floor || 1)) return (b.floor || 1) - (a.floor || 1);
        return (b.score || 0) - (a.score || 0);
      });

      const modal = document.getElementById('menu-mp-result');
      const titleEl = document.getElementById('mp-res-title');
      const subEl = document.getElementById('mp-res-sub');
      const listEl = document.getElementById('mp-res-standings');

      if (titleEl) titleEl.textContent = iWon ? '🏆 JUARA MENARA!' : '🏁 BALAPAN SELESAI!';
      if (subEl) {
        subEl.textContent = `Pemenang: ${room.winnerName || 'Petualang'} • Hadiah partisipasi kamu: +${bonusGold} Koin!`;
      }
      if (listEl) {
        listEl.innerHTML = sorted.map((p, idx) => {
          const isMe = p.userId === this.state.uid;
          const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
          return `<div class="mp-res-row ${isMe ? 'me' : ''}">
            <span>${medal} <strong>${escapeHtml(p.displayName)}</strong>${isMe ? ' (Kamu)' : ''}</span>
            <span>Lantai ${p.floor || 1}F • 🪙 ${p.coins || 0}</span>
          </div>`;
        }).join('');
      }

      if (this.callbacks && this.callbacks.onPauseForMpResult) {
        this.callbacks.onPauseForMpResult(iWon);
      }
      if (modal) modal.classList.add('active');
    },

    _updateMenuAccountChip() {
      const chip = document.getElementById('menu-account-name');
      if (chip) {
        chip.textContent = this.state.displayName || 'Petualang';
      }
    },

    _bindLobbyUI() {
      const btnOpen = document.getElementById('btn-open-multiplayer');
      if (btnOpen) btnOpen.addEventListener('click', () => this.openLobbyModal());

      const btnClose = document.getElementById('btn-close-mp');
      if (btnClose) btnClose.addEventListener('click', () => this.closeLobbyModal());

      const btnSignOut = document.getElementById('btn-mp-signout');
      if (btnSignOut) {
        btnSignOut.addEventListener('click', () => {
          if (this.isAvailable()) window.AndroidMultiplayer.requestSignOut();
        });
      }

      const btnCreate = document.getElementById('btn-mp-create');
      if (btnCreate) {
        btnCreate.addEventListener('click', () => {
          if (!this.isAvailable()) return;
          const selK = document.getElementById('mp-select-kingdom');
          const selM = document.getElementById('mp-select-mode');
          const chkP = document.getElementById('mp-check-public');
          const kId = selK ? parseInt(selK.value, 10) || 1 : 1;
          const mode = selM ? selM.value : 'RACE';
          const isPub = chkP ? !!chkP.checked : true;
          const cos = this._getEquippedCosmetics();
          window.AndroidMultiplayer.createRoom(kId, mode, isPub, cos.charId, cos.hatId, cos.capeId);
        });
      }

      const btnJoinCode = document.getElementById('btn-mp-join-code');
      if (btnJoinCode) {
        btnJoinCode.addEventListener('click', () => {
          if (!this.isAvailable()) return;
          const inp = document.getElementById('mp-code-input');
          const code = inp ? inp.value.trim().toUpperCase() : '';
          if (code.length < 4) {
            this.state.error = 'Masukkan kode ruang minimal 4 huruf/angka.';
            this._renderLobbyUI();
            return;
          }
          const cos = this._getEquippedCosmetics();
          window.AndroidMultiplayer.joinRoom(code, cos.charId, cos.hatId, cos.capeId);
        });
      }

      const btnCopy = document.getElementById('btn-mp-copy-code');
      if (btnCopy) {
        btnCopy.addEventListener('click', () => {
          const code = this.state.room ? this.state.room.roomCode : '';
          if (!code) return;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(code);
            }
          } catch (e) {}
          if (this.callbacks && this.callbacks.showToast) {
            this.callbacks.showToast(`KODE RUANG ${code} DISALIN!`);
          }
        });
      }

      const btnStart = document.getElementById('btn-mp-start-match');
      if (btnStart) {
        btnStart.addEventListener('click', () => {
          if (this.isAvailable()) window.AndroidMultiplayer.startMatch();
        });
      }

      const btnReady = document.getElementById('btn-mp-toggle-ready');
      if (btnReady) {
        btnReady.addEventListener('click', () => {
          if (!this.isAvailable()) return;
          const me = this.state.players.find(p => p.userId === this.state.uid);
          const nextReady = me ? !me.ready : true;
          window.AndroidMultiplayer.setReady(nextReady);
        });
      }

      const btnLeave = document.getElementById('btn-mp-leave-room');
      if (btnLeave) {
        btnLeave.addEventListener('click', () => {
          this.leaveMatchAndRoom();
        });
      }

      const roomKingdomSel = document.getElementById('mp-room-kingdom');
      const roomModeSel = document.getElementById('mp-room-mode');
      const pushHostSettings = () => {
        if (!this.isAvailable() || !this.state.room) return;
        if (this.state.room.hostId !== this.state.uid) return;
        const kId = roomKingdomSel ? parseInt(roomKingdomSel.value, 10) || 1 : 1;
        const mode = roomModeSel ? roomModeSel.value : 'RACE';
        window.AndroidMultiplayer.updateRoomSettings(kId, mode, !!this.state.room.publicRoom);
      };
      if (roomKingdomSel) roomKingdomSel.addEventListener('change', pushHostSettings);
      if (roomModeSel) roomModeSel.addEventListener('change', pushHostSettings);

      // Emote buttons
      document.querySelectorAll('.mp-emote-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const em = btn.getAttribute('data-emote') || '👋';
          this.sendEmote(em);
        });
      });

      // Match result exit button
      const btnResMenu = document.getElementById('btn-mp-res-menu');
      if (btnResMenu) {
        btnResMenu.addEventListener('click', () => {
          const modal = document.getElementById('menu-mp-result');
          if (modal) modal.classList.remove('active');
          this.leaveMatchAndRoom();
          if (this.callbacks && this.callbacks.onReturnToMenuAfterMp) {
            this.callbacks.onReturnToMenuAfterMp();
          }
        });
      }

      const btnResLobby = document.getElementById('btn-mp-res-lobby');
      if (btnResLobby) {
        btnResLobby.addEventListener('click', () => {
          const modal = document.getElementById('menu-mp-result');
          if (modal) modal.classList.remove('active');
          this.leaveMatchAndRoom();
          if (this.callbacks && this.callbacks.onReturnToMenuAfterMp) {
            this.callbacks.onReturnToMenuAfterMp(true);
          }
        });
      }
    },

    _renderLobbyUI() {
      const browserView = document.getElementById('mp-browser-view');
      const roomView = document.getElementById('mp-room-view');
      const errBox = document.getElementById('mp-error-banner');
      const accLabel = document.getElementById('mp-account-summary');

      if (accLabel) {
        accLabel.textContent = `${this.state.displayName} • 🏆 ${this.state.mpWins} Menang (${this.state.mpRaces} Balapan)`;
      }

      if (errBox) {
        if (this.state.error) {
          errBox.textContent = this.state.error;
          errBox.style.display = 'block';
        } else {
          errBox.style.display = 'none';
        }
      }

      const room = this.state.room;
      if (!room) {
        if (browserView) browserView.style.display = 'flex';
        if (roomView) roomView.style.display = 'none';

        const pubList = document.getElementById('mp-public-rooms-list');
        if (pubList) {
          if (!this.state.publicRooms.length) {
            pubList.innerHTML = `<div class="mp-empty">Belum ada ruang publik yang menunggu. Buat ruang baru dan bagikan kodenya ke teman!</div>`;
          } else {
            pubList.innerHTML = this.state.publicRooms.map(r => {
              const kName = KINGDOM_NAMES[r.kingdomId] || 'Rimba Zamrud';
              const modeTxt = r.gameMode === 'LAVA_RACE' ? 'Lava Naik' : 'Balapan Puncak';
              return `<div class="mp-pub-card">
                <div class="mp-pub-info">
                  <div class="mp-pub-title">${escapeHtml(r.hostName)} • <strong>${escapeHtml(r.roomCode)}</strong></div>
                  <div class="mp-pub-meta">${kName} • ${modeTxt} • ${r.playerCount}/${r.maxPlayers} Pemain</div>
                </div>
                <button class="shop-buy-btn mp-join-pub-btn" data-code="${escapeHtml(r.roomCode)}">Masuk</button>
              </div>`;
            }).join('');

            pubList.querySelectorAll('.mp-join-pub-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                if (!this.isAvailable()) return;
                const code = btn.getAttribute('data-code');
                const cos = this._getEquippedCosmetics();
                window.AndroidMultiplayer.joinRoom(code, cos.charId, cos.hatId, cos.capeId);
              });
            });
          }
        }
      } else {
        if (browserView) browserView.style.display = 'none';
        if (roomView) roomView.style.display = 'flex';

        const isHost = room.hostId === this.state.uid;
        const codeText = document.getElementById('mp-room-code-display');
        if (codeText) codeText.textContent = room.roomCode;

        const roomKingdomSel = document.getElementById('mp-room-kingdom');
        const roomModeSel = document.getElementById('mp-room-mode');
        if (roomKingdomSel) {
          roomKingdomSel.value = String(room.kingdomId || 1);
          roomKingdomSel.disabled = !isHost || room.status !== 'WAITING';
        }
        if (roomModeSel) {
          roomModeSel.value = room.gameMode || 'RACE';
          roomModeSel.disabled = !isHost || room.status !== 'WAITING';
        }

        const playersList = document.getElementById('mp-room-players-list');
        if (playersList) {
          playersList.innerHTML = this.state.players.map(p => {
            const pal = CHAR_PALETTES[p.charId] || CHAR_PALETTES.explorer;
            const hostTag = p.userId === room.hostId ? ' (Host)' : '';
            const meTag = p.userId === this.state.uid ? ' • Kamu' : '';
            return `<div class="mp-player-chip">
              <span class="mp-p-name"><strong>${escapeHtml(p.displayName)}</strong>${hostTag}${meTag}</span>
              <span class="mp-p-meta">${pal.label} • ${p.ready ? '✅ Siap' : '⏳ Menunggu'}</span>
            </div>`;
          }).join('');
        }

        const btnStart = document.getElementById('btn-mp-start-match');
        const btnReady = document.getElementById('btn-mp-toggle-ready');
        const btnLeave = document.getElementById('btn-mp-leave-room');
        if (btnStart) {
          btnStart.style.display = isHost ? 'inline-block' : 'none';
          btnStart.disabled = this.state.isBusy || room.status !== 'WAITING';
        }
        if (btnReady) {
          btnReady.style.display = isHost ? 'none' : 'inline-block';
          const me = this.state.players.find(p => p.userId === this.state.uid);
          btnReady.textContent = (me && me.ready) ? 'Batal Siap' : 'Siap Main';
        }
        if (btnLeave) {
          btnLeave.textContent = isHost ? 'Bubarkan Ruang' : 'Keluar Ruang';
        }
      }
    }
  };

  global.MultiplayerSystem = MultiplayerSystem;
})(window);
