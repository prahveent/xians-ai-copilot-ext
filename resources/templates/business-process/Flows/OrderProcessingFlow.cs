using Temporalio.Workflows;
using Temporalio.Common;
using XiansAi.Flow;

/// <summary>
/// A deterministic Business Process Flow.
///
/// Every step is a Temporal activity, providing:
///   - Automatic retry on transient failures
///   - Full audit trail in Temporal UI
///   - Durable state (survives worker restarts)
///   - Predictable, repeatable execution
///
/// Naming convention: "[AgentTeam name]:[Flow name]"
/// </summary>
[Workflow("My Agent:Order Processing Flow")]
public class OrderProcessingFlow : FlowBase
{
    /// <summary>
    /// Default retry policy for transient operations.
    /// WARNING: Temporal defaults to INFINITE retries — always set MaximumAttempts.
    /// </summary>
    private static readonly RetryPolicy DefaultRetryPolicy = new()
    {
        InitialInterval = TimeSpan.FromSeconds(1),
        MaximumInterval = TimeSpan.FromMinutes(2),
        BackoffCoefficient = 2.0,
        MaximumAttempts = 5,
        // Errors of these types will NOT be retried
        NonRetryableErrorTypes = new[] { "ValidationException", "AuthenticationException" }
    };

    [WorkflowRun]
    public async Task<string> Run(string orderId, string customerId)
    {
        // STEP 1: Validate input — non-retryable (fail fast, 1 attempt)
        await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.ValidateOrder(orderId, customerId),
            new ActivityOptions
            {
                ScheduleToCloseTimeout = TimeSpan.FromMinutes(1),
                RetryPolicy = new RetryPolicy { MaximumAttempts = 1 }
            });

        // STEP 2: Reserve inventory — retryable
        await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.ReserveInventory(orderId),
            new ActivityOptions
            {
                ScheduleToCloseTimeout = TimeSpan.FromMinutes(5),
                RetryPolicy = DefaultRetryPolicy
            });

        // STEP 3: Process payment — retryable with stricter timeout
        var paymentResult = await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.ProcessPayment(orderId, customerId),
            new ActivityOptions
            {
                ScheduleToCloseTimeout = TimeSpan.FromMinutes(10),
                StartToCloseTimeout = TimeSpan.FromMinutes(5), // per-attempt limit
                RetryPolicy = DefaultRetryPolicy
            });

        // STEP 4: Notify customer — best-effort (won't fail the whole flow)
        await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.NotifyCustomer(customerId, orderId, paymentResult),
            new ActivityOptions
            {
                ScheduleToCloseTimeout = TimeSpan.FromMinutes(2),
                RetryPolicy = new RetryPolicy { MaximumAttempts = 3 }
            });

        return $"Order {orderId} completed. Payment: {paymentResult}";
    }
}
