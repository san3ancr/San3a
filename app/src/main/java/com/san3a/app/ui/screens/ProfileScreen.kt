package com.san3a.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.Button
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.TextButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import android.content.Intent
import android.net.Uri
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.san3a.app.data.ExperienceOptions
import com.san3a.app.data.UserProfile

@Composable
fun ProfileScreen(
    profile: UserProfile,
    onToggleAvailability: () -> Unit,
    onSignOut: () -> Unit,
    onDeleteAccount: () -> Unit = {},
    deleteBusy: Boolean = false,
    deleteError: String? = null
) {
    val context = LocalContext.current
    var showDeleteDialog by remember { mutableStateOf(false) }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
    ) {
        Text(
            text = "�?�?�?�?�?",
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(Modifier.height(20.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.size(80.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text(
                            text = profile.name.trim().take(1),
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Text(
                    text = profile.name,
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = if (profile.isCraftsman) "�?�?�?�? �?�?�?�?" else "�?�?�?�? ���?�?�?",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.secondary,
                    fontWeight = FontWeight.SemiBold
                )
                if (profile.isCraftsman) {
                    Spacer(Modifier.height(8.dp))
                    RatingLine(ratingAvg = profile.ratingAvg, count = profile.ratingCount)
                }
            }
        }

        Spacer(Modifier.height(16.dp))

        if (profile.isCraftsman) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    InfoRow("�?�?�?�?�?�?", profile.craft)
                    Spacer(Modifier.height(10.dp))
                    InfoRow("�?�?�?�?���?�?", profile.region)
                    Spacer(Modifier.height(10.dp))
                    InfoRow("سنوات الخبرة", ExperienceOptions.label(profile.experienceYears))
                    Spacer(Modifier.height(10.dp))
                    InfoRow("�?�?�?�?�?�?", profile.phone)
                    if (profile.whatsapp.isNotBlank()) {
                        Spacer(Modifier.height(10.dp))
                        InfoRow("�?�?�?�?�?�?", profile.whatsapp)
                    }
                    Spacer(Modifier.height(16.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "�?�?�?�? �?�?�?�?�?�?�?�?�?",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = if (profile.available) "�?�?�?�? �?�?�?�?�?�?�?�? �?�?���?�?�?�?" else "�?�?�? �?�?�?�? �?�?�?�?�?�?",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(
                            checked = profile.available,
                            onCheckedChange = { onToggleAvailability() }
                        )
                    }
                }
            }
        } else {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    InfoRow("�?�?�?�?�?�?", profile.phone)
                    if (profile.whatsapp.isNotBlank()) {
                        Spacer(Modifier.height(10.dp))
                        InfoRow("�?�?�?�?�?�?", profile.whatsapp)
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        OutlinedButton(
            onClick = {
                runCatching {
                    context.startActivity(
                        Intent(Intent.ACTION_VIEW, Uri.parse("https://san3ancr.github.io/San3a/privacy.html"))
                    )
                }
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Text("�?�?�?�?�? �?�?�?���?���?�?")
        }
        Spacer(Modifier.height(8.dp))
        OutlinedButton(
            onClick = {
                runCatching {
                    context.startActivity(
                        Intent(
                            Intent.ACTION_SENDTO,
                            Uri.parse("mailto:san3a.ncr@gmail.com?subject=���?�? �?���? �?�?�?�?")
                        )
                    )
                }
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
        ) {
            Text("���?�? �?���? �?�?�?�?�?�?")
        }

        Spacer(Modifier.height(8.dp))
        OutlinedButton(
            onClick = { showDeleteDialog = true },
            enabled = !deleteBusy,
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error)
        ) {
            if (deleteBusy) {
                CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
            } else {
                Text("�?���? �?�?�?�?�?�?")
            }
        }
        if (!deleteError.isNullOrBlank()) {
            Spacer(Modifier.height(8.dp))
            Text(
                text = deleteError,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium
            )
        }

        Spacer(Modifier.height(24.dp))
        OutlinedButton(
            onClick = onSignOut,
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error)
        ) {
            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null)
            Spacer(Modifier.size(8.dp))
            Text("�?�?�?�?�? �?�?�?�?�?�?")
        }
        Spacer(Modifier.height(16.dp))

        if (showDeleteDialog) {
            AlertDialog(
                onDismissRequest = { if (!deleteBusy) showDeleteDialog = false },
                title = { Text("�?���? �?�?�?�?�?�?") },
                text = { Text("�?�?�?�? �?���? �?�?�?�?�? �?�?�?�?�?�?�?�?. �?�? ��?�? �?�?��?�?�?") },
                confirmButton = {
                    TextButton(
                        enabled = !deleteBusy,
                        onClick = {
                            showDeleteDialog = false
                            onDeleteAccount()
                        }
                    ) { Text("�?���?") }
                },
                dismissButton = {
                    TextButton(enabled = !deleteBusy, onClick = { showDeleteDialog = false }) { Text("�?�?�?�?�?") }
                }
            )
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f)
        )
        Text(
            text = value.ifBlank { "�??" },
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurface,
            fontWeight = FontWeight.SemiBold
        )
    }
}
