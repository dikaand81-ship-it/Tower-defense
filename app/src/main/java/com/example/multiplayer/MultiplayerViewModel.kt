package com.example.multiplayer

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MultiplayerSessionState(
  val currentUserId: String = "",
  val displayName: String = "Petualang",
  val mpWins: Long = 0L,
  val mpRaces: Long = 0L,
  val activeRoomCode: String? = null,
  val activeRoom: MultiplayerRoom? = null,
  val players: Map<String, RoomPlayerState> = emptyMap(),
  val publicRooms: List<MultiplayerRoom> = emptyList(),
  val isBusy: Boolean = false,
  val errorMessage: String? = null
)

class MultiplayerViewModel(
  private val repository: MultiplayerRepository,
  val currentUserId: String,
  initialDisplayName: String
) : ViewModel() {

  private val cleanDisplayName = initialDisplayName.trim().ifEmpty { "Petualang" }.take(40)

  private val _session = MutableStateFlow(
    MultiplayerSessionState(
      currentUserId = currentUserId,
      displayName = cleanDisplayName
    )
  )
  val session: StateFlow<MultiplayerSessionState> = _session.asStateFlow()

  val profileState: StateFlow<UiState<UserProfile?>> = repository.observeUserProfile(currentUserId)
    .map<UserProfile?, UiState<UserProfile?>> { profile ->
      if (profile != null) {
        _session.update {
          it.copy(
            displayName = profile.displayName.ifBlank { cleanDisplayName },
            mpWins = profile.mpWins,
            mpRaces = profile.mpRaces
          )
        }
      }
      UiState.Success(profile)
    }
    .catch { error ->
      val fsErr = generateSequence(error) { it.cause }
        .filterIsInstance<FirebaseFirestoreException>()
        .firstOrNull()
      if (fsErr == null && error is CancellationException) throw error
      val root = fsErr ?: error
      Log.w(TAG, "Error observing profile", root)
      emit(UiState.Error(root.message ?: "Gagal memuat profil pemain."))
    }
    .stateIn(
      scope = viewModelScope,
      started = SharingStarted.WhileSubscribed(5000L),
      initialValue = UiState.Loading
    )

  private var publicRoomsJob: Job? = null
  private var roomJob: Job? = null
  private val playerJobs = mutableMapOf<String, Job>()

  init {
    viewModelScope.launch {
      repository.ensureUserProfile(cleanDisplayName)
    }
  }

  fun startObservingPublicRooms() {
    if (publicRoomsJob?.isActive == true) return
    publicRoomsJob = viewModelScope.launch {
      repository.observePublicWaitingRooms()
        .catch { error ->
          val fsErr = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
          if (fsErr == null && error is CancellationException) throw error
          val root = fsErr ?: error
          Log.w(TAG, "Error observing public rooms", root)
          _session.update { it.copy(errorMessage = root.message ?: "Gagal memuat daftar ruang publik.") }
        }
        .collect { rooms ->
          _session.update { it.copy(publicRooms = rooms) }
        }
    }
  }

  fun stopObservingPublicRooms() {
    publicRoomsJob?.cancel()
    publicRoomsJob = null
  }

  fun clearError() {
    _session.update { it.copy(errorMessage = null) }
  }

  fun createRoom(
    kingdomId: Long,
    gameMode: String,
    publicRoom: Boolean,
    charId: String,
    hatId: String,
    capeId: String
  ) {
    viewModelScope.launch {
      _session.update { it.copy(isBusy = true, errorMessage = null) }
      val name = _session.value.displayName
      repository.ensureUserProfile(name, charId, hatId, capeId)
      val res = repository.createRoom(name, charId, hatId, capeId, kingdomId, gameMode, publicRoom)
      res.onSuccess { code ->
        _session.update { it.copy(isBusy = false, activeRoomCode = code, errorMessage = null) }
        attachRoomListeners(code)
      }.onFailure { err ->
        _session.update { it.copy(isBusy = false, errorMessage = err.message ?: "Gagal membuat ruang multiplayer.") }
      }
    }
  }

  fun joinRoom(roomCode: String, charId: String, hatId: String, capeId: String) {
    viewModelScope.launch {
      _session.update { it.copy(isBusy = true, errorMessage = null) }
      val name = _session.value.displayName
      repository.ensureUserProfile(name, charId, hatId, capeId)
      val res = repository.joinRoom(roomCode, name, charId, hatId, capeId)
      res.onSuccess { code ->
        _session.update { it.copy(isBusy = false, activeRoomCode = code, errorMessage = null) }
        attachRoomListeners(code)
      }.onFailure { err ->
        _session.update { it.copy(isBusy = false, errorMessage = err.message ?: "Gagal masuk ruang multiplayer.") }
      }
    }
  }

  fun updateRoomSettings(kingdomId: Long, gameMode: String, publicRoom: Boolean) {
    val code = _session.value.activeRoomCode ?: return
    viewModelScope.launch {
      val res = repository.updateRoomSettings(code, kingdomId, gameMode, publicRoom)
      res.onFailure { err ->
        _session.update { it.copy(errorMessage = err.message ?: "Gagal mengubah pengaturan ruang.") }
      }
    }
  }

  fun setReady(ready: Boolean) {
    val code = _session.value.activeRoomCode ?: return
    viewModelScope.launch {
      repository.setReady(code, ready)
    }
  }

  fun startMatch() {
    val code = _session.value.activeRoomCode ?: return
    viewModelScope.launch {
      _session.update { it.copy(isBusy = true, errorMessage = null) }
      val res = repository.startMatch(code)
      res.onSuccess {
        _session.update { it.copy(isBusy = false) }
      }.onFailure { err ->
        _session.update { it.copy(isBusy = false, errorMessage = err.message ?: "Gagal memulai balapan.") }
      }
    }
  }

  fun sendPlayerState(
    angle: Double,
    posY: Double,
    facingAngle: Double,
    floor: Long,
    coins: Long,
    score: Long,
    grounded: Boolean,
    finished: Boolean,
    emote: String?
  ) {
    val code = _session.value.activeRoomCode ?: return
    viewModelScope.launch {
      repository.pushPlayerState(code, angle, posY, facingAngle, floor, coins, score, grounded, finished, emote)
    }
  }

  fun reportVictory() {
    val code = _session.value.activeRoomCode ?: return
    val name = _session.value.displayName
    viewModelScope.launch {
      repository.finishMatch(code, name)
    }
  }

  fun leaveRoom() {
    val code = _session.value.activeRoomCode
    detachRoomListeners()
    _session.update {
      it.copy(
        activeRoomCode = null,
        activeRoom = null,
        players = emptyMap(),
        isBusy = false,
        errorMessage = null
      )
    }
    if (code != null) {
      viewModelScope.launch {
        repository.leaveRoom(code)
      }
    }
  }

  suspend fun cleanupBeforeSignOut() {
    val code = _session.value.activeRoomCode
    stopObservingPublicRooms()
    detachRoomListeners()
    _session.update {
      it.copy(
        activeRoomCode = null,
        activeRoom = null,
        players = emptyMap(),
        publicRooms = emptyList()
      )
    }
    if (code != null) {
      repository.leaveRoom(code)
    }
  }

  private fun attachRoomListeners(code: String) {
    detachRoomListeners()
    roomJob = viewModelScope.launch {
      repository.observeRoom(code)
        .catch { error ->
          val fsErr = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
          if (fsErr == null && error is CancellationException) throw error
          val root = fsErr ?: error
          Log.w(TAG, "Error observing room $code", root)
          _session.update { it.copy(errorMessage = root.message ?: "Koneksi ruang terputus.") }
        }
        .collect { room ->
          if (room == null) {
            // Room was closed by host
            detachPlayerListenersOnly()
            _session.update {
              it.copy(
                activeRoomCode = null,
                activeRoom = null,
                players = emptyMap(),
                errorMessage = "Ruang ditutup oleh Host."
              )
            }
          } else {
            _session.update { it.copy(activeRoom = room) }
            syncMemberListeners(code, room.memberUids)
          }
        }
    }
  }

  private fun syncMemberListeners(code: String, memberUids: List<String>) {
    val activeSet = memberUids.toSet()

    // Cancel listeners for members who left
    val toRemove = playerJobs.keys.filter { it !in activeSet }
    for (uid in toRemove) {
      playerJobs.remove(uid)?.cancel()
    }
    if (toRemove.isNotEmpty()) {
      _session.update { st ->
        st.copy(players = st.players.filterKeys { it in activeSet })
      }
    }

    // Attach DocumentReference.snapshots() for each new member
    for (uid in memberUids) {
      if (playerJobs.containsKey(uid)) continue
      playerJobs[uid] = viewModelScope.launch {
        repository.observeRoomPlayer(code, uid)
          .catch { error ->
            val fsErr = generateSequence(error) { it.cause }
              .filterIsInstance<FirebaseFirestoreException>()
              .firstOrNull()
            if (fsErr == null && error is CancellationException) throw error
            Log.w(TAG, "Player listener error for $uid", fsErr ?: error)
          }
          .collect { playerState ->
            _session.update { st ->
              val updated = st.players.toMutableMap()
              if (playerState != null) {
                updated[uid] = playerState
              } else {
                updated.remove(uid)
              }
              st.copy(players = updated)
            }
          }
      }
    }
  }

  private fun detachPlayerListenersOnly() {
    playerJobs.values.forEach { it.cancel() }
    playerJobs.clear()
  }

  private fun detachRoomListeners() {
    roomJob?.cancel()
    roomJob = null
    detachPlayerListenersOnly()
  }

  override fun onCleared() {
    super.onCleared()
    stopObservingPublicRooms()
    detachRoomListeners()
  }

  private companion object {
    const val TAG = "MultiplayerVM"
  }
}
