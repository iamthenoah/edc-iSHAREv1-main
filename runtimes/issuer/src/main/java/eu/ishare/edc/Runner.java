package eu.ishare.edc;

import org.eclipse.edc.boot.system.runtime.BaseRuntime;

/** Runner class for the Credential Issuer EDC. */
public class Runner extends BaseRuntime {

    /**
     * Main method to start the EDC Credential Issuer
     *
     * @param args the command line arguments
     */
    public static void main(String[] args) {
        new Runner().boot(true);
    }
}
