using XiansAi.Messaging;

/// <summary>
/// DataProcessor handles structured Data messages sent to this flow from external systems
/// via REST API (type=Data) or WebSocket.
///
/// The method name must match the "text" field of the incoming Data message.
///
/// REST call example:
///   POST /api/user/rest/converse?workflow=My+Agent:Data+Processor+Flow&type=Data&text=ProcessOrder
///   Content-Type: application/json
///   { "OrderId": "123", "CustomerId": "456" }
///
/// Registration in Program.cs:
///   flow.SetDataProcessor&lt;OrderDataProcessor&gt;();           // Activity mode
///   flow.SetDataProcessor&lt;OrderDataProcessor&gt;(processInWorkflow: true); // Workflow mode
/// </summary>
public class OrderDataProcessor
{
    private readonly MessageThread _messageThread;

    // Use this constructor in Activity mode (processInWorkflow: false)
    public OrderDataProcessor(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    // Invoked when an external system sends: text="ProcessOrder", body=OrderRequest JSON
    public async Task<OrderResult> ProcessOrder(OrderRequest request)
    {
        // Validate input
        if (string.IsNullOrEmpty(request.OrderId))
            throw new ArgumentException("OrderId is required");

        // TODO: Implement processing logic
        return new OrderResult
        {
            OrderId = request.OrderId,
            Status = "processed",
            ProcessedAt = DateTime.UtcNow
        };
    }

    // Invoked when an external system sends: text="GetOrderStatus", body={"orderId":"..."}
    public OrderStatus GetOrderStatus(string orderId)
    {
        // TODO: Look up order status
        return new OrderStatus { OrderId = orderId, Status = "pending" };
    }
}

public class OrderRequest
{
    public required string OrderId { get; set; }
    public string? CustomerId { get; set; }
}

public class OrderResult
{
    public required string OrderId { get; set; }
    public required string Status { get; set; }
    public DateTime ProcessedAt { get; set; }
}

public class OrderStatus
{
    public required string OrderId { get; set; }
    public required string Status { get; set; }
}
