plugins {
    `java-library`
    alias(libs.plugins.edc.build)
}

dependencies {
    // Logging dependencies
    implementation(libs.slf4j.api)

    // JWT and cryptography dependencies
    implementation(libs.nimbus.jose.jwt)
    implementation(libs.bouncycastle.provider)
    implementation(libs.bouncycastle.pkix)

    // HTTP client dependencies
    implementation(libs.httpclient5)

    // JSON processing
    implementation(libs.jackson.databind)
    implementation(libs.jackson.jsr310)

    // Testing dependencies
    testImplementation(libs.junit.jupiter)
    testImplementation(libs.mockito.core)
    testImplementation(libs.assertj.core)
    testImplementation(libs.httpclient5)

    // Runtime dependencies
    runtimeOnly(libs.logback.classic)
}

// Configure integration test execution
tasks.register<Test>("integrationTest") {
    group = "verification"
    description = "Runs integration tests"
    useJUnitPlatform {
        includeTags("integration")
    }
    shouldRunAfter(tasks.named("test"))
}

// Only exclude integration tests from regular test task if not explicitly requested
tasks.named<Test>("test") {
    if (System.getProperty("run.integration.tests") != "true") {
        useJUnitPlatform {
            excludeTags("integration")
        }
    }
}
