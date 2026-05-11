plugins {
    `java-library`
    alias(libs.plugins.edc.build)
    alias(libs.plugins.spotless)
}

buildscript {
    dependencies {
        val edcVersion: String by project
        classpath("org.eclipse.edc.autodoc:org.eclipse.edc.autodoc.gradle.plugin:$edcVersion")
    }
}

val edcBuildId = libs.plugins.edc.build.get().pluginId
val spotlessPluginId = libs.plugins.spotless.get().pluginId
val edcVersion: String by project

allprojects {
    apply(plugin = edcBuildId)
    apply(plugin = "org.eclipse.edc.autodoc")
    apply(plugin = spotlessPluginId)

    configure<org.eclipse.edc.plugins.autodoc.AutodocExtension> {
        processorVersion.set(edcVersion)
    }

    configure<org.eclipse.edc.plugins.edcbuild.extensions.BuildExtension> {
        pom {
            projectName.set("ishare participant agent")
            projectUrl.set("https://github.com/iSHAREScheme/edc-iSHAREv1")
        }
    }

    // Configure Spotless to match checkstyle rules and allow scoping to staged files
    configure<com.diffplug.gradle.spotless.SpotlessExtension> {
        java {
            // Use custom formatting instead of Google Java Format to avoid conflicts with checkstyle
            importOrder("", "java", "javax", "\\#")
            removeUnusedImports()
            formatAnnotations()

            val filesProp = if (project.hasProperty("spotlessFiles")) project.findProperty("spotlessFiles") as String else null
            if (!filesProp.isNullOrBlank()) {
                val stagedFiles =
                    filesProp.lineSequence()
                        .map { it.trim() }
                        .filter { it.isNotEmpty() && it.endsWith(".java") }
                        .toList()
                val effectiveTargets = if (stagedFiles.isNotEmpty()) stagedFiles else listOf("spotless.noop.java")
                target(effectiveTargets)
            } else {
                // Default project-wide targets
                target("src/main/java/**/*.java", "src/test/java/**/*.java")
                targetExclude("**/build/**")
            }
        }

        // Add Kotlin formatting for build scripts
        kotlin {
            val filesProp = if (project.hasProperty("spotlessFiles")) project.findProperty("spotlessFiles") as String else null
            if (!filesProp.isNullOrBlank()) {
                val stagedFiles =
                    filesProp.lineSequence()
                        .map { it.trim() }
                        .filter { it.isNotEmpty() && it.endsWith(".kts") }
                        .toList()
                val effectiveTargets = if (stagedFiles.isNotEmpty()) stagedFiles else listOf("spotless.noop.kts")
                target(effectiveTargets)
            } else {
                target("**/*.kts")
            }
            ktlint()
        }
    }
}
