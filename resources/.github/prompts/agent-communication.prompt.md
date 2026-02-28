---
agent: agent
description: Set up agent-to-agent communication patterns in XiansAI including handoffs, synchronous chat/data RPC, async events, and proactive messaging.
---

# Set Up Agent-to-Agent Communication

XiansAI supports multiple communication patterns between agents. Use this prompt to implement the right pattern for your use case.

## Decision Guide

| Need | Pattern | API |
|---|---|---|
| Transfer conversation to another agent | Handoff | `_messageThread.SendHandoff()` |
| Ask another agent a question, wait for answer | Sync Chat | `MessageHub.Agent2Agent.SendChat()` |
| Call a method on another agent with structured data | Sync Data RPC | `MessageHub.Agent2Agent.SendData()` |
| Notify another flow asynchronously (fire-and-forget) | Async Event | `MessageHub.SendFlowMessage()` |
| Send message to user from background process | Proactive | `MessageHub.Agent2User.SendChat()` |

---

## Pattern 1: Handoff

Transfer the user's active conversation to a specialist agent.

```csharp
using XiansAi.Flow.Router.Plugins;
using XiansAi.Messaging;

public class HandoffCapabilities
{
    private readonly MessageThread _messageThread;

    public HandoffCapabilities(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    [Capability("Hand off to the {TargetAgent} specialist")]
    [Parameter("userMessage", "The original user message to preserve context")]
    [Returns("Name of the agent that took over")]
    public string HandoffTo{TargetAgent}(string userMessage)
    {
        // MUST set SkipResponse = true BEFORE handoff to prevent duplicate messages
        _messageThread.SkipResponse = true;
        _messageThread.SendHandoff(typeof({TargetAgentBot}), userMessage);
        return typeof({TargetAgentBot}).Name;
    }
}
```

```csharp
// Program.cs
bot.AddCapabilities<HandoffCapabilities>();
```

---

## Pattern 2: Synchronous Chat (Agent asks Agent)

Ask another agent a natural-language question and wait for the response.

```csharp
using XiansAi.Messaging;

// In a capability or workflow:
var response = await MessageHub.Agent2Agent.SendChat(
    targetWorkflowType: typeof({TargetBotClass}),
    message: "Analyze the following content and return a summary: " + content);

if (response != null)
{
    var summary = response.Text;
    // use summary...
}
```

With timeout:
```csharp
var response = await MessageHub.Agent2Agent.SendChat(
    targetWorkflowType: typeof({TargetBotClass}),
    message: prompt,
    timeoutSeconds: 120);
```

By specific workflow ID (non-singleton):
```csharp
var response = await MessageHub.Agent2Agent.SendChat(
    workflowIdOrType: "CustomerService-instance-123",
    message: "Please review this ticket");
```

---

## Pattern 3: Synchronous Data RPC (structured data call)

Call a specific method on another agent with typed data, get a typed response.

```csharp
using XiansAi.Messaging;

// Sender side:
var response = await MessageHub.Agent2Agent.SendData(
    targetWorkflowType: typeof({TargetProcessorFlow}),
    data: new {RequestType} { {Field1} = value1, {Field2} = value2 },
    methodName: "{MethodName}");

var result = response?.Data; // deserialize as needed
```

The receiving agent must have a DataProcessor registered:

```csharp
// Receiver's DataProcessor:
public class {TargetDataProcessor}
{
    private readonly MessageThread _messageThread;

    public {TargetDataProcessor}(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    public async Task<{ResponseType}> {MethodName}({RequestType} request)
    {
        // Process and return
        return new {ResponseType} { /* ... */ };
    }
}

// Register in Program.cs:
flow.SetDataProcessor<{TargetDataProcessor}>();
```

---

## Pattern 4: Asynchronous Events (fire-and-forget)

Send a typed event to another flow without waiting for a response.

**Sender:**
```csharp
using XiansAi.Messaging;

// Define event payload
public class {EventPayload}
{
    public required string {Field1} { get; set; }
    public required string {Field2} { get; set; }
}

// Send event
MessageHub.SendFlowMessage(
    typeof({TargetFlow}),
    new {EventPayload} { {Field1} = value1, {Field2} = value2 });
```

**Receiver:**
```csharp
public class {TargetFlow} : FlowBase
{
    private readonly Queue<{EventPayload}> _queue = new();

    public {TargetFlow}()
    {
        _messageHub.SubscribeAsyncFlowMessageHandler<{EventPayload}>(async args =>
        {
            if (args.Payload != null)
                _queue.Enqueue(args.Payload);
        });
    }

    [WorkflowRun]
    public async Task Run()
    {
        await Workflow.WaitConditionAsync(() => _queue.Count > 0);
        var payload = _queue.Dequeue();
        // process payload...
    }
}
```

---

## Pattern 5: Proactive Messaging (agent contacts user)

Send messages to users without an active `MessageThread` — useful for notifications, background processes, and scheduled flows.

```csharp
using XiansAi.Messaging;

// Send from current workflow
await MessageHub.Agent2User.SendChat(userId, "Your report is ready!");
await MessageHub.Agent2User.SendData(userId, "report-ready", new { reportId = "123" });

// Send as a different workflow type (impersonation for proper thread routing)
await MessageHub.Agent2User.SendChatAs(typeof({FlowClass}), userId, "Your order has shipped!");
await MessageHub.Agent2User.SendDataAs(typeof({FlowClass}), userId, "order-update",
    new { orderId = "456", status = "shipped" });

// With scope for organized conversation history
await MessageHub.Agent2User.SendChatAs(typeof({FlowClass}), userId,
    "Your document is processed", scope: "doc-123");
```

---

## Key Rules

1. **Handoffs**: Always set `_messageThread.SkipResponse = true` BEFORE calling `SendHandoff`
2. **Sync timeouts**: Default is 5 minutes; use `timeoutSeconds` to override
3. **Sync vs async**: Use sync when you need the response immediately; async when fire-and-forget
4. **proactive messages use `Agent2User`** — not `_messageThread.SendChat` (which requires active context)
5. **Scopes**: Use them to organize related messages within a thread (e.g., per document, per project)
