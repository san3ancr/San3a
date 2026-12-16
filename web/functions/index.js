const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

initializeApp();

const db = getFirestore();

async function recalculate(uid) {
  const profileRef = db.collection('users').doc(uid);
  const profile = await profileRef.get();
  if (!profile.exists) return;

  const snap = await profileRef.collection('reviews').get();
  let ratingSum = 0;
  let ratingCount = 0;
  snap.forEach((doc) => {
    const rating = Number(doc.get('rating'));
    if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
      ratingSum += rating;
      ratingCount += 1;
    }
  });
  await profileRef.update({ ratingSum, ratingCount });
}

// Reviews are the only source of truth for ratings. This function keeps the
// profile aggregates in sync and runs with admin privileges so clients cannot
// manipulate them.
exports.recalculateCraftsmanRating = onDocumentWritten(
  'users/{uid}/reviews/{reviewId}',
  async (event) => {
    const uid = event.params.uid;
    if (!uid) return;
    await recalculate(uid);
  }
);

async function deleteCollection(collectionRef, batchSize = 200) {
  while (true) {
    const snap = await collectionRef.limit(batchSize).get();
    if (snap.empty) return;
    const batch = db.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}

async function deleteUserDocument(uid) {
  const userRef = db.collection('users').doc(uid);
  const profile = await userRef.get();
  const keys = profile.exists
    ? Array.from(new Set([profile.get('phoneKey'), profile.get('whatsappKey')].filter((key) => typeof key === 'string' && key.length > 0)))
    : [];

  const subcollections = await userRef.listCollections();
  for (const collectionRef of subcollections) {
    await deleteCollection(collectionRef);
  }
  await userRef.delete();

  // Release number reservations only if they still point to this account.
  for (const key of keys) {
    await db.runTransaction(async (tx) => {
      const keyRef = db.collection('contactKeys').doc(key);
      const snap = await tx.get(keyRef);
      if (snap.exists && snap.get('uid') === uid) tx.delete(keyRef);
    });
  }
}

// Deletes Auth user and Firestore data together, so no half-deleted account
// remains. The client only signs out locally after this succeeds.
exports.deleteAccount = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'يجب تسجيل الدخول أولًا.');
  }
  const uid = request.auth.uid;
  try {
    await deleteUserDocument(uid);
    await getAuth().deleteUser(uid);
    return { ok: true };
  } catch (err) {
    console.error('deleteAccount failed', uid, err);
    throw new HttpsError('internal', 'تعذّر حذف الحساب. حاول مرة أخرى.');
  }
});
