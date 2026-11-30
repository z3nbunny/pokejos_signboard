
import { initializeApp } from 'firebase/app';
import {
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager
} from 'firebase/firestore';


// SIGNBOARD_FIREBASE_ENVIRONMENT
const environment = import.meta.env.VITE_APP_ENV;

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId:
        import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// SIGNBOARD_FIREBASE_VALIDATION
const missingFields = Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key);

if (missingFields.length > 0) {
    throw new Error(
        `Missing Firebase configuration: ${missingFields.join(', ')
        }`
    );
}

if (!['staging', 'production'].includes(environment)) {
    throw new Error(
        'Invalid SignBoard environment configuration.'
    );
}

// SIGNBOARD_PRODUCTION_SAFETY
const productionProjectId = 'merchslides';

if (
    import.meta.env.DEV &&
    environment !== 'staging'
) {
    throw new Error(
        'Development must connect to staging Firebase.'
    );
}

if (
    environment === 'staging' &&
    firebaseConfig.projectId === productionProjectId
) {
    throw new Error(
        'Staging cannot use the production Firebase project.'
    );
}

if (
    environment === 'production' &&
    firebaseConfig.projectId !== productionProjectId
) {
    throw new Error(
        'Production Firebase project ID mismatch.'
    );
}

// Standard production builds must target production.
if (
    import.meta.env.MODE === 'production' &&
    environment !== 'production'
) {
    throw new Error(
        'Production builds must use production Firebase.'
    );
}

console.info(
    `[SignBoard] ${environment.toUpperCase()} Firebase:`,
    firebaseConfig.projectId
);


// SIGNBOARD_PERSISTENT_FIRESTORE_CACHE
// Keep previously downloaded Firestore documents available
// across browser and device restarts.

export const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
        cacheSizeBytes: 40 * 1024 * 1024,
        tabManager: persistentMultipleTabManager()
    })
});
