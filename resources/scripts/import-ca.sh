#!/bin/sh
set -e

# Caddy's root CA certificate location
CA=/caddy-ca/caddy/pki/authorities/local/root.crt
JKS="$JAVA_HOME/lib/security/cacerts"
PW=changeit                                     # default password

# Import the certificate if it exists and hasn't been imported already
if [ -f "$CA" ] && ! keytool -list -cacerts \
      -storepass "$PW" -alias caddy-ca > /dev/null 2>&1; then
  echo "Importing Caddy CA certificate into Java trust store..."
  keytool -importcert -alias caddy-ca -file "$CA" \
         -cacerts -storepass "$PW" -noprompt
  echo "Caddy CA certificate imported successfully."
else
  echo "Caddy CA certificate already imported or not available."
fi

# Execute the original command (Java application)
exec "$@"
