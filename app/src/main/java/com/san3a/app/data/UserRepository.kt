package com.san3a.app.data

import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

class UserRepository {

    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
    private val users = db.collection("users")

    fun observeProfile(uid: String): Flow<UserProfile?> = callbackFlow {
        val registration = users.document(uid).addSnapshotListener { snapshot, error ->
            if (error != null) {
                // Emit fallback but keep listening; closing would make the flow terminal.
                trySend(null)
                return@addSnapshotListener
            }
            trySend(snapshot?.toObject(UserProfile::class.java))
        }
        awaitClose { registration.remove() }
    }

    fun observeCraftsmen(): Flow<List<UserProfile>> = callbackFlow {
        val registration = users
            .whereEqualTo("role", UserRole.CRAFTSMAN.value)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    trySend(emptyList())
                    return@addSnapshotListener
                }
                val list = snapshot?.documents
                    ?.mapNotNull { it.toObject(UserProfile::class.java) }
                    ?: emptyList()
                trySend(list)
            }
        awaitClose { registration.remove() }
    }

    fun observeReviews(craftsmanUid: String): Flow<List<Review>> = callbackFlow {
        val registration = users.document(craftsmanUid)
            .collection("reviews")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    trySend(emptyList())
                    return@addSnapshotListener
                }
                val list = snapshot?.documents
                    ?.mapNotNull { it.toObject(Review::class.java) }
                    ?: emptyList()
                trySend(list)
            }
        awaitClose { registration.remove() }
    }

    suspend fun getProfile(uid: String): UserProfile? {
        return users.document(uid).get().await().toObject(UserProfile::class.java)
    }

    suspend fun saveProfile(profile: UserProfile) {
        val docRef = users.document(profile.uid)
        val existing = docRef.get().await()
        val data = mutableMapOf<String, Any?>(
            "uid" to profile.uid,
            "name" to profile.name,
            "phone" to profile.phone,
            "whatsapp" to profile.whatsapp,
            "role" to profile.role,
            "craft" to profile.craft,
            "region" to profile.region,
            "available" to profile.available,
            "latitude" to profile.latitude,
            "longitude" to profile.longitude
        )

        if (existing.exists()) {
            // Preserve server/derived fields; never overwrite them from client.
            val createdAt = existing.getLong("createdAt")
            if (createdAt != null) data["createdAt"] = createdAt
        } else {
            data["createdAt"] = if (profile.createdAt > 0L) profile.createdAt else System.currentTimeMillis()
            data["ratingSum"] = 0L
            data["ratingCount"] = 0L
        }

        // Merge so fields not managed here (e.g. fcmToken, server-managed ratings) are preserved.
        docRef.set(data, SetOptions.merge()).await()
    }

    suspend fun updateAvailability(uid: String, available: Boolean) {
        users.document(uid).update("available", available).await()
    }

    /**
     * Updates FCM token without creating a ghost user document.
     * @return true when updated, false when user profile document does not exist.
     */
    suspend fun updateFcmToken(uid: String, token: String): Boolean {
        return try {
            users.document(uid).update("fcmToken", token).await()
            true
        } catch (e: FirebaseFirestoreException) {
            if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) false else throw e
        }
    }

    suspend fun deleteProfile(uid: String) {
        users.document(uid).delete().await()
    }

    suspend fun submitReview(craftsmanUid: String, review: Review) {
        // Write review only; ratingSum/ratingCount are aggregated by a Cloud Function.
        val reviewRef = users.document(craftsmanUid)
            .collection("reviews")
            .document(review.userId)
        reviewRef.set(review.toMap(), SetOptions.merge()).await()
    }

    private fun Review.toMap(): Map<String, Any?> = mapOf(
        "userId" to userId,
        "userName" to userName,
        "rating" to rating,
        "comment" to comment,
        "createdAt" to createdAt
    )
}
