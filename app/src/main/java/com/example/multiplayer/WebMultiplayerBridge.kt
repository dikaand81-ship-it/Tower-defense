package com.example.multiplayer

import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

class WebMultiplayerBridge(
  private val viewModel: MultiplayerViewModel,
  private val onRequestSignOut: () -> Unit
) {

  @JavascriptInterface
  fun getAccountInfo(): String {
    val st = viewModel.session.value
    return JSONObject().apply {
      put("uid", st.currentUserId)
      put("displayName", st.displayName)
      put("mpWins", st.mpWins)
      put("mpRaces", st.mpRaces)
    }.toString()
  }

  @JavascriptInterface
  fun openLobbyBrowser() {
    viewModel.startObservingPublicRooms()
  }

  @JavascriptInterface
  fun closeLobbyBrowser() {
    viewModel.stopObservingPublicRooms()
  }

  @JavascriptInterface
  fun createRoom(
    kingdomId: Int,
    gameMode: String,
    publicRoom: Boolean,
    charId: String,
    hatId: String,
    capeId: String
  ) {
    viewModel.createRoom(
      kingdomId = kingdomId.toLong(),
      gameMode = gameMode,
      publicRoom = publicRoom,
      charId = charId,
      hatId = hatId,
      capeId = capeId
    )
  }

  @JavascriptInterface
  fun joinRoom(roomCode: String, charId: String, hatId: String, capeId: String) {
    viewModel.joinRoom(roomCode, charId, hatId, capeId)
  }

  @JavascriptInterface
  fun updateRoomSettings(kingdomId: Int, gameMode: String, publicRoom: Boolean) {
    viewModel.updateRoomSettings(kingdomId.toLong(), gameMode, publicRoom)
  }

  @JavascriptInterface
  fun setReady(ready: Boolean) {
    viewModel.setReady(ready)
  }

  @JavascriptInterface
  fun startMatch() {
    viewModel.startMatch()
  }

  @JavascriptInterface
  fun leaveRoom() {
    viewModel.leaveRoom()
  }

  @JavascriptInterface
  fun clearError() {
    viewModel.clearError()
  }

  @JavascriptInterface
  fun sendPlayerState(
    angle: Double,
    posY: Double,
    facingAngle: Double,
    floor: Int,
    coins: Int,
    score: Int,
    grounded: Boolean,
    finished: Boolean,
    emote: String
  ) {
    viewModel.sendPlayerState(
      angle = angle,
      posY = posY,
      facingAngle = facingAngle,
      floor = floor.toLong(),
      coins = coins.toLong(),
      score = score.toLong(),
      grounded = grounded,
      finished = finished,
      emote = emote.ifBlank { null }
    )
  }

  @JavascriptInterface
  fun reportVictory() {
    viewModel.reportVictory()
  }

  @JavascriptInterface
  fun requestSignOut() {
    onRequestSignOut()
  }

  companion object {
    fun serializeSessionState(state: MultiplayerSessionState): String {
      val root = JSONObject()
      root.put("uid", state.currentUserId)
      root.put("displayName", state.displayName)
      root.put("mpWins", state.mpWins)
      root.put("mpRaces", state.mpRaces)
      root.put("isBusy", state.isBusy)
      if (state.errorMessage != null) {
        root.put("error", state.errorMessage)
      } else {
        root.put("error", JSONObject.NULL)
      }

      val room = state.activeRoom
      if (room != null) {
        val roomJson = JSONObject().apply {
          put("roomCode", room.roomCode)
          put("hostId", room.hostId)
          put("hostName", room.hostName)
          put("kingdomId", room.kingdomId)
          put("gameMode", room.gameMode)
          put("status", room.status)
          put("towerSeed", room.towerSeed)
          put("maxPlayers", room.maxPlayers)
          put("publicRoom", room.publicRoom)
          put("memberUids", JSONArray(room.memberUids))
          put("winnerId", room.winnerId ?: JSONObject.NULL)
          put("winnerName", room.winnerName ?: JSONObject.NULL)
        }
        root.put("room", roomJson)
      } else {
        root.put("room", JSONObject.NULL)
      }

      val playersArr = JSONArray()
      state.players.values.forEach { p ->
        playersArr.put(
          JSONObject().apply {
            put("userId", p.userId)
            put("displayName", p.displayName)
            put("charId", p.charId)
            put("hatId", p.hatId)
            put("capeId", p.capeId)
            put("ready", p.ready)
            put("angle", p.angle)
            put("posY", p.posY)
            put("facingAngle", p.facingAngle)
            put("floor", p.floor)
            put("coins", p.coins)
            put("score", p.score)
            put("grounded", p.grounded)
            put("finished", p.finished)
            put("emote", p.emote ?: "")
          }
        )
      }
      root.put("players", playersArr)

      val publicArr = JSONArray()
      state.publicRooms.forEach { r ->
        publicArr.put(
          JSONObject().apply {
            put("roomCode", r.roomCode)
            put("hostName", r.hostName)
            put("kingdomId", r.kingdomId)
            put("gameMode", r.gameMode)
            put("playerCount", r.memberUids.size)
            put("maxPlayers", r.maxPlayers)
          }
        )
      }
      root.put("publicRooms", publicArr)

      return root.toString()
    }
  }
}
