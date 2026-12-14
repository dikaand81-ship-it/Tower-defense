const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_uid_001";
const BOB_UID = "bob_uid_002";
const CHARLIE_UID = "charlie_uid_003";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

function pastDate(msAgo = 2000) {
  return new Date(Date.now() - msAgo);
}

function validUserPayload(uid, name = "Alice", ts = pastDate(5000)) {
  return {
    userId: uid,
    displayName: name,
    charId: "explorer",
    hatId: "default",
    capeId: "default",
    mpWins: 0,
    mpRaces: 0,
    createdAt: ts,
    updatedAt: ts,
  };
}

function validRoomPayload(hostUid, code = "HARTA7", publicRoom = true, ts = pastDate(5000)) {
  return {
    hostId: hostUid,
    hostName: "Alice",
    roomCode: code,
    kingdomId: 1,
    gameMode: "RACE",
    status: "WAITING",
    towerSeed: 48291,
    maxPlayers: 4,
    publicRoom,
    memberUids: [hostUid],
    createdAt: ts,
    updatedAt: ts,
  };
}

function validPlayerPayload(uid, name = "Alice", ts = pastDate(5000)) {
  return {
    userId: uid,
    displayName: name,
    charId: "explorer",
    hatId: "default",
    capeId: "default",
    ready: true,
    angle: 0.0,
    posY: 0.17,
    facingAngle: 0.0,
    floor: 1,
    coins: 0,
    score: 0,
    grounded: true,
    finished: false,
    createdAt: ts,
    updatedAt: ts,
  };
}

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  if (testEnv) await testEnv.clearFirestore();
});

// =========================================================================
// 1. UNAUTHENTICATED DENIAL ACROSS ALL COLLECTIONS
// =========================================================================
test("Unauthenticated users are denied on users, rooms, and players", async () => {
  const unauth = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauth.collection("users").doc(ALICE_UID).get());
  await assertFails(unauth.collection("users").doc(ALICE_UID).set(validUserPayload(ALICE_UID)));
  await assertFails(unauth.collection("rooms").doc("HARTA7").get());
  await assertFails(unauth.collection("rooms").where("publicRoom", "==", true).where("status", "==", "WAITING").get());
  await assertFails(unauth.collection("rooms").doc("HARTA7").set(validRoomPayload(ALICE_UID)));
  await assertFails(unauth.collection("rooms").doc("HARTA7").collection("players").doc(ALICE_UID).get());
});

// =========================================================================
// 2. USER PROFILES — STRICT OWNER ISOLATION & SCHEMA BOUNDS
// =========================================================================
test("Users: owner create/update/read succeeds; cross-user & ghost fields fail", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();

  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).set(validUserPayload(ALICE_UID)));
  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).get());

  // Partial update matching Kotlin ensureUserProfile / finishMatch
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).update({
      displayName: "Alice Pro",
      charId: "ninja",
      mpWins: 1,
      mpRaces: 2,
      updatedAt: pastDate(1000),
    })
  );

  // Reject future timestamp
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      displayName: "Future",
      updatedAt: new Date(Date.now() + 60000),
    })
  );

  // Reject ghost field ("Shadow Update") and immutable createdAt tampering
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      isAdmin: true,
      updatedAt: pastDate(500),
    })
  );
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      createdAt: pastDate(500),
      updatedAt: pastDate(500),
    })
  );

  // Cross-user isolation
  await assertFails(bobDb.collection("users").doc(ALICE_UID).get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).update({ displayName: "Hacked", updatedAt: pastDate(500) }));
  await assertFails(bobDb.collection("users").doc(ALICE_UID).delete());
});

// =========================================================================
// 3. MULTIPLAYER ROOMS — LIFECYCLE, QUERIES, ACTION GATES & TERMINAL LOCK
// =========================================================================
test("Rooms: Kotlin-aligned create, public lobby query, join, start, finish & terminal lock", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE_UID).firestore();

  // Host Alice creates public WAITING room HARTA7
  await assertSucceeds(aliceDb.collection("rooms").doc("HARTA7").set(validRoomPayload(ALICE_UID, "HARTA7", true)));

  // Reject creating room with @DocumentId 'id' or invalid room code
  await assertFails(
    aliceDb.collection("rooms").doc("HARTA8").set({
      ...validRoomPayload(ALICE_UID, "HARTA8", true),
      id: "HARTA8",
    })
  );
  await assertFails(aliceDb.collection("rooms").doc("bad_code!").set(validRoomPayload(ALICE_UID, "bad_code!", true)));

  // Public waiting rooms list query (exact Kotlin repository filter) succeeds; unfiltered list fails
  await assertSucceeds(
    bobDb.collection("rooms")
      .where("publicRoom", "==", true)
      .where("status", "==", "WAITING")
      .limit(12)
      .get()
  );
  await assertFails(bobDb.collection("rooms").get());

  // Bob joins WAITING room (Action 1)
  await assertSucceeds(
    bobDb.collection("rooms").doc("HARTA7").update({
      memberUids: [ALICE_UID, BOB_UID],
      updatedAt: pastDate(1500),
    })
  );

  // Bob cannot hijack Host settings or start match
  await assertFails(
    bobDb.collection("rooms").doc("HARTA7").update({
      status: "PLAYING",
      updatedAt: pastDate(1200),
    })
  );

  // Host updates settings & starts match (Action 3)
  await assertSucceeds(
    aliceDb.collection("rooms").doc("HARTA7").update({
      kingdomId: 3,
      gameMode: "LAVA_RACE",
      publicRoom: true,
      updatedAt: pastDate(1200),
    })
  );
  await assertSucceeds(
    aliceDb.collection("rooms").doc("HARTA7").update({
      status: "PLAYING",
      towerSeed: 777123,
      updatedAt: pastDate(1000),
    })
  );

  // Non-member Charlie CANNOT get or join a PLAYING room
  await assertFails(charlieDb.collection("rooms").doc("HARTA7").get());
  await assertFails(
    charlieDb.collection("rooms").doc("HARTA7").update({
      memberUids: [ALICE_UID, BOB_UID, CHARLIE_UID],
      updatedAt: pastDate(900),
    })
  );

  // Participating member Bob finishes first (Action 4 -> Terminal FINISHED)
  await assertSucceeds(
    bobDb.collection("rooms").doc("HARTA7").update({
      status: "FINISHED",
      winnerId: BOB_UID,
      winnerName: "Bob",
      updatedAt: pastDate(800),
    })
  );

  // Terminal State Lock: NO updates allowed after FINISHED (not even by Host!)
  await assertFails(
    aliceDb.collection("rooms").doc("HARTA7").update({
      status: "PLAYING",
      updatedAt: pastDate(500),
    })
  );
  await assertFails(
    aliceDb.collection("rooms").doc("HARTA7").update({
      status: "FINISHED",
      winnerId: ALICE_UID,
      winnerName: "Alice",
      updatedAt: pastDate(500),
    })
  );
});

// =========================================================================
// 4. ROOM PLAYERS SUBCOLLECTION — PARENT GATE, SELF-WRITE, NO LIST SCRAPING
// =========================================================================
test("Room players: parent-gated get/create, low-latency self-update, no cross-write or list", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE_UID).firestore();

  await assertSucceeds(aliceDb.collection("rooms").doc("RACE99").set(validRoomPayload(ALICE_UID, "RACE99", false)));
  await assertSucceeds(
    bobDb.collection("rooms").doc("RACE99").update({
      memberUids: [ALICE_UID, BOB_UID],
      updatedAt: pastDate(2000),
    })
  );

  // Members create their own player docs
  await assertSucceeds(
    aliceDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).set(validPlayerPayload(ALICE_UID, "Alice"))
  );
  await assertSucceeds(
    bobDb.collection("rooms").doc("RACE99").collection("players").doc(BOB_UID).set(validPlayerPayload(BOB_UID, "Bob"))
  );

  // Non-member Charlie cannot create a player doc or read Alice's player doc
  await assertFails(
    charlieDb.collection("rooms").doc("RACE99").collection("players").doc(CHARLIE_UID).set(validPlayerPayload(CHARLIE_UID, "Charlie"))
  );
  await assertFails(
    charlieDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).get()
  );

  // Member Bob CAN get Alice's player doc (DocumentReference listener), but CANNOT list subcollection
  await assertSucceeds(bobDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).get());
  await assertFails(bobDb.collection("rooms").doc("RACE99").collection("players").get());

  // High-frequency partial update matching Kotlin pushPlayerState (with optional emote)
  await assertSucceeds(
    aliceDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).update({
      angle: 1.54,
      posY: 11.4,
      facingAngle: -1.54,
      floor: 6,
      coins: 14,
      score: 1850,
      grounded: true,
      finished: false,
      emote: "🔥",
      updatedAt: pastDate(500),
    })
  );

  // Bob CANNOT modify Alice's live player state
  await assertFails(
    bobDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).update({
      floor: 1,
      updatedAt: pastDate(400),
    })
  );

  // Value Poisoning Test: oversized emote or out-of-bounds floor must fail
  await assertFails(
    aliceDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).update({
      emote: "THIS_EMOTE_IS_WAY_TOO_LONG_TO_BE_VALID",
      updatedAt: pastDate(300),
    })
  );
  await assertFails(
    aliceDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).update({
      floor: 9999,
      updatedAt: pastDate(300),
    })
  );

  // Non-host Bob leaves room & deletes own player doc
  await assertSucceeds(bobDb.collection("rooms").doc("RACE99").collection("players").doc(BOB_UID).delete());
  await assertSucceeds(
    bobDb.collection("rooms").doc("RACE99").update({
      memberUids: [ALICE_UID],
      updatedAt: pastDate(200),
    })
  );

  // Host Alice deletes room cleanly
  await assertSucceeds(aliceDb.collection("rooms").doc("RACE99").collection("players").doc(ALICE_UID).delete());
  await assertSucceeds(aliceDb.collection("rooms").doc("RACE99").delete());
});
