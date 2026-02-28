using Temporalio.Activities;

/// <summary>
/// Temporal activities for OrderProcessingFlow.
///
/// Activities are the individual steps of a business process.
/// They should:
///   - Throw ApplicationFailureException for transient errors (will be retried by Temporal)
///   - Throw ApplicationFailureException with nonRetryable: true for permanent/validation errors
///   - Be idempotent when possible (Temporal may retry them)
/// </summary>
public class OrderActivities
{
    [Activity]
    public async Task ValidateOrder(string orderId, string customerId)
    {
        // Validation failures are permanent — mark as non-retryable
        if (string.IsNullOrWhiteSpace(orderId))
            throw new ApplicationFailureException(
                "Order ID is required",
                null,
                nonRetryable: true);

        if (string.IsNullOrWhiteSpace(customerId))
            throw new ApplicationFailureException(
                "Customer ID is required",
                null,
                nonRetryable: true);

        // TODO: Additional validation logic
        await Task.CompletedTask;
    }

    [Activity]
    public async Task ReserveInventory(string orderId)
    {
        try
        {
            // TODO: Call inventory service
            await Task.CompletedTask;
        }
        catch (HttpRequestException ex)
        {
            // Transient network error — Temporal will retry
            throw new ApplicationFailureException(
                $"Inventory service unavailable: {ex.Message}", ex);
        }
    }

    [Activity]
    public async Task<string> ProcessPayment(string orderId, string customerId)
    {
        try
        {
            // TODO: Call payment provider
            await Task.CompletedTask;
            return "PAYMENT_CONFIRMED";
        }
        catch (UnauthorizedAccessException ex)
        {
            // Auth failures are permanent — don't retry
            throw new ApplicationFailureException(
                "Payment authorization failed",
                ex,
                nonRetryable: true);
        }
        catch (Exception ex)
        {
            // Other failures are transient — will be retried
            throw new ApplicationFailureException(
                $"Payment processing error: {ex.Message}", ex);
        }
    }

    [Activity]
    public async Task NotifyCustomer(string customerId, string orderId, string paymentResult)
    {
        // TODO: Send email/push notification
        Console.WriteLine($"Notifying customer {customerId}: Order {orderId} — {paymentResult}");
        await Task.CompletedTask;
    }
}
