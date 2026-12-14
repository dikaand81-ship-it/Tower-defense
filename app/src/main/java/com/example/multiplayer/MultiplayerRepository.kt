package com.example.multiplayer

import android.content.Context
import com.example.R
import com.example.firebase.OperationType
import com.example.firebase.handleFirestoreError
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import kotlin.random.Random

class MultiplayerRepository(
  private val db: FirebaseFirestore,
  private val auth: FirebaseAuth = Firebase.auth
) {
  constructor(context: Context) : this(
    FirebaseFirestore.getInstance(
      context.applicationContext.getString(R.string.firestore_database_id)
    )
  )

  private fun requireUserId(): String {
    val uid = auth.currentUser?.uid
    if (uid.isNullOrBlank()) {
      throw IllegalStateException("Pengguna harus masuk dengan Google terlebih dahulu.")
    }
    return uid
  }

  private fun sanitizeName(raw: String?, fallback: String = "Petualang"): String {
    val clean = (raw ?: "").trim().replace(Regex("\\s+"), " ")
    return (if (clean.isEmpty()) fallback else clean).take(40)
  }

  private fun sanitizeToken(raw: String?, fallback: String): String {
    val clean = (raw ?: "").trim().replace(Regex("[^a-zA-Z0-9_\\-]"), "")
    return (if (clean.isEmpty()) fallback else clean).take(24)
  }

  private fun sanitizeRoomCode(raw: String): String {
    return raw.trim().uppercase().replace(Regex("[^A-Z0-9]"), "").take(12)
  }

  private fun generateRoomCode(): String {
    val alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return buildString(6) {
      repeat(6) {
        append(alphabet[Random.nextInt(alphabet.length)])
      }
    }
  }

  suspend fun ensureUserProfile(
    displayName: String,
    charId: String = "explorer",
    hatId: String = "default",
    capeId: String = "default"
  ): Result<UserProfile> {
    var path = "users/${auth.currentUser?.uid ?: "unauthenticated"}"
    return try {
      val uid = requireUserId()
      val docRef = db.collection("users").document(uid)
      path = docRef.path
      val safeName = sanitizeName(displayName)
      val safeChar = sanitizeToken(charId, "explorer")
      val safeHat = sanitizeToken(hatId, "default")
      val safeCape = sanitizeToken(capeId, "default")

      val existingSnap = docRef.get().await()
      if (existingSnap.exists()) {
        docRef.update(
          mapOf(
            "displayName" to safeName,
            "charId" to safeChar,
            "hatId" to safeHat,
            "capeId" to safeCape,
            "updatedAt" to FieldValue.serverTimestamp()
          )
        ).await()
      } else {
        docRef.set(
          mapOf(
            "userId" to uid,
            "displayName" to safeName,
            "charId" to safeChar,
            "hatId" to safeHat,
            "capeId" to safeCape,
            "mpWins" to 0L,
            "mpRaces" to 0L,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
          )
        ).await()
      }
      val fresh = docRef.get().await()
        .toObject(UserProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        ?: UserProfile(id = uid, userId = uid, displayName = safeName)
      Result.success(fresh)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.WRITE, path)
      Result.failure(e)
    }
  }

  fun observeUserProfile(userId: String): Flow<UserProfile?> = flow {
    val uid = requireUserId()
    check(uid == userId) { "Sesi akun berubah." }
    val path = "users/$uid"
    emitAll(
      db.collection("users").document(uid)
        .snapshots()
        .map { snap ->
          if (snap.exists()) {
            snap.toObject(UserProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
          } else null
        }
        .catch { error ->
          val fsErr = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
          if (fsErr == null && error is CancellationException) throw error
          val ex = fsErr ?: (error as? Exception)
          if (ex != null && auth.currentUser?.uid == uid) {
            handleFirestoreError(ex, OperationType.GET, path)
          }
          throw error
        }
    )
  }

  fun observePublicWaitingRooms(): Flow<List<MultiplayerRoom>> = flow {
    val uid = requireUserId()
    val path = "rooms"
    emitAll(
      db.collection("rooms")
        .whereEqualTo("publicRoom", true)
        .whereEqualTo("status", "WAITING")
        .limit(12)
        .snapshots()
        .map { snap ->
          snap.toObjects(MultiplayerRoom::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .sortedByDescending { it.createdAt?.seconds ?: 0L }
        }
        .catch { error ->
          val fsErr = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
          if (fsErr == null && error is CancellationException) throw error
          val ex = fsErr ?: (error as? Exception)
          if (ex != null && auth.currentUser?.uid == uid) {
            handleFirestoreError(ex, OperationType.LIST, path)
          }
          throw error
        }
    )
  }

  fun observeRoom(roomCode: String): Flow<MultiplayerRoom?> = flow {
    val uid = requireUserId()
    val code = sanitizeRoomCode(roomCode)
    require(code.length in 4..12) { "Kode ruang tidak valid." }
    val path = "rooms/$code"
    emitAll(
      db.collection("rooms").document(code)
        .snapshots()
        .map { snap ->
          if (snap.exists()) {
            snap.toObject(MultiplayerRoom::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
          } else null
        }
        .catch { error ->
          val fsErr = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
          if (fsErr == null && error is CancellationException) throw error
          val ex = fsErr ?: (error as? Exception)
          if (ex != null && auth.currentUser?.uid == uid) {
            handleFirestoreError(ex, OperationType.GET, path)
          }
          throw error
        }
    )
  }

  fun observeRoomPlayer(roomCode: String, memberUid: String): Flow<RoomPlayerState?> = flow {
    val uid = requireUserId()
    val code = sanitizeRoomCode(roomCode)
    require(code.length in 4..12 && memberUid.isNotBlank()) { "Parameter pemain ruang tidak valid." }
    val path = "rooms/$code/players/$memberUid"
    emitAll(
      db.collection("rooms").document(code)
        .collection("players").document(memberUid)
        .snapshots()
        .map { snap ->
          if (snap.exists()) {
            snap.toObject(RoomPlayerState::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
          } else null
        }
        .catch { error ->
          val fsErr = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
          if (fsErr == null && error is CancellationException) throw error
          val ex = fsErr ?: (error as? Exception)
          if (ex != null && auth.currentUser?.uid == uid) {
            handleFirestoreError(ex, OperationType.GET, path)
          }
          throw error
        }
    )
  }

  suspend fun createRoom(
    displayName: String,
    charId: String,
    hatId: String,
    capeId: String,
    kingdomId: Long,
    gameMode: String,
    publicRoom: Boolean
  ): Result<String> {
    var path = "rooms"
    return try {
      val uid = requireUserId()
      val safeName = sanitizeName(displayName)
      val safeChar = sanitizeToken(charId, "explorer")
      val safeHat = sanitizeToken(hatId, "default")
      val safeCape = sanitizeToken(capeId, "default")
      val safeKingdom = kingdomId.coerceIn(1L, 5L)
      val safeMode = if (gameMode == "LAVA_RACE") "LAVA_RACE" else "RACE"
      val seed = Random.nextInt(1000, 999999).toLong()

      var chosenCode = generateRoomCode()
      for (attempt in 0 until 4) {
        val candidate = db.collection("rooms").document(chosenCode).get().await()
        if (!candidate.exists()) break
        chosenCode = generateRoomCode()
      }

      val roomRef = db.collection("rooms").document(chosenCode)
      path = roomRef.path
      val roomPayload = mapOf(
        "hostId" to uid,
        "hostName" to safeName,
        "roomCode" to chosenCode,
        "kingdomId" to safeKingdom,
        "gameMode" to safeMode,
        "status" to "WAITING",
        "towerSeed" to seed,
        "maxPlayers" to 4L,
        "publicRoom" to publicRoom,
        "memberUids" to listOf(uid),
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
      )
      roomRef.set(roomPayload).await()

      val playerRef = roomRef.collection("players").document(uid)
      path = playerRef.path
      val playerPayload = mapOf(
        "userId" to uid,
        "displayName" to safeName,
        "charId" to safeChar,
        "hatId" to safeHat,
        "capeId" to safeCape,
        "ready" to true,
        "angle" to 0.0,
        "posY" to 0.17,
        "facingAngle" to 0.0,
        "floor" to 1L,
        "coins" to 0L,
        "score" to 0L,
        "grounded" to true,
        "finished" to false,
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
      )
      playerRef.set(playerPayload).await()

      Result.success(chosenCode)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, path)
      Result.failure(e)
    }
  }

  suspend fun joinRoom(
    rawRoomCode: String,
    displayName: String,
    charId: String,
    hatId: String,
    capeId: String
  ): Result<String> {
    val code = sanitizeRoomCode(rawRoomCode)
    if (code.length !in 4..12) {
      return Result.failure(IllegalArgumentException("Kode ruang harus 4-12 huruf/angka."))
    }
    var path = "rooms/$code"
    return try {
      val uid = requireUserId()
      val safeName = sanitizeName(displayName)
      val safeChar = sanitizeToken(charId, "explorer")
      val safeHat = sanitizeToken(hatId, "default")
      val safeCape = sanitizeToken(capeId, "default")

      val roomRef = db.collection("rooms").document(code)
      val roomSnap = roomRef.get().await()
      if (!roomSnap.exists()) {
        return Result.failure(IllegalStateException("Ruang dengan kode $code tidak ditemukan."))
      }
      val room = roomSnap.toObject(MultiplayerRoom::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        ?: return Result.failure(IllegalStateException("Data ruang tidak valid."))

      val alreadyMember = room.memberUids.contains(uid)
      if (!alreadyMember) {
        if (room.status != "WAITING") {
          return Result.failure(IllegalStateException("Balapan di ruang $code sudah dimulai atau selesai."))
        }
        if (room.memberUids.size >= room.maxPlayers) {
          return Result.failure(IllegalStateException("Ruang $code sudah penuh (${room.maxPlayers} pemain)."))
        }
        roomRef.update(
          mapOf(
            "memberUids" to FieldValue.arrayUnion(uid),
            "updatedAt" to FieldValue.serverTimestamp()
          )
        ).await()
      }

      val playerRef = roomRef.collection("players").document(uid)
      path = playerRef.path
      val playerSnap = playerRef.get().await()
      if (playerSnap.exists()) {
        playerRef.update(
          mapOf(
            "displayName" to safeName,
            "charId" to safeChar,
            "hatId" to safeHat,
            "capeId" to safeCape,
            "ready" to true,
            "updatedAt" to FieldValue.serverTimestamp()
          )
        ).await()
      } else {
        playerRef.set(
          mapOf(
            "userId" to uid,
            "displayName" to safeName,
            "charId" to safeChar,
            "hatId" to safeHat,
            "capeId" to safeCape,
            "ready" to true,
            "angle" to 0.0,
            "posY" to 0.17,
            "facingAngle" to 0.0,
            "floor" to 1L,
            "coins" to 0L,
            "score" to 0L,
            "grounded" to true,
            "finished" to false,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
          )
        ).await()
      }

      Result.success(code)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, path)
      Result.failure(e)
    }
  }

  suspend fun updateRoomSettings(
    roomCode: String,
    kingdomId: Long,
    gameMode: String,
    publicRoom: Boolean
  ): Result<Unit> {
    val code = sanitizeRoomCode(roomCode)
    val path = "rooms/$code"
    return try {
      requireUserId()
      val safeKingdom = kingdomId.coerceIn(1L, 5L)
      val safeMode = if (gameMode == "LAVA_RACE") "LAVA_RACE" else "RACE"
      db.collection("rooms").document(code).update(
        mapOf(
          "kingdomId" to safeKingdom,
          "gameMode" to safeMode,
          "publicRoom" to publicRoom,
          "updatedAt" to FieldValue.serverTimestamp()
        )
      ).await()
      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, path)
      Result.failure(e)
    }
  }

  suspend fun startMatch(roomCode: String): Result<Unit> {
    val code = sanitizeRoomCode(roomCode)
    val path = "rooms/$code"
    return try {
      requireUserId()
      val freshSeed = Random.nextInt(1000, 999999).toLong()
      db.collection("rooms").document(code).update(
        mapOf(
          "status" to "PLAYING",
          "towerSeed" to freshSeed,
          "updatedAt" to FieldValue.serverTimestamp()
        )
      ).await()
      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, path)
      Result.failure(e)
    }
  }

  suspend fun setReady(roomCode: String, ready: Boolean): Result<Unit> {
    val code = sanitizeRoomCode(roomCode)
    var path = "rooms/$code/players"
    return try {
      val uid = requireUserId()
      val docRef = db.collection("rooms").document(code).collection("players").document(uid)
      path = docRef.path
      docRef.update(
        mapOf(
          "ready" to ready,
          "updatedAt" to FieldValue.serverTimestamp()
        )
      ).await()
      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, path)
      Result.failure(e)
    }
  }

  suspend fun pushPlayerState(
    roomCode: String,
    angle: Double,
    posY: Double,
    facingAngle: Double,
    floor: Long,
    coins: Long,
    score: Long,
    grounded: Boolean,
    finished: Boolean,
    emote: String?
  ): Result<Unit> {
    val code = sanitizeRoomCode(roomCode)
    var path = "rooms/$code/players"
    return try {
      val uid = requireUserId()
      val docRef = db.collection("rooms").document(code).collection("players").document(uid)
      path = docRef.path

      val safeEmote = emote?.trim()?.take(16)?.ifEmpty { null }
      val payload = mutableMapOf<String, Any>(
        "angle" to (if (angle.isFinite()) angle.coerceIn(-100000.0, 100000.0) else 0.0),
        "posY" to (if (posY.isFinite()) posY.coerceIn(-50.0, 5000.0) else 0.17),
        "facingAngle" to (if (facingAngle.isFinite()) facingAngle.coerceIn(-100000.0, 100000.0) else 0.0),
        "floor" to floor.coerceIn(1L, 999L),
        "coins" to coins.coerceIn(0L, 1000000L),
        "score" to score.coerceIn(0L, 100000000L),
        "grounded" to grounded,
        "finished" to finished,
        "updatedAt" to FieldValue.serverTimestamp()
      )
      if (safeEmote != null) {
        payload["emote"] = safeEmote
      }
      docRef.update(payload).await()
      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, path)
      Result.failure(e)
    }
  }

  suspend fun finishMatch(roomCode: String, winnerName: String): Result<Unit> {
    val code = sanitizeRoomCode(roomCode)
    var path = "rooms/$code"
    return try {
      val uid = requireUserId()
      val safeWinner = sanitizeName(winnerName)
      val roomRef = db.collection("rooms").document(code)

      // Mark player's own doc as finished first
      val playerRef = roomRef.collection("players").document(uid)
      path = playerRef.path
      playerRef.update(
        mapOf(
          "finished" to true,
          "updatedAt" to FieldValue.serverTimestamp()
        )
      ).await()

      // Attempt to lock room as FINISHED if still PLAYING
      path = roomRef.path
      val snap = roomRef.get().await()
      val status = snap.getString("status")
      var wonFirst = false
      if (status == "PLAYING") {
        try {
          roomRef.update(
            mapOf(
              "status" to "FINISHED",
              "winnerId" to uid,
              "winnerName" to safeWinner,
              "updatedAt" to FieldValue.serverTimestamp()
            )
          ).await()
          wonFirst = true
        } catch (raceEx: Exception) {
          // Another player finished milliseconds earlier; log and continue cleanly
          handleFirestoreError(raceEx, OperationType.UPDATE, path)
        }
      }

      // Increment personal multiplayer stats on /users/{uid}
      val userRef = db.collection("users").document(uid)
      path = userRef.path
      val userSnap = userRef.get().await()
      if (userSnap.exists()) {
        val statUpdate = mutableMapOf<String, Any>(
          "mpRaces" to FieldValue.increment(1L),
          "updatedAt" to FieldValue.serverTimestamp()
        )
        if (wonFirst) {
          statUpdate["mpWins"] = FieldValue.increment(1L)
        }
        userRef.update(statUpdate).await()
      }

      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, path)
      Result.failure(e)
    }
  }

  suspend fun leaveRoom(roomCode: String): Result<Unit> {
    val code = sanitizeRoomCode(roomCode)
    if (code.length !in 4..12) return Result.success(Unit)
    var path = "rooms/$code"
    return try {
      val uid = requireUserId()
      val roomRef = db.collection("rooms").document(code)
      val snap = roomRef.get().await()
      if (!snap.exists()) return Result.success(Unit)

      val hostId = snap.getString("hostId")
      val status = snap.getString("status")
      val members = (snap.get("memberUids") as? List<*>)?.filterIsInstance<String>() ?: emptyList()

      if (hostId == uid) {
        // Host tears down player docs then room doc
        for (mUid in members) {
          try {
            roomRef.collection("players").document(mUid).delete().await()
          } catch (_: Exception) {
          }
        }
        roomRef.delete().await()
      } else {
        // Non-host deletes own player doc and removes self from memberUids if room not finished
        try {
          roomRef.collection("players").document(uid).delete().await()
        } catch (_: Exception) {
        }
        if (status != "FINISHED" && members.contains(uid)) {
          roomRef.update(
            mapOf(
              "memberUids" to FieldValue.arrayRemove(uid),
              "updatedAt" to FieldValue.serverTimestamp()
            )
          ).await()
        }
      }
      Result.success(Unit)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, path)
      Result.failure(e)
    }
  }
}
