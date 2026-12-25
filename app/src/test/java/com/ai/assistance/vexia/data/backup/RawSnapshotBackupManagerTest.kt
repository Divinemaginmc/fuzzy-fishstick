package com.ai.assistance.vexia.data.backup

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RawSnapshotBackupManagerTest {

    @Test
    fun snapshotPackageName_acceptsVexiaPackagePrefix() {
        assertTrue(isSupportedSnapshotPackageName("com.ai.assistance.vexia"))
        assertTrue(isSupportedSnapshotPackageName("com.ai.assistance.vexia.debug"))
        assertTrue(isSupportedSnapshotPackageName("com.ai.assistance.vexia.clone"))
    }

    @Test
    fun snapshotPackageName_rejectsDifferentPackagePrefix() {
        assertFalse(isSupportedSnapshotPackageName("com.ai.assistance.other"))
        assertFalse(isSupportedSnapshotPackageName("com.example.vexia"))
    }
}
