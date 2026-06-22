// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getDatabase } from 'firebase/database'

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDmfDCZVoFMtsZWW1VrCWBxiLUc6Jlz5I8",
  authDomain: "actors-audition.firebaseapp.com",
  projectId: "actors-audition",
  storageBucket: "actors-audition.firebasestorage.app",
  messagingSenderId: "794902855783",
  appId: "1:794902855783:web:0a2baaa710bc9a05c794c2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app)