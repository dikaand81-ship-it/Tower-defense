package com.example

import android.annotation.SuppressLint
import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.credentials.CredentialManager
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.firebase.signOutFromGoogle
import com.example.multiplayer.MultiplayerRepository
import com.example.multiplayer.MultiplayerViewModel
import com.example.multiplayer.WebMultiplayerBridge
import com.example.ui.AuthScreen
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore
import org.json.JSONObject

class MainActivity : ComponentActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    // Force landscape mode for classic handheld experience
    requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE

    // Enable true immersive full-screen edge-to-edge
    WindowCompat.setDecorFitsSystemWindows(window, false)
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.hide(WindowInsetsCompat.Type.systemBars())
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE

    setContent {
      MaterialTheme {
        AppNavigation()
      }
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      val controller = WindowInsetsControllerCompat(window, window.decorView)
      controller.hide(WindowInsetsCompat.Type.systemBars())
    }
  }
}

@Composable
fun AppNavigation() {
  val context = LocalContext.current
  val isFirebaseReady = remember(context) {
    try {
      FirebaseApp.getApps(context).isNotEmpty() || FirebaseApp.initializeApp(context) != null
    } catch (_: Exception) {
      false
    }
  }

  if (!isFirebaseReady) {
    MissingFirebaseConfigScreen()
    return
  }

  val auth = remember { Firebase.auth }
  var currentUser by remember { mutableStateOf(auth.currentUser) }

  DisposableEffect(auth) {
    val listener = FirebaseAuth.AuthStateListener { firebaseAuth ->
      currentUser = firebaseAuth.currentUser
    }
    auth.addAuthStateListener(listener)
    onDispose {
      auth.removeAuthStateListener(listener)
    }
  }

  val user = currentUser
  if (user == null) {
    AuthScreen(
      onAuthSuccess = {
        currentUser = auth.currentUser
      }
    )
  } else {
    val uid = user.uid
    val displayName = user.displayName?.takeIf { it.isNotBlank() } ?: "Petualang"
    key(uid) {
      GameScreen(
        currentUserId = uid,
        initialDisplayName = displayName
      )
    }
  }
}

@Composable
private fun MissingFirebaseConfigScreen() {
  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0xFF0B1120))
      .padding(24.dp)
      .testTag("missing_firebase_config_screen"),
    contentAlignment = Alignment.Center
  ) {
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      modifier = Modifier
        .clip(RoundedCornerShape(16.dp))
        .background(Color(0xFF1E293B))
        .padding(horizontal = 28.dp, vertical = 22.dp)
    ) {
      Text(
        text = "Konfigurasi Firebase Belum Tersedia",
        color = Color(0xFFFFE57F),
        fontSize = 18.sp,
        fontWeight = FontWeight.Bold,
        fontFamily = FontFamily.Serif,
        textAlign = TextAlign.Center
      )
      Spacer(modifier = Modifier.height(8.dp))
      Text(
        text = "File app/google-services.json tidak disertakan saat build APK ini. Tambahkan secret GOOGLE_SERVICES_JSON di GitHub Actions lalu build ulang untuk mengaktifkan login Google dan Multiplayer.",
        color = Color(0xFFCBD5E1),
        fontSize = 13.sp,
        textAlign = TextAlign.Center
      )
    }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun GameScreen(
  currentUserId: String,
  initialDisplayName: String
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val credentialManager = remember(context) { CredentialManager.create(context) }

  val mpViewModel: MultiplayerViewModel = viewModel(
    key = currentUserId,
    factory = viewModelFactory {
      initializer {
        val app = checkNotNull(this[APPLICATION_KEY]) {
          "APPLICATION_KEY missing from CreationExtras"
        }
        val databaseId = app.getString(R.string.firestore_database_id)
        val db = FirebaseFirestore.getInstance(databaseId)
        MultiplayerViewModel(
          repository = MultiplayerRepository(db),
          currentUserId = currentUserId,
          initialDisplayName = initialDisplayName
        )
      }
    }
  )

  // Observe profile & multiplayer session state cleanly with lifecycle
  mpViewModel.profileState.collectAsStateWithLifecycle()
  val sessionState by mpViewModel.session.collectAsStateWithLifecycle()

  var isWebViewLoading by remember { mutableStateOf(true) }
  var isPageReady by remember { mutableStateOf(false) }
  var webViewRef by remember { mutableStateOf<WebView?>(null) }

  val bridge = remember(mpViewModel) {
    WebMultiplayerBridge(
      viewModel = mpViewModel,
      onRequestSignOut = {
        signOutFromGoogle(
          credentialManager = credentialManager,
          scope = scope,
          onBeforeSignOut = { mpViewModel.cleanupBeforeSignOut() }
        )
      }
    )
  }

  // Push live Firestore session snapshots to WebView whenever state changes
  LaunchedEffect(sessionState, isPageReady, webViewRef) {
    val wv = webViewRef
    if (wv != null && isPageReady) {
      val payloadJson = WebMultiplayerBridge.serializeSessionState(sessionState)
      val safeJsArg = JSONObject.quote(payloadJson)
      wv.post {
        wv.evaluateJavascript(
          "if(window.MultiplayerSystem && window.MultiplayerSystem.onNativeState){window.MultiplayerSystem.onNativeState(JSON.parse($safeJsArg));}",
          null
        )
      }
    }
  }

  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(Color(0xFF0B1120))
      .testTag("game_screen_container")
  ) {
    AndroidView(
      modifier = Modifier
        .fillMaxSize()
        .testTag("game_webview"),
      factory = { ctx ->
        WebView(ctx).apply {
          layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
          )
          setBackgroundColor(android.graphics.Color.parseColor("#0B1120"))

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            setSupportZoom(false)
            cacheMode = WebSettings.LOAD_DEFAULT
            mediaPlaybackRequiresUserGesture = false
          }

          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          addJavascriptInterface(bridge, "AndroidMultiplayer")

          webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
              super.onPageStarted(view, url, favicon)
              isWebViewLoading = true
              isPageReady = false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
              super.onPageFinished(view, url)
              isWebViewLoading = false
              isPageReady = true
            }

            override fun shouldOverrideUrlLoading(
              view: WebView?,
              request: WebResourceRequest?
            ): Boolean {
              return false
            }
          }

          webChromeClient = object : WebChromeClient() {}

          loadUrl("file:///android_asset/game/index.html")
          webViewRef = this
        }
      },
      update = {
        // Keeps reference intact
      }
    )

    // Atmospheric hero loading overlay
    AnimatedVisibility(
      visible = isWebViewLoading,
      enter = fadeIn(),
      exit = fadeOut(),
      modifier = Modifier.fillMaxSize()
    ) {
      Box(
        modifier = Modifier
          .fillMaxSize()
          .background(Color(0xFF0B1120)),
        contentAlignment = Alignment.Center
      ) {
        Image(
          painter = painterResource(id = R.drawable.img_hero_menu_1797146670515),
          contentDescription = "Treasure Tower 3D Hero Backdrop",
          modifier = Modifier.fillMaxSize(),
          contentScale = ContentScale.Crop
        )
        Box(
          modifier = Modifier
            .fillMaxSize()
            .background(
              Brush.verticalGradient(
                colors = listOf(
                  Color(0x880B1120),
                  Color(0xBB0B1120),
                  Color(0xE60B1120)
                )
              )
            )
        )
        Column(
          horizontalAlignment = Alignment.CenterHorizontally,
          modifier = Modifier
            .clip(RoundedCornerShape(20.dp))
            .background(Color(0xAA0F172A))
            .padding(horizontal = 32.dp, vertical = 24.dp)
        ) {
          CircularProgressIndicator(
            color = Color(0xFFFFB703),
            strokeWidth = 4.dp,
            modifier = Modifier.size(48.dp)
          )
          Spacer(modifier = Modifier.height(16.dp))
          Text(
            text = "MENARA HARTA 3D",
            color = Color(0xFFFFE57F),
            fontSize = 22.sp,
            fontWeight = FontWeight.ExtraBold,
            fontFamily = FontFamily.Serif
          )
          Spacer(modifier = Modifier.height(6.dp))
          Text(
            text = "Menyiapkan menara & ruang multiplayer...",
            color = Color(0xFFCBD5E1),
            fontSize = 13.sp,
            fontFamily = FontFamily.SansSerif
          )
        }
      }
    }
  }

  DisposableEffect(Unit) {
    onDispose {
      webViewRef?.removeJavascriptInterface("AndroidMultiplayer")
      webViewRef?.destroy()
    }
  }
}
