---
agent: agent
description: Scaffold a new XiansAI deterministic Business Process Flow with Temporal activities, retry policies, and proper error handling.
---

# Create a Business Process Flow (Deterministic)

You are helping a developer create a Temporal-backed Business Process Flow in XiansAI. Ask for the following if not provided:

1. **Agent name** (must match an existing AgentTeam already registered, or be new)
2. **Flow name** (e.g. "Order Processing Flow")
3. **Input parameters** (e.g. orderId: string, customerId: string)
4. **Process steps** (describe each step in order — each becomes a Temporal activity)
5. **Expected output** (what the flow should return on success)
6. **Error handling requirements** (which steps are retryable, which are validation-only)

## What to generate

### File: `Flows/{FlowClassName}.cs`

```csharp
using Temporalio.Workflows;
using Temporalio.Common;
using XiansAi.Flow;

[Workflow("{AGENT_NAME}:{FLOW_NAME}")]
public class {FLOW_CLASS_NAME} : FlowBase
{
    private static readonly RetryPolicy DefaultRetryPolicy = new()
    {
        InitialInterval = TimeSpan.FromSeconds(1),
        MaximumInterval = TimeSpan.FromMinutes(2),
        BackoffCoefficient = 2.0,
        MaximumAttempts = 5,
        NonRetryableErrorTypes = new[] { "ValidationException", "AuthenticationException" }
    };

    [WorkflowRun]
    public async Task<string> Run({INPUT_PARAMS})
    {
        // Step 1: Validate input (non-retryable, fail fast)
        await Workflow.ExecuteActivityAsync(
            ({ACTIVITIES_CLASS} a) => a.Validate({VALIDATION_PARAMS}),
            new ActivityOptions
            {
                ScheduleToCloseTimeout = TimeSpan.FromMinutes(1),
                RetryPolicy = new RetryPolicy { MaximumAttempts = 1 }
            });

        // Step 2: Main processing (retryable)
        var result = await Workflow.ExecuteActivityAsync(
            ({ACTIVITIES_CLASS} a) => a.Process({PROCESS_PARAMS}),
            new ActivityOptions
            {
                ScheduleToCloseTimeout = TimeSpan.FromMinutes(10),
                RetryPolicy = DefaultRetryPolicy
            });

        return result;
    }
}
```

### File: `Activities/{ActivitiesClassName}.cs`

```csharp
using Temporalio.Activities;

public class {ACTIVITIES_CLASS_NAME}
{
    [Activity]
    public async Task Validate({PARAMS})
    {
        // Throw ApplicationFailureException with nonRetryable: true for validation errors
        if (string.IsNullOrEmpty({REQUIRED_PARAM}))
            throw new ApplicationFailureException("{PARAM} is required", null, nonRetryable: true);
    }

    [Activity]
    public async Task<{RETURN_TYPE}> Process({PARAMS})
    {
        // TODO: Implement processing logic
        // For transient failures, throw ApplicationFailureException (will be retried)
        // For permanent failures, throw ApplicationFailureException with nonRetryable: true
        throw new NotImplementedException();
    }
}
```

### Update `Program.cs`

```csharp
using XiansAi.Flow;
using DotNetEnv;

Env.Load();

var agent = new AgentTeam("{AGENT_NAME}");

var flow = agent.AddAgent<{FLOW_CLASS_NAME}>();
flow.AddActivities<{ACTIVITIES_CLASS_NAME}>(new {ACTIVITIES_CLASS_NAME}());

await agent.RunAsync();
```

### Update `.csproj` for portal visualization

```xml
<ItemGroup>
  <EmbeddedResource Include="Flows/{FlowClassName}.cs">
    <LogicalName>%(Filename)%(Extension)</LogicalName>
  </EmbeddedResource>
</ItemGroup>
```

## Error Handling Rules

| Error Type | How to Handle |
|---|---|
| Network timeout / transient | `throw new ApplicationFailureException(msg, ex)` → Temporal retries |
| Validation / bad input | `throw new ApplicationFailureException(msg, null, nonRetryable: true)` |
| Auth failures | `throw new ApplicationFailureException(msg, null, nonRetryable: true)` |
| Business rule violations | `throw new ApplicationFailureException(msg, null, nonRetryable: true)` |

## Timeout Guidelines

- Short validation steps: `ScheduleToCloseTimeout = TimeSpan.FromMinutes(1)`
- API calls: `ScheduleToCloseTimeout = TimeSpan.FromMinutes(10)`
- Long processing: `ScheduleToCloseTimeout = TimeSpan.FromHours(2)`
- Per-attempt limit: use `StartToCloseTimeout` alongside `ScheduleToCloseTimeout`

## Triggering the Flow from External Systems

```
POST /api/user/rest/converse?workflow={AgentName}:{FlowName}&type=Data&text={MethodName}&participantId=system
Content-Type: application/json

{
  "{inputField1}": "value1",
  "{inputField2}": "value2"
}
```

## Spawning Sub-Flows

When you need to spawn child workflows from this flow:

```csharp
// Fire-and-forget
await AgentContext.StartWorkflow<ChildWorkflow>(
    uniqueId,
    new object[] { param1, param2 });

// Wait for result
var result = await AgentContext.ExecuteWorkflow<ChildWorkflow, ResultType>(
    uniqueId,
    new object[] { param1, param2 });
```
