package com.ai.assistance.vexia.core.tools.packTool

import com.ai.assistance.vexia.BuildConfig

internal data class ToolPkgApiVersion(
    val major: Int,
    val minor: Int,
    val patch: Int
) : Comparable<ToolPkgApiVersion> {
    override fun compareTo(other: ToolPkgApiVersion): Int {
        return compareValuesBy(
            this,
            other,
            ToolPkgApiVersion::major,
            ToolPkgApiVersion::minor,
            ToolPkgApiVersion::patch
        )
    }

    override fun toString(): String = "$major.$minor.$patch"

    companion object {
        private val VERSION_PATTERN = Regex("^(\\d+)\\.(\\d+)\\.(\\d+)$")

        fun parse(value: String): ToolPkgApiVersion {
            val normalized = value.trim()
            val match = VERSION_PATTERN.matchEntire(normalized)
                ?: throw IllegalArgumentException(
                    "ToolPkg API version must use major.minor.patch format: '$value'"
                )
            return ToolPkgApiVersion(
                major = match.groupValues[1].toInt(),
                minor = match.groupValues[2].toInt(),
                patch = match.groupValues[3].toInt()
            )
        }
    }
}

private data class VexiaVersion(
    val major: Int,
    val minor: Int,
    val patch: Int,
    val build: Int
) : Comparable<VexiaVersion> {
    override fun compareTo(other: VexiaVersion): Int {
        return compareValuesBy(
            this,
            other,
            VexiaVersion::major,
            VexiaVersion::minor,
            VexiaVersion::patch,
            VexiaVersion::build
        )
    }

    companion object {
        private val VERSION_PATTERN = Regex("^(\\d+)\\.(\\d+)\\.(\\d+)(?:\\+(\\d+))?$")

        fun parse(value: String): VexiaVersion {
            val normalized = value.trim()
            val match = VERSION_PATTERN.matchEntire(normalized)
                ?: throw IllegalArgumentException("Vexia version is not supported: '$value'")
            return VexiaVersion(
                major = match.groupValues[1].toInt(),
                minor = match.groupValues[2].toInt(),
                patch = match.groupValues[3].toInt(),
                build = match.groupValues[4].takeIf(String::isNotEmpty)?.toInt() ?: 0
            )
        }
    }
}

internal object ToolPkgApiCompatibility {
    const val LEGACY_API_VERSION = "1.0.0"
    const val API_VERSION_1_0_1 = "1.0.1"
    const val API_VERSION_1_0_1_INTRODUCED_IN_VEXIA = "1.12.1+4"
    const val API_VERSION_1_1_0 = "1.1.0"

    // 悬浮窗 API（Registry.ui.floatingWindows）随本特性引入；包含该代码的构建
    // VERSION_NAME 均 >= 1.12.2，而已发布的 v1.12.2 tag 不含此代码、不会声称支持。
    const val API_VERSION_1_1_0_INTRODUCED_IN_VEXIA = "1.12.2"
    const val API_VERSION_1_2_0 = "1.2.0"
    // Only builds containing the execution-context and subtask-policy implementation advertise
    // this capability. Earlier 1.12.2 binaries reject packages declaring 1.2.0 before loading them.
    const val API_VERSION_1_2_0_INTRODUCED_IN_VEXIA = "1.12.2"

    private val legacyApiVersion = ToolPkgApiVersion.parse(LEGACY_API_VERSION)
    private val apiVersion101 = ToolPkgApiVersion.parse(API_VERSION_1_0_1)
    private val apiVersion101IntroducedIn =
        VexiaVersion.parse(API_VERSION_1_0_1_INTRODUCED_IN_VEXIA)
    private val apiVersion110 = ToolPkgApiVersion.parse(API_VERSION_1_1_0)
    private val apiVersion110IntroducedIn =
        VexiaVersion.parse(API_VERSION_1_1_0_INTRODUCED_IN_VEXIA)
    private val apiVersion120 = ToolPkgApiVersion.parse(API_VERSION_1_2_0)
    private val apiVersion120IntroducedIn =
        VexiaVersion.parse(API_VERSION_1_2_0_INTRODUCED_IN_VEXIA)

    fun parseDeclaredApiVersion(apiVersion: String): ToolPkgApiVersion {
        return ToolPkgApiVersion.parse(apiVersion.trim().ifBlank { LEGACY_API_VERSION })
    }

    fun supportedApiVersions(vexiaVersion: String = BuildConfig.VERSION_NAME): List<ToolPkgApiVersion> {
        val currentVersion = VexiaVersion.parse(vexiaVersion)
        return buildList {
            add(legacyApiVersion)
            if (currentVersion >= apiVersion101IntroducedIn) {
                add(apiVersion101)
            }
            if (currentVersion >= apiVersion110IntroducedIn) {
                add(apiVersion110)
            }
            if (currentVersion >= apiVersion120IntroducedIn) {
                add(apiVersion120)
            }
        }
    }

    fun supportedApiVersionText(vexiaVersion: String = BuildConfig.VERSION_NAME): String {
        return supportedApiVersions(vexiaVersion).joinToString(", ")
    }

    fun requireSupported(
        apiVersion: String,
        vexiaVersion: String = BuildConfig.VERSION_NAME
    ): ToolPkgApiVersion {
        val declaredVersion = parseDeclaredApiVersion(apiVersion)
        val supportedVersions = supportedApiVersions(vexiaVersion)
        require(declaredVersion in supportedVersions) {
            "ToolPkg API version '$declaredVersion' is not supported by Vexia $vexiaVersion. " +
                "Supported ToolPkg API versions: ${supportedVersions.joinToString(", ")}. " +
                "ToolPkg API $API_VERSION_1_0_1 requires Vexia " +
                "$API_VERSION_1_0_1_INTRODUCED_IN_VEXIA or newer, and " +
                "$API_VERSION_1_1_0 requires Vexia " +
                "$API_VERSION_1_1_0_INTRODUCED_IN_VEXIA or newer. " +
                "ToolPkg API $API_VERSION_1_2_0 requires a build containing the " +
                "scoped execution and subtask-policy implementation."
        }
        return declaredVersion
    }

}
