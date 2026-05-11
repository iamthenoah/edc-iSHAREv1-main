# Setting Up iSHARE Extensions in EDC

This guide explains how to configure and run Eclipse Dataspace Connector (EDC) with the iSHARE Participant Registry and Authorization Registry extensions.

## Overview

The iSHARE extensions enable EDC to:
- **Participant Registry Extension**: Verify that participants have active membership in dataspaces before contracts are finalized
- **Authorization Registry Extension**: Check delegation rights and licences when data transfers begin

Both extensions are automatically enabled when they are included in the EDC runtime build. Configuration properties are required for the extensions to connect to iSHARE registries and function properly.

## Prerequisites

Before configuring the extensions, ensure you have:

1. **iSHARE Credentials**: Private key and certificate for authenticating with iSHARE registries
2. **Vault Access**: HashiCorp Vault configured and accessible (for storing credentials securely)
3. **Registry Endpoints**: URLs for the iSHARE Participant Registry and Authorization Registry you want to use

## Building EDC Runtime with Extensions

The iSHARE extensions must be included in your EDC runtime build. Add them as runtime dependencies in your build configuration file (e.g., `build.gradle.kts`):

```kotlin
dependencies {
    // ... other dependencies ...
    
    runtimeOnly(project(":extensions:ishare-participant-registry"))
    runtimeOnly(project(":extensions:ishare-authorization-registry"))
}
```

After adding the dependencies:

1. **Build the runtime**: Run your build command (e.g., `./gradlew build`)
2. **Package the JAR**: The extensions will be included in the final runtime JAR file
3. **Deploy**: Use the built JAR to run EDC with iSHARE support

**Note**: The extensions are automatically discovered and loaded when EDC starts, as long as they are included in the runtime JAR and the configuration properties are set.

## Configuration

Add the following properties to your EDC configuration file (typically `*.properties`):

### Participant Registry Configuration

```properties
# Your participant's identifier (DID format)
ishare.registry.participant.id=did:web:your-participant.test

# Your iSHARE party ID (EORI format)
ishare.registry.client.id=EU.EORI.YOURPARTYID

# The registry's party ID (audience for authentication)
ishare.registry.audience=EU.EORI.REGISTRYPARTYID

# URL to get authentication tokens from the registry
ishare.registry.token.endpoint=https://registry.example.com/connect/token

# URL to query participant information
ishare.registry.parties.endpoint=https://registry.example.com/parties

# Vault aliases for your private key and certificate
ishare.registry.private.key.alias=your-participant-key
ishare.registry.certificate.alias=your-participant-cert
```

### Authorization Registry Configuration

```properties
# Your participant's identifier (DID format)
ishare.authorization.participant.id=did:web:your-participant.test

# Your iSHARE party ID (EORI format)
ishare.authorization.client.id=EU.EORI.YOURPARTYID

# The authorization registry's party ID (audience for authentication)
ishare.authorization.oauth.audience=EU.EORI.AUTHORIZATIONREGISTRY

# URL to get authentication tokens from the authorization registry
ishare.authorization.token.endpoint=https://ar.example.com/connect/token

# URL to query delegation evidence
ishare.authorization.delegation.endpoint=https://ar.example.com/delegation

# Vault aliases for your private key and certificate
ishare.authorization.private.key.alias=your-participant-key
ishare.authorization.certificate.alias=your-participant-cert
```

## Property Descriptions

### Participant Registry Properties

| Property | Description | Example |
|----------|-------------|---------|
| `ishare.registry.participant.id` | Your participant's unique identifier in DID format | `did:web:pa0.test` |
| `ishare.registry.client.id` | Your iSHARE party ID (EORI format) | `EU.EORI.ATNEXYOTESTPA0` |
| `ishare.registry.audience` | The registry's party ID for authentication | `EU.EORI.NLTESTPIRSAT1` |
| `ishare.registry.token.endpoint` | URL where you get authentication tokens | `https://registry.example.com/connect/token` |
| `ishare.registry.parties.endpoint` | URL to query participant information | `https://registry.example.com/parties` |
| `ishare.registry.private.key.alias` | Vault alias for your private key | `pa0-ishare-test-key` |
| `ishare.registry.certificate.alias` | Vault alias for your certificate | `pa0-ishare-test-cert` |

### Authorization Registry Properties

| Property | Description | Example |
|----------|-------------|---------|
| `ishare.authorization.participant.id` | Your participant's unique identifier in DID format | `did:web:pa0.test` |
| `ishare.authorization.client.id` | Your iSHARE party ID (EORI format) | `EU.EORI.ATNEXYOTESTPA0` |
| `ishare.authorization.oauth.audience` | The authorization registry's party ID | `EU.EORI.NL000000004` |
| `ishare.authorization.token.endpoint` | URL where you get authentication tokens | `https://ar.example.com/connect/token` |
| `ishare.authorization.delegation.endpoint` | URL to query delegation evidence | `https://ar.example.com/delegation` |
| `ishare.authorization.private.key.alias` | Vault alias for your private key | `pa0-ishare-test-key` |
| `ishare.authorization.certificate.alias` | Vault alias for your certificate | `pa0-ishare-test-cert` |

## Setting Up Credentials in Vault

Before starting EDC, you must store your private key and certificate in HashiCorp Vault using the aliases specified in your configuration:

1. **Store Private Key**: Add your private key to Vault with the alias from `ishare.registry.private.key.alias` and `ishare.authorization.private.key.alias`
2. **Store Certificate**: Add your certificate to Vault with the alias from `ishare.registry.certificate.alias` and `ishare.authorization.certificate.alias`

The extensions will automatically load these credentials when EDC starts.

## Starting EDC

Once configuration is complete:

1. **Build the runtime** with the extensions included (see "Building EDC Runtime with Extensions" above)
2. Ensure Vault is running and accessible
3. Verify credentials are stored in Vault with the correct aliases
4. Start EDC using the built runtime JAR

The extensions will:
- Automatically register policy constraint functions for membership and authorization checks
- Enable REST API endpoints for querying participant information and delegation evidence
- Start evaluating iSHARE policies during contract negotiations and data transfers

## Verification

After starting EDC, you can verify the extensions are working:

1. **Check Logs**: Look for messages like "iSHARE Participant Registry Extension initialized successfully"
2. **Test API Endpoints**: The iSHARE API endpoints should be available at `/api/ishare/v1/ishare/participants` and `/api/ishare/v1/ishare/delegation`
3. **Test Policies**: Create a policy with iSHARE constraints and verify they are evaluated during contract negotiation or transfer

## Optional Configuration

### API Port and Path

You can customize the iSHARE API endpoints:

```properties
# Default port is 8100
web.http.ishare.port=8100

# Default path is /api/ishare
web.http.ishare.path=/api/ishare

# API key for authentication (default: password)
web.http.ishare.auth.key=password
```

### Timeouts

Adjust timeout settings if needed:

```properties
# Token TTL in seconds (default: 30)
ishare.registry.token.ttl.seconds=30
ishare.authorization.token.ttl.seconds=30

# Request timeout in seconds (default: 30)
ishare.registry.timeout.seconds=30
ishare.authorization.timeout.seconds=30
```

## Troubleshooting

**Extension not initializing:**
- Verify the extensions are included in the runtime build (check `build.gradle.kts` or similar)
- Check that all required configuration properties are set
- Verify Vault is accessible and credentials are stored correctly
- Check logs for specific error messages

**Authentication failures:**
- Verify your party ID (client.id) matches your iSHARE registration
- Ensure the audience matches the registry's party ID
- Check that private key and certificate are correctly stored in Vault

**Policy evaluation not working:**
- Ensure policies use the correct iSHARE constraint identifiers (e.g., `ishare:hasDataspaceMembership`)
- Verify the participant has the required membership/credentials in the registry
- Check that policies are assigned to the correct contract definition fields

