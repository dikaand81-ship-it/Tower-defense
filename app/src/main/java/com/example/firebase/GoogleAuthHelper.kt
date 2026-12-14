package com.example.firebase

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential.Companion.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import java.security.MessageDigest
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull

tailrec fun Context?.findActivity(): Activity? = when (this) {
  is Activity -> this
  is ContextWrapper -> baseContext.findActivity()
  else -> null
}

fun FirebaseAuth.authStateFlow(): Flow<FirebaseUser?> = callbackFlow {
  val listener = FirebaseAuth.AuthStateListener { auth ->
    trySend(auth.currentUser)
  }
  addAuthStateListener(listener)
  awaitClose { removeAuthStateListener(listener) }
}

@SuppressLint("DiscouragedApi")
private fun resolveWebClientId(context: Context): String? {
  var resId = context.resources.getIdentifier(
    "default_web_client_id",
    "string",
    context.packageName
  )
  if (resId == 0) {
    resId = context.resources.getIdentifier(
      "default_web_client_id",
      "string",
      "com.example"
    )
  }
  if (resId == 0) return null
  return try {
    context.getString(resId).takeIf { it.isNotBlank() }
  } catch (_: Exception) {
    null
  }
}

@Suppress("DEPRECATION")
private fun getAppSigningSha1(context: Context): String? {
  return try {
    val signatures = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      val info = context.packageManager.getPackageInfo(
        context.packageName,
        PackageManager.GET_SIGNING_CERTIFICATES
      )
      info.signingInfo?.apkContentsSigners
    } else {
      val info = context.packageManager.getPackageInfo(
        context.packageName,
        PackageManager.GET_SIGNATURES
      )
      info.signatures
    }
    val certBytes = signatures?.firstOrNull()?.toByteArray() ?: return null
    val digest = MessageDigest.getInstance("SHA-1").digest(certBytes)
    digest.joinToString(":") { "%02X".format(it) }
  } catch (_: Exception) {
    null
  }
}

private fun formatGoogleSignInDiagnostic(context: Context, rawMessage: String?): String {
  val msg = rawMessage?.trim().orEmpty()
  val lower = msg.lowercase()
  val isConfigOrSha1Issue = lower.contains("28444") ||
    lower.contains("developer console") ||
    lower.contains("reauth") ||
    lower.contains("[16]") ||
    lower.contains("[10]") ||
    lower.contains("sha") ||
    lower.contains("caller has been temporarily blocked") ||
    lower.contains("no credentials available")

  if (isConfigOrSha1Issue) {
    val sha1 = getAppSigningSha1(context)
    val sha1Hint = if (sha1 != null) " (SHA-1 APK: $sha1)" else ""
    return "Login Google ditolak karena SHA-1 keystore APK tidak cocok dengan Firebase$sha1Hint. Pastikan secret DEBUG_KEYSTORE_BASE64 di GitHub Actions memakai keystore yang sama."
  }
  return if (msg.isNotBlank()) msg else "Gagal masuk dengan Google."
}

fun attemptAutoSignIn(
  context: Context,
  credentialManager: CredentialManager,
  onAuthSuccess: () -> Unit,
  onUnauthenticated: () -> Unit,
  scope: CoroutineScope
) {
  if (FirebaseApp.getApps(context).isEmpty()) {
    onUnauthenticated()
    return
  }
  if (Firebase.auth.currentUser != null) {
    onAuthSuccess()
    return
  }
  val activity = context.findActivity() ?: run {
    onUnauthenticated()
    return
  }
  val clientId = resolveWebClientId(context) ?: run {
    onUnauthenticated()
    return
  }

  val googleIdOption = GetGoogleIdOption.Builder()
    .setFilterByAuthorizedAccounts(true)
    .setServerClientId(clientId)
    .setAutoSelectEnabled(true)
    .build()
  val request = GetCredentialRequest.Builder()
    .addCredentialOption(googleIdOption)
    .build()

  scope.launch {
    try {
      val response = withTimeoutOrNull(4500L) {
        credentialManager.getCredential(activity, request)
      }
      val cred = response?.credential
      if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
        Firebase.auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)).await()
        onAuthSuccess()
      } else {
        onUnauthenticated()
      }
    } catch (e: CancellationException) {
      throw e
    } catch (_: Exception) {
      onUnauthenticated()
    }
  }
}

fun onGoogleSignInClicked(
  context: Context,
  credentialManager: CredentialManager,
  onAuthSuccess: () -> Unit,
  onAuthError: (String) -> Unit,
  scope: CoroutineScope,
  onAuthCancelled: (String?) -> Unit = {}
) {
  val activity = context.findActivity() ?: run {
    onAuthError("Tidak dapat membuka login Google tanpa konteks Activity.")
    return
  }
  if (FirebaseApp.getApps(context).isEmpty()) {
    onAuthError("Konfigurasi Firebase (google-services.json) belum tersedia pada build ini.")
    return
  }
  val clientId = resolveWebClientId(context) ?: run {
    onAuthError("Konfigurasi Google Sign-In (default_web_client_id) belum tersedia.")
    return
  }

  val signInOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId).build()
  val request = GetCredentialRequest.Builder()
    .addCredentialOption(signInOption)
    .build()

  scope.launch {
    try {
      val cred = credentialManager.getCredential(activity, request).credential
      if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
        Firebase.auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)).await()
        onAuthSuccess()
      } else {
        onAuthError("Tipe kredensial Google tidak dikenali.")
      }
    } catch (e: GetCredentialCancellationException) {
      Log.w("Auth", "Google Sign-In flow cancelled or dismissed: ${e.message}", e)
      val raw = e.message.orEmpty()
      val lower = raw.lowercase()
      val looksLikeConfigReject = lower.contains("28444") ||
        lower.contains("developer") ||
        lower.contains("reauth") ||
        lower.contains("[16]") ||
        lower.contains("[10]")
      if (looksLikeConfigReject) {
        onAuthCancelled(formatGoogleSignInDiagnostic(context, raw))
      } else {
        onAuthCancelled(null)
      }
    } catch (e: NoCredentialException) {
      Log.w("Auth", "No Google credentials available: ${e.message}", e)
      onAuthError(
        formatGoogleSignInDiagnostic(
          context,
          e.message ?: "No credentials available"
        )
      )
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      Log.e("Auth", "Google Sign-In failed", e)
      onAuthError(formatGoogleSignInDiagnostic(context, e.localizedMessage ?: e.message))
    }
  }
}

fun signOutFromGoogle(
  credentialManager: CredentialManager,
  scope: CoroutineScope,
  onBeforeSignOut: suspend () -> Unit = {},
  onSignOutComplete: () -> Unit = {}
) {
  scope.launch {
    withContext(NonCancellable) {
      try {
        onBeforeSignOut()
      } catch (e: Exception) {
        Log.w("Auth", "Cleanup before sign-out failed: ${e.message}")
      }
      try {
        credentialManager.clearCredentialState(ClearCredentialStateRequest())
      } catch (e: Exception) {
        Log.w("Auth", "Failed to clear credential state: ${e.message}")
      } finally {
        Firebase.auth.signOut()
        onSignOutComplete()
      }
    }
  }
}
