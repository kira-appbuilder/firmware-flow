import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, query, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { getDatabase, ref, onValue, push } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "YOUR_FIREBASE_API_KEY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "YOUR_PROJECT.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "YOUR_PROJECT_ID",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "YOUR_PROJECT.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "YOUR_SENDER_ID",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "YOUR_APP_ID",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// Auth functions
export const signInUser = async () => {
  try {
    await signInAnonymously(auth);
  } catch (error) {
    console.error('Authentication failed:', error);
    throw error;
  }
};

export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Device management
export const subscribeToDevices = (callback) => {
  const devicesRef = ref(rtdb, 'devices');
  return onValue(devicesRef, (snapshot) => {
    const devices = [];
    snapshot.forEach((childSnapshot) => {
      devices.push({
        id: childSnapshot.key,
        ...childSnapshot.val()
      });
    });
    callback(devices);
  });
};

export const subscribeToDeviceMetrics = (deviceId, callback) => {
  const metricsRef = ref(rtdb, `metrics/${deviceId}`);
  return onValue(metricsRef, (snapshot) => {
    callback(snapshot.val());
  });
};

// Alert system
export const subscribeToAlerts = (userId, callback) => {
  if (!userId) return () => {};
  
  const alertsQuery = query(
    collection(db, 'alerts'),
    orderBy('timestamp', 'desc')
  );
  
  return onSnapshot(alertsQuery, (snapshot) => {
    const alerts = [];
    snapshot.forEach((doc) => {
      alerts.push({ id: doc.id, ...doc.data() });
    });
    callback(alerts);
  });
};

export const createAlert = async (alertData) => {
  try {
    await addDoc(collection(db, 'alerts'), {
      ...alertData,
      timestamp: serverTimestamp()
    });
  } catch (error) {
    console.error('Failed to create alert:', error);
    throw error;
  }
};

// Error reporting
export const reportError = async (errorData) => {
  try {
    await addDoc(collection(db, 'error_reports'), {
      ...errorData,
      timestamp: serverTimestamp(),
      userId: auth.currentUser?.uid || 'anonymous'
    });
  } catch (error) {
    console.error('Failed to report error:', error);
  }
};

// Feedback
export const submitFeedback = async (feedbackData) => {
  try {
    await addDoc(collection(db, 'feedback'), {
      ...feedbackData,
      timestamp: serverTimestamp(),
      userId: auth.currentUser?.uid || 'anonymous'
    });
  } catch (error) {
    console.error('Failed to submit feedback:', error);
    throw error;
  }
};