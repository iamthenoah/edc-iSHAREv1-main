plugins {
    `java-library`
    alias(libs.plugins.edc.build)
}

dependencies {
    implementation(libs.edc.bom.controlplane.base)
    implementation(libs.edc.spi.core)
    implementation(libs.edc.spi.web)
    implementation(libs.edc.boot)

    implementation(project(":extensions:common:oauth-client-assertion-core"))
    implementation(project(":extensions:common:ishare-core"))
    implementation(project(":extensions:ishare-participant-registry"))
    implementation(libs.httpclient5)

    implementation(libs.jackson.databind)
    implementation(libs.jackson.jsr310)

    // API dependencies
    implementation(libs.jakarta.rsApi)
    implementation(libs.swagger.annotations)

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
