package com.example.multiplayer

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp

@Keep
@IgnoreExtraProperties
data class UserProfile(
  @DocumentId val id: String = "",
  val userId: String = "",
  val displayName: String = "Petualang",
  val charId: String = "explorer",
  val hatId: String = "default",
  val capeId: String = "default",
  val mpWins: Long = 0L,
  val mpRaces: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class MultiplayerRoom(
  @DocumentId val id: String = "",
  val hostId: String = "",
  val hostName: String = "Host",
  val roomCode: String = "",
  val kingdomId: Long = 1L,
  val gameMode: String = "RACE",
  val status: String = "WAITING",
  val towerSeed: Long = 12345L,
  val maxPlayers: Long = 4L,
  val publicRoom: Boolean = true,
  val memberUids: List<String> = emptyList(),
  val winnerId: String? = null,
  val winnerName: String? = null,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class RoomPlayerState(
  @DocumentId val id: String = "",
  val userId: String = "",
  val displayName: String = "Petualang",
  val charId: String = "explorer",
  val hatId: String = "default",
  val capeId: String = "default",
  val ready: Boolean = false,
  val angle: Double = 0.0,
  val posY: Double = 0.17,
  val facingAngle: Double = 0.0,
  val floor: Long = 1L,
  val coins: Long = 0L,
  val score: Long = 0L,
  val grounded: Boolean = true,
  val finished: Boolean = false,
  val emote: String? = null,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null
)

sealed interface UiState<out T> {
  data object Loading : UiState<Nothing>
  data class Success<T>(val data: T) : UiState<T>
  data class Error(val message: String) : UiState<Nothing>
}
