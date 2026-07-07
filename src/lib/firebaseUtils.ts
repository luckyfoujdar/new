/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { doc, setDoc, getDoc, collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { db, auth } from "./firebase";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error Detailed: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Firestore operations with error wrappers
export async function saveUserProfile(userId: string, email: string, fullName: string) {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, {
      uid: userId,
      email,
      fullName,
      createdAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProfile(userId: string) {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, "users", userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data();
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createBooking(data: {
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  comments?: string;
}) {
  if (!auth.currentUser) throw new Error("User must be authenticated to book an appointment.");
  const bookingId = "BOOK-" + Date.now();
  const path = `bookings/${bookingId}`;
  try {
    const bookingDocRef = doc(db, "bookings", bookingId);
    const bookingPayload = {
      bookingId,
      userId: auth.currentUser.uid,
      serviceId: data.serviceId,
      serviceName: data.serviceName,
      date: data.date,
      time: data.time,
      comments: data.comments || "",
      status: "pending" as const,
      createdAt: new Date().toISOString()
    };
    await setDoc(bookingDocRef, bookingPayload);
    return bookingPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserBookings() {
  if (!auth.currentUser) return [];
  const path = "bookings";
  try {
    // If the logged in user is the admin, fetch all bookings
    if (auth.currentUser.email === "luckyfoujdarr@gmail.com") {
      return await getAllBookings();
    }
    const q = query(collection(db, "bookings"), where("userId", "==", auth.currentUser.uid));
    const querySnapshot = await getDocs(q);
    const list: any[] = [];
    querySnapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAllBookings() {
  const path = "bookings";
  try {
    const q = query(collection(db, "bookings"));
    const querySnapshot = await getDocs(q);
    const list: any[] = [];
    querySnapshot.forEach((doc) => {
      list.push(doc.data());
    });
    // Sort by createdAt descending
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAllUsers() {
  const path = "users";
  try {
    const q = query(collection(db, "users"));
    const querySnapshot = await getDocs(q);
    const list: any[] = [];
    querySnapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateBookingStatus(bookingId: string, status: "pending" | "confirmed" | "completed") {
  const path = `bookings/${bookingId}`;
  try {
    const bookingDocRef = doc(db, "bookings", bookingId);
    const snap = await getDoc(bookingDocRef);
    if (!snap.exists()) throw new Error("Booking does not exist.");
    const existingData = snap.data();
    await setDoc(bookingDocRef, {
      ...existingData,
      status
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBookingAdmin(bookingId: string, updates: {
  date: string;
  time: string;
  comments: string;
  status: "pending" | "confirmed" | "completed";
}) {
  const path = `bookings/${bookingId}`;
  try {
    const bookingDocRef = doc(db, "bookings", bookingId);
    const snap = await getDoc(bookingDocRef);
    if (!snap.exists()) throw new Error("Booking does not exist.");
    const existingData = snap.data();
    await setDoc(bookingDocRef, {
      ...existingData,
      ...updates
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookingAdmin(bookingId: string) {
  const path = `bookings/${bookingId}`;
  try {
    const { deleteDoc } = await import("firebase/firestore");
    const bookingDocRef = doc(db, "bookings", bookingId);
    await deleteDoc(bookingDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createBookingAsAdmin(data: {
  userId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  comments?: string;
  status?: "pending" | "confirmed" | "completed";
}) {
  const bookingId = "BOOK-" + Date.now();
  const path = `bookings/${bookingId}`;
  try {
    const bookingDocRef = doc(db, "bookings", bookingId);
    const bookingPayload = {
      bookingId,
      userId: data.userId,
      serviceId: data.serviceId,
      serviceName: data.serviceName,
      date: data.date,
      time: data.time,
      comments: data.comments || "",
      status: data.status || "pending",
      createdAt: new Date().toISOString()
    };
    await setDoc(bookingDocRef, bookingPayload);
    return bookingPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createFeedback(data: {
  serviceId: string;
  serviceName: string;
  rating: number;
  comment: string;
}) {
  if (!auth.currentUser) throw new Error("User must be signed in to submit feedback.");
  
  let userName = "Anonymous Citizen";
  try {
    const userProfile = await getUserProfile(auth.currentUser.uid);
    if (userProfile && userProfile.fullName) {
      userName = userProfile.fullName;
    } else if (auth.currentUser.email) {
      userName = auth.currentUser.email.split("@")[0];
    }
  } catch (e) {
    console.warn("Failed to fetch full name, using email/default.", e);
    if (auth.currentUser.email) {
      userName = auth.currentUser.email.split("@")[0];
    }
  }

  const feedbackId = "FB-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  const path = `feedbacks/${feedbackId}`;
  
  try {
    const feedbackDocRef = doc(db, "feedbacks", feedbackId);
    const feedbackPayload = {
      feedbackId,
      userId: auth.currentUser.uid,
      userName,
      serviceId: data.serviceId,
      serviceName: data.serviceName,
      rating: data.rating,
      comment: data.comment,
      createdAt: new Date().toISOString()
    };
    await setDoc(feedbackDocRef, feedbackPayload);
    return feedbackPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function getFeedbacksForService(serviceId: string) {
  const path = "feedbacks";
  try {
    const q = query(collection(db, "feedbacks"), where("serviceId", "==", serviceId));
    const querySnapshot = await getDocs(q);
    const list: any[] = [];
    querySnapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function getAllFeedbacks() {
  const path = "feedbacks";
  try {
    const q = query(collection(db, "feedbacks"));
    const querySnapshot = await getDocs(q);
    const list: any[] = [];
    querySnapshot.forEach((doc) => {
      list.push(doc.data());
    });
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function deleteFeedback(feedbackId: string) {
  const path = `feedbacks/${feedbackId}`;
  try {
    const { deleteDoc } = await import("firebase/firestore");
    const feedbackDocRef = doc(db, "feedbacks", feedbackId);
    await deleteDoc(feedbackDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}
