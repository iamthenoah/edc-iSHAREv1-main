plugins {
    `java-library`
    alias(libs.plugins.edc.build)
}

dependencies {
    api(project(":extensions:common:oauth-client-assertion-core"))
    api(libs.edc.spi.core)
}
