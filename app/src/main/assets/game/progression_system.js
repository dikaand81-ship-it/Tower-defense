/* ==========================================================================
   MENARA HARTA 3D — PROGRESSION, CAMPAIGN MAP, SHOP, CHARACTERS & MISSIONS
   Offline persistent save system (localStorage) + handcrafted UI renderers.
   ========================================================================== */
(function (global) {
  'use strict';

  const SAVE_KEY = 'menara_harta_save_v2';

  const KINGDOMS = [
    {
      id: 1,
      name: 'Rimba Zamrud',
      towerName: 'Menara Rimba Zamrud',
      regionTag: 'Kerajaan I',
      bossName: 'Golem Batu Purba',
      bossTitle: 'Penjaga Hutan Lumut',
      weatherType: 'LEAVES',
      coinTarget: 20,
      missionDesc: 'Kalahkan Golem Batu Purba di Lantai 15 & buka gerbang menuju Puncak Es.',
      mapX: 12,
      mapY: 74,
      accent: '#2e7d32'
    },
    {
      id: 2,
      name: 'Puncak Es',
      towerName: 'Menara Glasier Aurora',
      regionTag: 'Kerajaan II',
      bossName: 'Naga Es Abadi',
      bossTitle: 'Penguasa Badai Salju',
      weatherType: 'SNOW',
      coinTarget: 25,
      missionDesc: 'Hadapi lantai bersalju & tumbangkan Naga Es Abadi di puncak glasier.',
      mapX: 31,
      mapY: 34,
      accent: '#0284c7'
    },
    {
      id: 3,
      name: 'Benteng Lava',
      towerName: 'Benteng Magma Purba',
      regionTag: 'Kerajaan III',
      bossName: 'Raja Magma',
      bossTitle: 'Tiran Kawah Api',
      weatherType: 'EMBERS',
      coinTarget: 30,
      missionDesc: 'Lewati semburan api benteng & hancurkan titik lemah Raja Magma.',
      mapX: 52,
      mapY: 68,
      accent: '#c2410c'
    },
    {
      id: 4,
      name: 'Kuil Langit',
      towerName: 'Kuil Langit Emas',
      regionTag: 'Kerajaan IV',
      bossName: 'Penjaga Langit',
      bossTitle: 'Ksatria Awan Emas',
      weatherType: 'LIGHT',
      coinTarget: 35,
      missionDesc: 'Daki menara awan emas & taklukkan Penjaga Langit di puncak surya.',
      mapX: 72,
      mapY: 28,
      accent: '#b45309'
    },
    {
      id: 5,
      name: 'Menara Bayangan',
      towerName: 'Takhta Gerhana Obsidian',
      regionTag: 'Kerajaan V',
      bossName: 'Penguasa Bayangan',
      bossTitle: 'Raja Gerhana Terakhir',
      weatherType: 'SHADOW',
      coinTarget: 40,
      missionDesc: 'Tantangan terakhir: kalahkan Penguasa Bayangan untuk menamatkan ekspedisi!',
      mapX: 89,
      mapY: 60,
      accent: '#6d28d9'
    }
  ];

  const CHARACTERS = [
    {
      id: 'explorer',
      name: 'Penjelajah',
      price: 0,
      passive: 'Seimbang • +15% bonus skor koin',
      colors: { tunic: '#1e6b45', tunicHi: '#4ade80', pant: '#1d3549', hat: '#9a4318', scarf: '#b91c1c', armor: 0x9a4318 }
    },
    {
      id: 'knight',
      name: 'Ksatria Baja',
      price: 220,
      passive: '+1 Hati Ekstra tiap mulai mendaki',
      colors: { tunic: '#64748b', tunicHi: '#cbd5e1', pant: '#334155', hat: '#94a3b8', scarf: '#1d4ed8', armor: 0x94a3b8 }
    },
    {
      id: 'ninja',
      name: 'Ninja Bayangan',
      price: 340,
      passive: 'Lompat Ganda (Double Jump) permanen',
      colors: { tunic: '#1f2937', tunicHi: '#4b5563', pant: '#111827', hat: '#111827', scarf: '#dc2626', armor: 0x1e293b }
    },
    {
      id: 'wizard',
      name: 'Penyihir Menara',
      price: 460,
      passive: 'Durasi ramuan +40% & Magnet Koin aktif',
      colors: { tunic: '#4c1d95', tunicHi: '#a78bfa', pant: '#2e1065', hat: '#5b21b6', scarf: '#f59e0b', armor: 0x6d28d9 }
    }
  ];

  const HATS = [
    { id: 'default', name: 'Bawaan Karakter', price: 0, desc: 'Penutup kepala asli karakter' },
    { id: 'snow_hood', name: 'Topi Salju', price: 140, desc: 'Topi hangat berbulu putih', color: 0x38bdf8, trim: 0xf8fafc },
    { id: 'crown', name: 'Mahkota Emas', price: 200, desc: 'Mahkota raja penakluk menara', color: 0xfacc15, trim: 0xef4444 },
    { id: 'viking', name: 'Helm Tanduk', price: 240, desc: 'Helm baja bertanduk gading', color: 0x64748b, trim: 0xfef3c7 },
    { id: 'star_hat', name: 'Topi Bintang', price: 280, desc: 'Topi lancip berhias bintang emas', color: 0x312e81, trim: 0xfde047 }
  ];

  const CAPES = [
    { id: 'default', name: 'Syal Bawaan', price: 0, desc: 'Syal kain bawaan karakter', color: null },
    { id: 'royal_gold', name: 'Jubah Emas', price: 180, desc: 'Jubah kebesaran berwarna emas', color: 0xeab308 },
    { id: 'frost_cape', name: 'Jubah Glasier', price: 210, desc: 'Jubah biru es berkilau', color: 0x0ea5e9 },
    { id: 'shadow_cape', name: 'Jubah Gerhana', price: 250, desc: 'Jubah ungu misterius', color: 0x7c3aed },
    { id: 'magma_cape', name: 'Jubah Magma', price: 290, desc: 'Jubah bara api menyala', color: 0xea580c }
  ];

  const TRAILS = [
    { id: 'default', name: 'Debu Alami', price: 0, desc: 'Jejak debu batu biasa', hex: 0xe2e8f0 },
    { id: 'gold_spark', name: 'Kilau Emas', price: 150, desc: 'Percikan emas di tiap langkah', hex: 0xfacc15 },
    { id: 'frost_dust', name: 'Kristal Salju', price: 180, desc: 'Butiran salju dingin berkilau', hex: 0x7dd3fc },
    { id: 'ember_step', name: 'Bara Api', price: 220, desc: 'Percikan bara hangat menyala', hex: 0xf97316 },
    { id: 'arcane_star', name: 'Bintang Sihir', price: 260, desc: 'Cahaya ungu sihir kuno', hex: 0xc084fc }
  ];

  const UPGRADES = [
    {
      id: 'maxHp',
      name: 'Nyawa Maksimal',
      desc: '+1 Hati tambahan saat mulai',
      maxLevel: 2,
      costs: [180, 360]
    },
    {
      id: 'jumpPower',
      name: 'Kekuatan Lompat',
      desc: '+5% tinggi lompatan & trampolin',
      maxLevel: 3,
      costs: [140, 260, 420]
    },
    {
      id: 'shieldDur',
      name: 'Ketahanan Ramuan',
      desc: '+6 detik durasi semua ramuan',
      maxLevel: 3,
      costs: [150, 280, 440]
    },
    {
      id: 'coinMagnet',
      name: 'Magnet Koin',
      desc: 'Tarik koin otomatis di sekitar',
      maxLevel: 3,
      costs: [160, 300, 460]
    }
  ];

  const ACHIEVEMENTS_DEF = [
    { id: 'ach_chest_3', title: 'Pemburu Goa', desc: 'Buka 3 peti goa dalam sekali main', target: 3, reward: 120, type: 'runChests' },
    { id: 'ach_bounce_5', title: 'Pelompat Pegas', desc: 'Lompat pakai trampolin hijau 5 kali', target: 5, reward: 100, type: 'totalBounces' },
    { id: 'ach_nohit_tower', title: 'Tanpa Tergores', desc: 'Selesaikan 1 menara tanpa terkena jebakan', target: 1, reward: 200, type: 'noHitTowers' },
    { id: 'ach_boss_1', title: 'Penakluk Penjaga', desc: 'Kalahkan Boss Penjaga Puncak pertama kali', target: 1, reward: 220, type: 'totalBosses' },
    { id: 'ach_lever_2', title: 'Ahli Teka-teki', desc: 'Aktifkan Tuas Batu rahasia 2 kali', target: 2, reward: 130, type: 'totalLevers' },
    { id: 'ach_vault_1', title: 'Pemilik Kunci Emas', desc: 'Buka Goa Peti Terkunci dengan Kunci Emas', target: 1, reward: 160, type: 'totalLockedChests' },
    { id: 'ach_lava_10', title: 'Pelari Lava', desc: 'Capai Lantai 10 di Mode Lava Naik', target: 10, reward: 180, type: 'bestLavaFloor' },
    { id: 'ach_endless_30', title: 'Legenda Pendaki', desc: 'Capai Lantai 30 di Mode Tanpa Akhir', target: 30, reward: 300, type: 'bestEndlessFloor' }
  ];

  const DAILY_POOL = [
    { id: 'd_coins', title: 'Kumpulkan 35 Koin', target: 35, reward: 90, stat: 'coins' },
    { id: 'd_bounce', title: 'Pakai Trampolin 5 Kali', target: 5, reward: 85, stat: 'bounces' },
    { id: 'd_chest', title: 'Buka 2 Peti Goa', target: 2, reward: 110, stat: 'chests' },
    { id: 'd_floor', title: 'Daki 15 Lantai Menara', target: 15, reward: 100, stat: 'floors' },
    { id: 'd_boss', title: 'Kalahkan 1 Boss Puncak', target: 1, reward: 150, stat: 'bosses' }
  ];

  const ENDLESS_RANKS = [
    { minFloor: 1, name: 'Pemula Menara', badge: 'I' },
    { minFloor: 15, name: 'Penjelajah Batu', badge: 'II' },
    { minFloor: 30, name: 'Pemburu Harta', badge: 'III' },
    { minFloor: 50, name: 'Penakluk Puncak', badge: 'IV' },
    { minFloor: 75, name: 'Legenda Menara', badge: 'V' }
  ];

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function createDefaultSave() {
    return {
      gold: 160,
      selectedMode: 'ADVENTURE',
      selectedKingdomId: 1,
      unlockedKingdoms: [1],
      kingdomStars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      unlockedChars: ['explorer'],
      equippedChar: 'explorer',
      unlockedHats: ['default'],
      equippedHat: 'default',
      unlockedCapes: ['default'],
      equippedCape: 'default',
      unlockedTrails: ['default'],
      equippedTrail: 'default',
      upgrades: { maxHp: 0, jumpPower: 0, shieldDur: 0, coinMagnet: 0 },
      stats: {
        totalCoins: 0,
        totalChests: 0,
        totalBosses: 0,
        totalBounces: 0,
        totalLevers: 0,
        totalLockedChests: 0,
        noHitTowers: 0,
        maxRunChests: 0,
        bestEndlessFloor: 1,
        bestEndlessScore: 0,
        bestLavaFloor: 1,
        bestLavaScore: 0
      },
      dailyDate: getTodayKey(),
      dailyProgress: { coins: 0, bounces: 0, chests: 0, floors: 0, bosses: 0 },
      dailyClaimed: {},
      achClaimed: {}
    };
  }

  const GameProgression = {
    data: createDefaultSave(),
    runStats: {
      chests: 0,
      hitsTakenThisTower: 0,
      coinsThisTower: 0,
      bounces: 0,
      bossesDefeated: 0,
      hasGoldKey: false
    },
    activeShopTab: 'chars',
    activeMissionTab: 'daily',

    init() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const def = createDefaultSave();
          this.data = {
            ...def,
            ...parsed,
            kingdomStars: { ...def.kingdomStars, ...(parsed.kingdomStars || {}) },
            upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
            stats: { ...def.stats, ...(parsed.stats || {}) },
            dailyProgress: { ...def.dailyProgress, ...(parsed.dailyProgress || {}) },
            dailyClaimed: parsed.dailyClaimed || {},
            achClaimed: parsed.achClaimed || {}
          };
        }
      } catch (e) {
        this.data = createDefaultSave();
      }

      // Refresh daily missions if day changed
      const today = getTodayKey();
      if (this.data.dailyDate !== today) {
        this.data.dailyDate = today;
        this.data.dailyProgress = { coins: 0, bounces: 0, chests: 0, floors: 0, bosses: 0 };
        this.data.dailyClaimed = {};
      }
      this.save();
    },

    save() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch (e) {}
    },

    resetRunStats() {
      this.runStats = {
        chests: 0,
        hitsTakenThisTower: 0,
        coinsThisTower: 0,
        bounces: 0,
        bossesDefeated: 0,
        hasGoldKey: false
      };
    },

    resetTowerStats() {
      this.runStats.hitsTakenThisTower = 0;
      this.runStats.coinsThisTower = 0;
      this.runStats.hasGoldKey = false;
    },

    getKingdoms() { return KINGDOMS; },
    getKingdomById(id) { return KINGDOMS.find(k => k.id === id) || KINGDOMS[0]; },
    getCharacters() { return CHARACTERS; },
    getCharacter(id) { return CHARACTERS.find(c => c.id === (id || this.data.equippedChar)) || CHARACTERS[0]; },
    getHats() { return HATS; },
    getCapes() { return CAPES; },
    getTrails() { return TRAILS; },
    getUpgrades() { return UPGRADES; },

    getEndlessRank(floor) {
      const f = Math.max(1, floor || this.data.stats.bestEndlessFloor || 1);
      let rank = ENDLESS_RANKS[0];
      for (let i = 0; i < ENDLESS_RANKS.length; i++) {
        if (f >= ENDLESS_RANKS[i].minFloor) rank = ENDLESS_RANKS[i];
      }
      return rank;
    },

    getPlayerStats() {
      const ch = this.getCharacter(this.data.equippedChar);
      const up = this.data.upgrades;
      const trailObj = TRAILS.find(t => t.id === this.data.equippedTrail) || TRAILS[0];
      const baseLives = 3 + (up.maxHp || 0) + (ch.id === 'knight' ? 1 : 0);
      const startLives = Math.min(5, baseLives);
      const jumpMult = 1.0 + (up.jumpPower || 0) * 0.05;
      const durBonus = (up.shieldDur || 0) * 6.0;
      const wizardMult = ch.id === 'wizard' ? 1.4 : 1.0;

      return {
        charId: ch.id,
        charName: ch.name,
        hatId: this.data.equippedHat,
        capeId: this.data.equippedCape,
        trailId: this.data.equippedTrail,
        trailHex: trailObj.hex,
        startLives,
        maxLives: Math.min(5, Math.max(startLives, 3)),
        jumpVelocity: 14.8 * jumpMult,
        bounceVelocity: 22.0 * (1.0 + (up.jumpPower || 0) * 0.03),
        shieldDuration: (30.0 + durBonus) * wizardMult,
        magnetDuration: (20.0 + durBonus * 0.6) * wizardMult,
        doubleJumpDuration: (20.0 + durBonus * 0.6) * wizardMult,
        baseMagnetRadius: (up.coinMagnet || 0) * 1.45 + (ch.id === 'wizard' ? 2.1 : 0),
        hasPermanentDoubleJump: (ch.id === 'ninja'),
        coinScoreMult: (ch.id === 'explorer' ? 1.15 : 1.0)
      };
    },

    addGold(amount) {
      const add = Math.max(0, Math.floor(amount || 0));
      if (add <= 0) return;
      this.data.gold += add;
      this.data.stats.totalCoins += add;
      this.data.dailyProgress.coins = (this.data.dailyProgress.coins || 0) + add;
      this.runStats.coinsThisTower += add;
      this.save();
    },

    recordEvent(type, amount = 1) {
      const st = this.data.stats;
      const dp = this.data.dailyProgress;
      if (type === 'CHEST') {
        this.runStats.chests += amount;
        st.totalChests += amount;
        if (this.runStats.chests > st.maxRunChests) st.maxRunChests = this.runStats.chests;
        dp.chests = (dp.chests || 0) + amount;
      } else if (type === 'LOCKED_CHEST') {
        this.runStats.chests += amount;
        st.totalChests += amount;
        st.totalLockedChests += amount;
        if (this.runStats.chests > st.maxRunChests) st.maxRunChests = this.runStats.chests;
        dp.chests = (dp.chests || 0) + amount;
      } else if (type === 'BOUNCE') {
        this.runStats.bounces += amount;
        st.totalBounces += amount;
        dp.bounces = (dp.bounces || 0) + amount;
      } else if (type === 'LEVER') {
        st.totalLevers += amount;
      } else if (type === 'BOSS_DEFEAT') {
        this.runStats.bossesDefeated += amount;
        st.totalBosses += amount;
        dp.bosses = (dp.bosses || 0) + amount;
      } else if (type === 'HIT') {
        this.runStats.hitsTakenThisTower += amount;
      } else if (type === 'FLOOR_CLIMBED') {
        dp.floors = (dp.floors || 0) + amount;
      } else if (type === 'TOWER_CLEAR') {
        if (this.runStats.hitsTakenThisTower === 0) {
          st.noHitTowers += 1;
        }
      }
      this.save();
    },

    recordModeScore(mode, floor, score) {
      const st = this.data.stats;
      if (mode === 'LAVA_RUSH') {
        if (floor > st.bestLavaFloor) st.bestLavaFloor = floor;
        if (score > st.bestLavaScore) st.bestLavaScore = score;
      } else if (mode === 'ENDLESS') {
        if (floor > st.bestEndlessFloor) st.bestEndlessFloor = floor;
        if (score > st.bestEndlessScore) st.bestEndlessScore = score;
      }
      this.save();
    },

    completeKingdom(kingdomId, coinsCollected, elapsedSec, hitsTaken) {
      const k = this.getKingdomById(kingdomId);
      let stars = 1;
      if (coinsCollected >= k.coinTarget) stars++;
      if (hitsTaken === 0 || elapsedSec <= 95) stars++;
      if (stars > (this.data.kingdomStars[kingdomId] || 0)) {
        this.data.kingdomStars[kingdomId] = stars;
      }
      let unlockedNew = null;
      if (kingdomId < KINGDOMS.length && !this.data.unlockedKingdoms.includes(kingdomId + 1)) {
        this.data.unlockedKingdoms.push(kingdomId + 1);
        unlockedNew = this.getKingdomById(kingdomId + 1);
      }
      this.recordEvent('TOWER_CLEAR', 1);
      this.save();
      return { stars, unlockedNew };
    },

    getUnclaimedRewardCount() {
      let count = 0;
      DAILY_POOL.forEach(m => {
        const cur = this.data.dailyProgress[m.stat] || 0;
        if (cur >= m.target && !this.data.dailyClaimed[m.id]) count++;
      });
      ACHIEVEMENTS_DEF.forEach(a => {
        const cur = this._getAchValue(a);
        if (cur >= a.target && !this.data.achClaimed[a.id]) count++;
      });
      return count;
    },

    _getAchValue(a) {
      const st = this.data.stats;
      if (a.type === 'runChests') return Math.max(st.maxRunChests || 0, this.runStats.chests || 0);
      return st[a.type] || 0;
    },

    claimDaily(id) {
      const m = DAILY_POOL.find(x => x.id === id);
      if (!m || this.data.dailyClaimed[id]) return 0;
      if ((this.data.dailyProgress[m.stat] || 0) < m.target) return 0;
      this.data.dailyClaimed[id] = true;
      this.data.gold += m.reward;
      this.save();
      return m.reward;
    },

    claimAchievement(id) {
      const a = ACHIEVEMENTS_DEF.find(x => x.id === id);
      if (!a || this.data.achClaimed[id]) return 0;
      if (this._getAchValue(a) < a.target) return 0;
      this.data.achClaimed[id] = true;
      this.data.gold += a.reward;
      this.save();
      return a.reward;
    },

    buyOrEquip(category, itemId) {
      const d = this.data;
      if (category === 'chars') {
        const item = CHARACTERS.find(c => c.id === itemId);
        if (!item) return { ok: false };
        if (d.unlockedChars.includes(itemId)) {
          d.equippedChar = itemId;
          this.save();
          return { ok: true, action: 'equipped', item };
        }
        if (d.gold < item.price) return { ok: false, reason: 'Koin tidak cukup!' };
        d.gold -= item.price;
        d.unlockedChars.push(itemId);
        d.equippedChar = itemId;
        this.save();
        return { ok: true, action: 'bought', item };
      }

      if (category === 'hats' || category === 'capes' || category === 'trails') {
        const list = category === 'hats' ? HATS : (category === 'capes' ? CAPES : TRAILS);
        const unlockedKey = category === 'hats' ? 'unlockedHats' : (category === 'capes' ? 'unlockedCapes' : 'unlockedTrails');
        const eqKey = category === 'hats' ? 'equippedHat' : (category === 'capes' ? 'equippedCape' : 'equippedTrail');
        const item = list.find(x => x.id === itemId);
        if (!item) return { ok: false };
        if (d[unlockedKey].includes(itemId)) {
          d[eqKey] = itemId;
          this.save();
          return { ok: true, action: 'equipped', item };
        }
        if (d.gold < item.price) return { ok: false, reason: 'Koin tidak cukup!' };
        d.gold -= item.price;
        d[unlockedKey].push(itemId);
        d[eqKey] = itemId;
        this.save();
        return { ok: true, action: 'bought', item };
      }

      if (category === 'upgrades') {
        const up = UPGRADES.find(u => u.id === itemId);
        if (!up) return { ok: false };
        const curLv = d.upgrades[itemId] || 0;
        if (curLv >= up.maxLevel) return { ok: false, reason: 'Sudah level maksimal!' };
        const cost = up.costs[curLv];
        if (d.gold < cost) return { ok: false, reason: 'Koin tidak cukup!' };
        d.gold -= cost;
        d.upgrades[itemId] = curLv + 1;
        this.save();
        return { ok: true, action: 'upgraded', item: up, level: curLv + 1 };
      }

      return { ok: false };
    },

    // =========================================================================
    // UI RENDERERS (Handcrafted Parchment Campaign Map, Camp Shop & Missions)
    // =========================================================================
    renderCampaignMap(containerEl, infoEl, onSelectKingdom) {
      if (!containerEl) return;
      const d = this.data;
      const unlocked = d.unlockedKingdoms || [1];

      // Build SVG route connecting the 5 kingdoms on parchment
      let pathD = '';
      KINGDOMS.forEach((k, idx) => {
        pathD += (idx === 0 ? `M ${k.mapX} ${k.mapY}` : ` L ${k.mapX} ${k.mapY}`);
      });

      let nodesHtml = '';
      KINGDOMS.forEach(k => {
        const isUnlocked = unlocked.includes(k.id);
        const isSel = (d.selectedKingdomId === k.id);
        const stars = d.kingdomStars[k.id] || 0;
        const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        nodesHtml += `
          <button class="map-node ${isUnlocked ? 'unlocked' : 'locked'} ${isSel ? 'selected' : ''}"
                  data-kid="${k.id}"
                  style="left:${k.mapX}%; top:${k.mapY}%;">
            <span class="map-node-num">${isUnlocked ? k.id : '🔒'}</span>
            <span class="map-node-label">${k.name}</span>
            <span class="map-node-stars">${isUnlocked ? starStr : 'Terkunci'}</span>
          </button>
        `;
      });

      containerEl.innerHTML = `
        <svg class="map-route-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="${pathD}" fill="none" stroke="#8a623c" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-linecap="round"/>
        </svg>
        ${nodesHtml}
      `;

      containerEl.querySelectorAll('.map-node').forEach(btn => {
        btn.addEventListener('click', () => {
          const kid = parseInt(btn.getAttribute('data-kid'), 10);
          if (!unlocked.includes(kid)) return;
          d.selectedKingdomId = kid;
          this.save();
          this.renderCampaignMap(containerEl, infoEl, onSelectKingdom);
          if (onSelectKingdom) onSelectKingdom(this.getKingdomById(kid));
        });
      });

      const curK = this.getKingdomById(d.selectedKingdomId);
      if (infoEl && curK) {
        const stars = d.kingdomStars[curK.id] || 0;
        infoEl.innerHTML = `
          <div class="map-info-head">
            <span><strong>${curK.regionTag}: ${curK.name}</strong></span>
            <span class="map-info-boss">Boss: ${curK.bossName}</span>
          </div>
          <div class="map-info-desc">${curK.missionDesc}</div>
          <div class="map-info-meta">Bintang: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} • Target Koin: ${curK.coinTarget}</div>
        `;
      }
    },

    renderShop(gridEl, goldEl, onAction) {
      if (goldEl) goldEl.textContent = this.data.gold.toLocaleString();
      if (!gridEl) return;

      const tab = this.activeShopTab || 'chars';
      const d = this.data;
      let html = '';

      if (tab === 'chars') {
        CHARACTERS.forEach(c => {
          const owned = d.unlockedChars.includes(c.id);
          const equipped = d.equippedChar === c.id;
          const btnLabel = equipped ? 'Dipakai' : (owned ? 'Pakai' : `${c.price} Koin`);
          html += `
            <div class="shop-card ${equipped ? 'equipped' : ''}">
              <div class="shop-swatch" style="background:${c.colors.tunic}; border-color:${c.colors.scarf};"></div>
              <div class="shop-info">
                <div class="shop-name">${c.name}</div>
                <div class="shop-desc">${c.passive}</div>
              </div>
              <button class="shop-buy-btn ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}" data-cat="chars" data-id="${c.id}">${btnLabel}</button>
            </div>
          `;
        });
      } else if (tab === 'upgrades') {
        UPGRADES.forEach(u => {
          const lv = d.upgrades[u.id] || 0;
          const isMax = lv >= u.maxLevel;
          const cost = isMax ? 0 : u.costs[lv];
          const pips = '●'.repeat(lv) + '○'.repeat(u.maxLevel - lv);
          html += `
            <div class="shop-card ${isMax ? 'equipped' : ''}">
              <div class="shop-info">
                <div class="shop-name">${u.name} <span class="shop-pips">${pips}</span></div>
                <div class="shop-desc">${u.desc}</div>
              </div>
              <button class="shop-buy-btn ${isMax ? 'is-equipped' : ''}" data-cat="upgrades" data-id="${u.id}">${isMax ? 'Maks' : `${cost} Koin`}</button>
            </div>
          `;
        });
      } else if (tab === 'cosmetics') {
        const renderGroup = (label, cat, list, unKey, eqKey) => {
          let sub = `<div class="shop-section-title">${label}</div>`;
          list.forEach(it => {
            const owned = d[unKey].includes(it.id);
            const equipped = d[eqKey] === it.id;
            const btnLabel = equipped ? 'Dipakai' : (owned ? 'Pakai' : `${it.price} Koin`);
            sub += `
              <div class="shop-card ${equipped ? 'equipped' : ''}">
                <div class="shop-info">
                  <div class="shop-name">${it.name}</div>
                  <div class="shop-desc">${it.desc}</div>
                </div>
                <button class="shop-buy-btn ${equipped ? 'is-equipped' : (owned ? 'is-owned' : '')}" data-cat="${cat}" data-id="${it.id}">${btnLabel}</button>
              </div>
            `;
          });
          return sub;
        };
        html += renderGroup('Topi & Mahkota', 'hats', HATS, 'unlockedHats', 'equippedHat');
        html += renderGroup('Jubah & Syal', 'capes', CAPES, 'unlockedCapes', 'equippedCape');
        html += renderGroup('Efek Jejak Kaki', 'trails', TRAILS, 'unlockedTrails', 'equippedTrail');
      }

      gridEl.innerHTML = html;
      gridEl.querySelectorAll('.shop-buy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const cat = btn.getAttribute('data-cat');
          const id = btn.getAttribute('data-id');
          const res = this.buyOrEquip(cat, id);
          if (onAction) onAction(res);
          this.renderShop(gridEl, goldEl, onAction);
        });
      });
    },

    renderMissions(listEl, goldEl, onClaim) {
      if (goldEl) goldEl.textContent = this.data.gold.toLocaleString();
      if (!listEl) return;

      const tab = this.activeMissionTab || 'daily';
      let html = '';

      if (tab === 'daily') {
        DAILY_POOL.forEach(m => {
          const cur = Math.min(m.target, this.data.dailyProgress[m.stat] || 0);
          const done = cur >= m.target;
          const claimed = !!this.data.dailyClaimed[m.id];
          const pct = Math.round((cur / m.target) * 100);
          html += `
            <div class="mission-row ${claimed ? 'claimed' : (done ? 'ready' : '')}">
              <div class="mission-main">
                <div class="mission-title">${m.title}</div>
                <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
                <div class="mission-prog">${cur}/${m.target} • Hadiah +${m.reward} Koin</div>
              </div>
              <button class="mission-claim-btn" data-mtype="daily" data-mid="${m.id}" ${(!done || claimed) ? 'disabled' : ''}>
                ${claimed ? 'Selesai' : (done ? 'Ambil' : 'Proses')}
              </button>
            </div>
          `;
        });
      } else {
        ACHIEVEMENTS_DEF.forEach(a => {
          const cur = Math.min(a.target, this._getAchValue(a));
          const done = cur >= a.target;
          const claimed = !!this.data.achClaimed[a.id];
          const pct = Math.round((cur / a.target) * 100);
          html += `
            <div class="mission-row ${claimed ? 'claimed' : (done ? 'ready' : '')}">
              <div class="mission-main">
                <div class="mission-title">${a.title}</div>
                <div class="mission-desc">${a.desc}</div>
                <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
                <div class="mission-prog">${cur}/${a.target} • Hadiah +${a.reward} Koin</div>
              </div>
              <button class="mission-claim-btn" data-mtype="ach" data-mid="${a.id}" ${(!done || claimed) ? 'disabled' : ''}>
                ${claimed ? 'Selesai' : (done ? 'Ambil' : 'Proses')}
              </button>
            </div>
          `;
        });
      }

      listEl.innerHTML = html;
      listEl.querySelectorAll('.mission-claim-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const mtype = btn.getAttribute('data-mtype');
          const mid = btn.getAttribute('data-mid');
          const reward = mtype === 'daily' ? this.claimDaily(mid) : this.claimAchievement(mid);
          if (reward > 0 && onClaim) onClaim(reward);
          this.renderMissions(listEl, goldEl, onClaim);
        });
      });
    }
  };

  global.GameProgression = GameProgression;
})(window);
