package eu.ishare.oauth2.client.util;

import java.util.Objects;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Supplier;

/**
 * Framework-agnostic Result type that provides API compatibility with Eclipse EDC's Result class.
 * This enables seamless interchangeability between implementations while maintaining framework independence.
 *
 * <p>This class represents either a successful result containing a value, or a failed result containing
 * an error message. It provides a functional programming approach to error handling without exceptions.
 *
 * @param <T> The type of the success value
 */
public class Result<T> {
    private final T content;
    private final String failureDetail;
    private final boolean success;

    private Result(T content, String failureDetail, boolean success) {
        this.content = content;
        this.failureDetail = failureDetail;
        this.success = success;
    }

    /**
     * Creates a successful result with the given content.
     *
     * @param content The success value
     * @param <T> The type of the value
     * @return A successful Result
     */
    public static <T> Result<T> success(T content) {
        return new Result<>(content, null, true);
    }

    /**
     * Creates a failed result with the given error message.
     *
     * @param failureDetail The error message
     * @param <T> The type of the value
     * @return A failed Result
     */
    public static <T> Result<T> failure(String failureDetail) {
        return new Result<>(null, failureDetail, false);
    }

    /**
     * Returns true if this result represents a successful operation.
     *
     * @return true if successful, false otherwise
     */
    public boolean succeeded() {
        return success;
    }

    /**
     * Returns true if this result represents a failed operation.
     *
     * @return true if failed, false otherwise
     */
    public boolean failed() {
        return !success;
    }

    /**
     * Gets the success value. Only valid if succeeded() returns true.
     *
     * @return The success value
     * @throws IllegalStateException if called on a failed result
     */
    public T getContent() {
        if (!success) {
            throw new IllegalStateException("Cannot get content from failed result");
        }
        return content;
    }

    /**
     * Gets the error message. Only valid if failed() returns true.
     *
     * @return The error message
     */
    public String getFailureDetail() {
        return failureDetail;
    }

    /**
     * Executes the given action if this result is successful.
     *
     * @param action The action to execute with the success value
     * @return This result for chaining
     */
    public Result<T> onSuccess(Consumer<T> action) {
        if (success) {
            action.accept(content);
        }
        return this;
    }

    /**
     * Executes the given action if this result is a failure.
     *
     * @param action The action to execute with the error message
     * @return This result for chaining
     */
    public Result<T> onFailure(Consumer<String> action) {
        if (!success) {
            action.accept(failureDetail);
        }
        return this;
    }

    /**
     * Maps the success value to a new value if this result is successful.
     *
     * @param mapper The mapping function
     * @param <U> The type of the new value
     * @return A new Result with the mapped value or the same failure
     */
    public <U> Result<U> map(Function<T, U> mapper) {
        if (success) {
            try {
                return Result.success(mapper.apply(content));
            } catch (Exception e) {
                return Result.failure("Mapping failed: " + e.getMessage());
            }
        } else {
            return Result.failure(failureDetail);
        }
    }

    /**
     * Flat maps the success value to a new Result if this result is successful.
     *
     * @param mapper The mapping function that returns a Result
     * @param <U> The type of the new value
     * @return The result of the mapping function or the same failure
     */
    public <U> Result<U> flatMap(Function<T, Result<U>> mapper) {
        if (success) {
            try {
                return mapper.apply(content);
            } catch (Exception e) {
                return Result.failure("Flat mapping failed: " + e.getMessage());
            }
        } else {
            return Result.failure(failureDetail);
        }
    }

    /**
     * Returns the success value or the provided default value if this is a failure.
     *
     * @param defaultValue The default value to return on failure
     * @return The success value or the default value
     */
    public T orElse(T defaultValue) {
        return success ? content : defaultValue;
    }

    /**
     * Returns the success value or the value provided by the supplier if this is a failure.
     *
     * @param supplier The supplier to provide the default value
     * @return The success value or the supplied value
     */
    public T orElseGet(Supplier<T> supplier) {
        return success ? content : supplier.get();
    }

    /**
     * Returns the success value or throws the provided exception if this is a failure.
     *
     * @param exceptionSupplier The supplier for the exception to throw
     * @param <X> The type of the exception
     * @return The success value
     * @throws X if this is a failure
     */
    public <X extends Throwable> T orElseThrow(Supplier<? extends X> exceptionSupplier) throws X {
        if (success) {
            return content;
        } else {
            throw exceptionSupplier.get();
        }
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Result<?> result = (Result<?>) o;
        return success == result.success && 
            Objects.equals(content, result.content) && 
            Objects.equals(failureDetail, result.failureDetail);
    }

    @Override
    public int hashCode() {
        return Objects.hash(content, failureDetail, success);
    }

    @Override
    public String toString() {
        if (success) {
            return "Result.success(" + content + ")";
        } else {
            return "Result.failure('" + failureDetail + "')";
        }
    }
}
