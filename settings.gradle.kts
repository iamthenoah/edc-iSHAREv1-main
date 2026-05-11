rootProject.name = "ishare-participant-agent"

pluginManagement {
    repositories {
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        mavenCentral()
    }
}

include(":runtimes:embedded")
include(":runtimes:issuer")

include(":extensions:common:oauth-client-assertion-core")
include(":extensions:common:ishare-core")
include(":extensions:ishare-participant-registry")
include(":extensions:ishare-credential-issuer")
include(":extensions:ishare-credential-policies")
include(":extensions:participant-context-setup")
include(":extensions:development-setup")
include(":extensions:ishare-authorization-registry")
