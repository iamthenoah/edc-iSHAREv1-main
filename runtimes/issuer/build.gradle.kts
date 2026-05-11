import com.bmuschko.gradle.docker.tasks.image.DockerBuildImage
import com.github.jengelman.gradle.plugins.shadow.ShadowJavaPlugin

plugins {
    id("application")
    alias(libs.plugins.shadow)
    alias(libs.plugins.docker)
}

dependencies {
    implementation(libs.edc.boot)
    runtimeOnly(project(":extensions:participant-context-setup"))
    runtimeOnly(project(":extensions:ishare-participant-registry"))
    runtimeOnly(project(":extensions:ishare-credential-issuer"))

    runtimeOnly(libs.edc.bom.controlplane.dcp) {
        exclude(group = "org.eclipse.edc", "data-plane-selector-client")
    }

    runtimeOnly(libs.edc.bom.identityhub)
    runtimeOnly(libs.edc.bom.issuerservice)

    runtimeOnly(libs.edc.vault.hashicorp)

    runtimeOnly(libs.logback.classic)
}

tasks.withType<com.github.jengelman.gradle.plugins.shadow.tasks.ShadowJar> {
    exclude("**/pom.properties", "**/pom.xm")
    mergeServiceFiles()
    archiveFileName.set("issuer.jar")
}

application {
    mainClass.set("eu.ishare.edc.Runner")
}

edcBuild {
    publish.set(false)
}

tasks.register("dockerize", DockerBuildImage::class) {
    val dockerContextDir = project.projectDir
    dockerFile.set(file("$dockerContextDir/src/main/docker/Dockerfile"))
    images.add("issuer:${project.version}")
    images.add("issuer:latest")
    if (System.getProperty("platform") != null) {
        platform.set(System.getProperty("platform"))
    }
    buildArgs.put("JAR", "build/libs/issuer.jar")
    inputDir.set(file(dockerContextDir))
    dependsOn(tasks.named(ShadowJavaPlugin.SHADOW_JAR_TASK_NAME))
}
