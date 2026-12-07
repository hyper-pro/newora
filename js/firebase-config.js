// Shared Firebase SDK v13.4.0 (Compat) configuration for Newora Collection
// Works on both https:// (GitHub Pages / localhost) and file:// protocols.
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBxWVOhjWuwyOsKxS_zmRzou1RMGk-xvLQ",
    authDomain: "newora-web.firebaseapp.com",
    projectId: "newora-web",
    storageBucket: "newora-web.firebasestorage.app",
    messagingSenderId: "614183777904",
    appId: "1:614183777904:web:2583ca5ae2d9792775a6b5",
    measurementId: "G-EEQ0QG84NF"
  };

  if (typeof firebase === "undefined") {
    console.error("Firebase SDK failed to load.");
    window.NeworaFirebase = { app: null, db: null, analytics: null };
    return;
  }

  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();

  let analytics = null;
  try {
    if (typeof firebase.analytics === "function") {
      analytics = firebase.analytics();
    }
  } catch (err) {
    console.warn("Firebase Analytics unavailable:", err && err.message ? err.message : err);
  }

  window.NeworaFirebase = { app, db, analytics };
})();
