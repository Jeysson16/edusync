// Firestore service layer for all CRUD operations
// Structure: users/{userId}/courses/{courseId}/sessions/{sessionId}

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

// ─── COURSES ──────────────────────────────────────────────────────────────────

export const getCourses = async (userId) => {
  const q = query(
    collection(db, 'users', userId, 'courses'),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const addCourse = async (userId, { name, color, schedule }) => {
  return await addDoc(collection(db, 'users', userId, 'courses'), {
    name,
    color,
    schedule: schedule || [], // Can be a string (legacy) or array of objects
    createdAt: serverTimestamp(),
  });
};

export const updateCourse = async (userId, courseId, data) => {
  await updateDoc(doc(db, 'users', userId, 'courses', courseId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteCourse = async (userId, courseId) => {
  // Also delete all sessions under this course
  const sessSnap = await getDocs(collection(db, 'users', userId, 'courses', courseId, 'sessions'));
  const deletes = sessSnap.docs.map((d) => deleteDoc(d.ref));
  await Promise.all(deletes);
  await deleteDoc(doc(db, 'users', userId, 'courses', courseId));
};

// ─── SESSIONS ─────────────────────────────────────────────────────────────────

export const getSessions = async (userId, courseId) => {
  const q = query(
    collection(db, 'users', userId, 'courses', courseId, 'sessions'),
    orderBy('date', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const addSession = async (userId, courseId, { title, date, topic }) => {
  return await addDoc(
    collection(db, 'users', userId, 'courses', courseId, 'sessions'),
    {
      title,
      date: date ?? new Date().toISOString(),
      topic: topic ?? '',
      createdAt: serverTimestamp(),
    }
  );
};

export const updateSession = async (userId, courseId, sessionId, data) => {
  await updateDoc(
    doc(db, 'users', userId, 'courses', courseId, 'sessions', sessionId),
    { ...data, updatedAt: serverTimestamp() }
  );
};

export const deleteSession = async (userId, courseId, sessionId) => {
  await deleteDoc(doc(db, 'users', userId, 'courses', courseId, 'sessions', sessionId));
};

// ─── VECTOR DATA (Canvas) ─────────────────────────────────────────────────────

export const saveVectorData = async (userId, courseId, sessionId, vectorJSON) => {
  await updateDoc(
    doc(db, 'users', userId, 'courses', courseId, 'sessions', sessionId),
    { vectorData: JSON.stringify(vectorJSON), updatedAt: serverTimestamp() }
  );
};

export const getVectorData = async (userId, courseId, sessionId) => {
  const snap = await getDoc(
    doc(db, 'users', userId, 'courses', courseId, 'sessions', sessionId)
  );
  const data = snap.data();
  return data?.vectorData ? JSON.parse(data.vectorData) : null;
};

// ─── TIMESTAMPS / ANNOTATIONS ─────────────────────────────────────────────────

export const saveAnnotations = async (userId, courseId, sessionId, annotations) => {
  await updateDoc(
    doc(db, 'users', userId, 'courses', courseId, 'sessions', sessionId),
    { annotations: JSON.stringify(annotations), updatedAt: serverTimestamp() }
  );
};

export const getAnnotations = async (userId, courseId, sessionId) => {
  const snap = await getDoc(
    doc(db, 'users', userId, 'courses', courseId, 'sessions', sessionId)
  );
  const data = snap.data();
  return data?.annotations ? JSON.parse(data.annotations) : null;
};

// ─── GOALS ────────────────────────────────────────────────────────────────────

export const getGoals = async (userId) => {
  const q = query(
    collection(db, 'users', userId, 'goals'),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const addGoal = async (userId, goalData) => {
  return await addDoc(collection(db, 'users', userId, 'goals'), {
    ...goalData,
    createdAt: serverTimestamp(),
  });
};

export const updateGoal = async (userId, goalId, data) => {
  await updateDoc(doc(db, 'users', userId, 'goals', goalId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteGoal = async (userId, goalId) => {
  await deleteDoc(doc(db, 'users', userId, 'goals', goalId));
};

// ─── TASKS ────────────────────────────────────────────────────────────────────

export const getTasks = async (userId) => {
  const q = query(
    collection(db, 'users', userId, 'tasks'),
    orderBy('date', 'asc') // Usually want them ordered by when they are due
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const addTask = async (userId, taskData) => {
  return await addDoc(collection(db, 'users', userId, 'tasks'), {
    ...taskData,
    createdAt: serverTimestamp(),
  });
};

export const updateTask = async (userId, taskId, data) => {
  await updateDoc(doc(db, 'users', userId, 'tasks', taskId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteTask = async (userId, taskId) => {
  await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
};
