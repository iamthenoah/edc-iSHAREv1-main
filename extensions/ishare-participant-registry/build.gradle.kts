plugins {
    `java-library`
    alias(libs.plugins.edc.build)
}

dependencies {
    // EDC dependencies
    implementation(libs.edc.bom.controlplane.base)
    implementation(libs.edc.spi.core)
    implementation(libs.edc.boot)

    // Web API dependencies
    implementation(libs.edc.spi.web)
    implementation(libs.jakarta.rsApi)
    implementation(libs.swagger.annotations)

    // OAuth client assertion dependency (from existing extension)
    implementation(project(":extensions:common:oauth-client-assertion-core"))
    implementation(project(":extensions:common:ishare-core"))
    implementation(libs.httpclient5)

    // JSON Processing
    implementation(libs.jackson.databind)
    implementation(libs.jackson.jsr310)

    // Testing dependencies
    testImplementation(libs.junit.jupiter)
    testImplementation(libs.mockito.core)
    testImplementation(libs.assertj.core)
    testImplementation(libs.edc.junit)
    testImplementation(libs.edc.boot)
    testImplementation(libs.edc.vault.hashicorp)
}

tasks.register<Test>("integrationTest") {
    group = "verification"
    description = "Runs integration tests (multiple components working together)"
    useJUnitPlatform {
        includeTags("integration")
    }
    shouldRunAfter(tasks.named("test"))
}

tasks.named<Test>("test") {
    useJUnitPlatform {
        excludeTags("ComponentTest", "integration")
    }
}
