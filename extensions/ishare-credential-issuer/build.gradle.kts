plugins {
    `java-library`
    alias(libs.plugins.edc.build)
}

dependencies {
    implementation(libs.edc.spi.core)
    implementation(libs.edc.boot)
    implementation(libs.edc.issuerservice.issuance.spi)

    implementation(project(":extensions:ishare-participant-registry"))
    implementation(project(":extensions:common:oauth-client-assertion-core"))
}
