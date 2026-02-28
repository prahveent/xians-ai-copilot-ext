---
applyTo: "**/*.cs"
---

# XiansAI SDK – C# Coding Instructions

Apply these rules whenever writing or modifying C# code for XiansAI agents.

## Required Attributes

- Every FlowBase class **must** have both `[Workflow("AgentName:FlowName")]` and a `[WorkflowRun]` method
- Workflow attribute name **must** exactly match the `AgentTeam` constructor string: `"<AgentName>:<FlowName>"`
- Every capability method **must** have `[Capability("description")]`; include `[Parameter]` and `[Returns]` for LLM tool calling accuracy

## Capability Class Patterns

**Use a static class** when:
- No conversation interaction needed
- Pure data fetching, computation, or external API calls

```csharp
public static class MyCapabilities
{
    [Capability("Description")]
    [Parameter("param", "Description")]
    [Returns("Description")]
    public static async Task<string> MyMethod(string param) { ... }
}
// Register: bot.AddCapabilities(typeof(MyCapabilities));
```

**Use an instance class** when:
- Need to send messages: `_messageThread.SendChat()`
- Need to perform handoffs: `_messageThread.SendHandoff()`
- Need to forward to other bots: `_messageThread.ForwardMessage()`

```csharp
public class MyCapabilities
{
    private readonly MessageThread _messageThread;
    public MyCapabilities(MessageThread messageThread) { _messageThread = messageThread; }
    // ...
}
// Register: bot.AddCapabilities<MyCapabilities>();
```

## Handoff Rule

Always set `SkipResponse = true` BEFORE calling `SendHandoff`:

```csharp
// CORRECT
_messageThread.SkipResponse = true;
_messageThread.SendHandoff(typeof(TargetBot), userMessage);

// WRONG — omitting SkipResponse causes duplicate responses
_messageThread.SendHandoff(typeof(TargetBot), userMessage);
```

## Retry Policy Rule

Never rely on Temporal's default retry behaviour (infinite retries). Always configure explicit retry policies:

```csharp
var retryPolicy = new RetryPolicy
{
    MaximumAttempts = 5,
    InitialInterval = TimeSpan.FromSeconds(1),
    MaximumInterval = TimeSpan.FromMinutes(2),
    BackoffCoefficient = 2.0,
    NonRetryableErrorTypes = new[] { "ValidationException", "AuthenticationException" }
};
```

Use `nonRetryable: true` for validation/auth errors:

```csharp
// DO: validation failures should not be retried
throw new ApplicationFailureException("OrderId is required", null, nonRetryable: true);

// DO: transient errors should be retried by Temporal
throw new ApplicationFailureException("Service temporarily unavailable", ex);
```

## Activity Registration

Activities must be registered separately from flows:

```csharp
var flow = agent.AddAgent<MyFlow>();
flow.AddActivities<MyActivities>(new MyActivities());
```

## DataProcessor Registration

```csharp
// Activity mode (default) — simple stateless operations
flow.SetDataProcessor<MyDataProcessor>();

// Workflow mode — for complex orchestration or when you need flow state
flow.SetDataProcessor<MyDataProcessor>(processInWorkflow: true);
```

## Naming Conventions

| Item | Format | Example |
|---|---|---|
| `AgentTeam` name | `"Title Case With Spaces"` | `"Parkly Booking Agent"` |
| `[Workflow]` attribute | `"<AgentName>:<FlowName>"` | `"Parkly Booking Agent:Booking Bot"` |
| Flow class name | `PascalCase` + `Flow` or `Bot` | `OrderProcessingFlow`, `SupportBot` |
| Capability class name | `PascalCase` + `Capabilities` | `BookingCapabilities` |
| Capability method name | Action verb + noun | `GetAvailableSlots`, `CancelReservation` |
| Activity class name | `PascalCase` + `Activities` | `OrderActivities` |
| DataProcessor class name | `PascalCase` + `Processor` / `DataProcessor` | `OrderDataProcessor` |

## Secret Management

```csharp
// NEVER hardcode keys
AgentContext.RouterOptions = new RouterOptions
{
    ApiKey = "sk-..." // WRONG
};

// ALWAYS use environment variables
AgentContext.RouterOptions = new RouterOptions
{
    ApiKey = Environment.GetEnvironmentVariable("LLM_API_KEY")
};
```

## Portal Visualization

Add this to `.csproj` for each flow class to enable portal flow visualization:

```xml
<ItemGroup>
  <EmbeddedResource Include="Flows\MyBot.cs">
    <LogicalName>%(Filename)%(Extension)</LogicalName>
  </EmbeddedResource>
</ItemGroup>
```

## Documentation Reference

If you need to look up XiansAI SDK documentation, platform APIs, or any web resource during code generation, use the **`playwright-cli` skill** to browse the docs:

- Full docs: `https://xiansaiplatform.github.io/XiansAi.PublicDocs/`
- Use playwright-cli to fetch specific doc pages when uncertain about an API, parameter, or pattern

## File Organization

```
MyAgent/
├── Program.cs
├── .env                    # gitignored
├── MyAgent.csproj
├── Flows/                  # FlowBase subclasses
├── Capabilities/           # [Capability] classes
├── Activities/             # [Activity] Temporal activities
├── DataProcessors/         # DataProcessor classes for Data-type messages
└── Models/                 # DTOs, request/response types
```
