plugins {
    `java-library`
    alias(libs.plugins.edc.build)
}

dependencies {
    implementation(libs.edc.spi.core)
    implementation(libs.edc.boot)
    implementation(libs.edc.bom.controlplane.base)
    implementation(libs.edc.ih.spi)
    implementation(libs.edc.ih.spi.credentials)
}
