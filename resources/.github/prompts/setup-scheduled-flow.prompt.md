---
agent: agent
description: Implement scheduled flows, dynamic scheduling, and scheduled sub-flows in XiansAI agents using declarative attributes or SchedulerHub.
---

# Set Up Scheduled Flows in XiansAI

XiansAI supports two approaches to scheduling:
1. **Declarative** — attribute-based schedule on processor class methods
2. **Dynamic** — `SchedulerHub` API to create/manage schedules at runtime from capabilities

---

## Approach 1: Declarative Scheduled Flow

For fixed, predictable schedules defined at development time.

### Flow class

```csharp
using Temporalio.Workflows;
using XiansAi.Flow;

[Workflow("{AGENT_NAME}:{FLOW_NAME}")]
public class {ScheduledFlowClass} : FlowBase
{
    [WorkflowRun]
    public async Task Run()
    {
        await InitSchedule();
    }
}
```

### Processor class with schedule attributes

```csharp
public class {ScheduleProcessorClass}
{
    // Run daily at a specific time (UTC)
    [DailySchedule("09:00")]
    public async Task RunDailyJob()
    {
        // TODO: Implement daily task
    }

    // Run on the 1st of each month at 09:00
    [MonthlySchedule(1, "09:00")]
    public async Task RunMonthlyBilling()
    {
        // TODO: Implement monthly task
    }

    // Run every Monday at 08:00
    [WeeklySchedule(DayOfWeek.Monday, "08:00")]
    public async Task RunWeeklyReport()
    {
        // TODO: Implement weekly report
    }
}
```

### Register in `Program.cs`

```csharp
using XiansAi.Flow;
using DotNetEnv;

Env.Load();

var agent = new AgentTeam("{AGENT_NAME}");

var flow = agent.AddAgent<{ScheduledFlowClass}>();
flow.SetScheduleProcessor<{ScheduleProcessorClass}>();

await agent.RunAsync();
```

### Spawn sub-flows from scheduled processor

```csharp
public class {ScheduleProcessorClass}
{
    [DailySchedule("09:00")]
    public async Task ProcessDailyItems()
    {
        var items = await GetPendingItems();

        foreach (var item in items)
        {
            // Fire-and-forget per-item workflow
            await AgentContext.StartWorkflow<{ItemProcessingFlow}>(
                item.Id,
                new object[] { item.Id, DateTime.UtcNow });
        }
    }
}
```

---

## Approach 2: Dynamic Scheduling (SchedulerHub)

For schedules created at runtime based on user input or system events.

### Create a schedule

```csharp
using XiansAi.Scheduler;
using Temporalio.Client.Schedules;

// Create with cron expression
var handle = await SchedulerHub.CreateScheduleAsync(
    typeof({FlowClass}),
    new ScheduleSpec
    {
        CronExpressions = new List<string> { "{CRON_EXPRESSION}" }
        // e.g., "0 9 * * 1-5" = weekdays at 9 AM
        // e.g., "*/15 * * * *" = every 15 minutes
        // e.g., "0 0 1 * *" = 1st of every month at midnight
    },
    scheduleName: "{UNIQUE_SCHEDULE_ID}");

// Create with interval
var handle = await SchedulerHub.CreateScheduleAsync(
    typeof({FlowClass}),
    new ScheduleSpec
    {
        Intervals = new List<ScheduleIntervalSpec>
        {
            new ScheduleIntervalSpec
            {
                Every = TimeSpan.FromHours(2),
                Offset = TimeSpan.FromMinutes(15)
            }
        }
    },
    scheduleName: "{UNIQUE_SCHEDULE_ID}");
```

### Manage schedules

```csharp
// Pause
await SchedulerHub.PauseAsync("{scheduleId}", note: "Maintenance window");

// Unpause
await SchedulerHub.UnpauseAsync("{scheduleId}");

// Trigger immediately (one-off run)
await SchedulerHub.TriggerAsync("{scheduleId}");

// Update cron expression
await SchedulerHub.UpdateAsync("{scheduleId}", input =>
{
    input.Description.Schedule.Spec.CronExpressions =
        new List<string> { "{NEW_CRON}" };
    return new ScheduleUpdate(input.Description.Schedule);
});

// Delete (does not affect already-running workflows)
await SchedulerHub.DeleteAsync("{scheduleId}");
```

### Dynamic scheduling as a Capability

```csharp
using XiansAi.Flow.Router.Plugins;
using XiansAi.Messaging;
using XiansAi.Scheduler;
using XiansAi.Memory;
using Temporalio.Client.Schedules;

public class SchedulingCapabilities
{
    private readonly MessageThread _thread;

    public SchedulingCapabilities(MessageThread thread)
    {
        _thread = thread;
    }

    [Capability("Schedule a recurring task for the user")]
    [Parameter("taskDescription", "Description of what to do each run")]
    [Parameter("cronExpression", "Cron expression for the schedule (e.g. '0 9 * * 1-5')")]
    [Returns("Confirmation with the schedule ID")]
    public async Task<string> ScheduleTask(string taskDescription, string cronExpression)
    {
        var scheduleId = Guid.NewGuid().ToString();

        // Persist task definition
        await MemoryHub.Documents.SaveAsync(new Document
        {
            Type = "ScheduledTask",
            Key = scheduleId,
            Content = System.Text.Json.JsonSerializer.SerializeToElement(
                new { Description = taskDescription, UserId = _thread.ParticipantId }),
            Metadata = new Dictionary<string, object> { { "userId", _thread.ParticipantId } }
        });

        // Create schedule
        await SchedulerHub.CreateScheduleAsync(
            typeof({TargetFlow}),
            new ScheduleSpec { CronExpressions = new List<string> { cronExpression } },
            scheduleName: scheduleId);

        return $"Scheduled task created. ID: {scheduleId}";
    }

    [Capability("Cancel a previously scheduled task")]
    [Parameter("scheduleId", "The schedule ID returned when the task was created")]
    [Returns("Confirmation that the schedule was deleted")]
    public async Task<string> CancelScheduledTask(string scheduleId)
    {
        await SchedulerHub.DeleteAsync(scheduleId);
        return $"Schedule {scheduleId} deleted.";
    }
}
```

---

## Common Cron Expressions

| Expression | Meaning |
|---|---|
| `0 9 * * *` | Daily at 9:00 AM |
| `0 9 * * 1-5` | Weekdays (Mon-Fri) at 9:00 AM |
| `0 0 1 * *` | 1st of every month at midnight |
| `*/15 * * * *` | Every 15 minutes |
| `0 8 * * 1` | Every Monday at 8:00 AM |
| `0 0 * * 0` | Every Sunday at midnight |

---

## Fault-Tolerant Scheduling

For critical scheduled jobs, enable workflow mode:

```csharp
flow.SetScheduleProcessor<{ScheduleProcessorClass}>(processInWorkflow: true);
```

This ensures execution runs inside a Temporal workflow with full retry and state persistence guarantees.
