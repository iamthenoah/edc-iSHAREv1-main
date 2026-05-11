package eu.ishare.edc.common.exception;

public class IshareRegistryConfigurationException extends RuntimeException {

    public IshareRegistryConfigurationException(String message) {
        super(message);
    }

    public IshareRegistryConfigurationException(String message, Throwable cause) {
        super(message, cause);
    }
}
