# XiansAI SDK – Copilot Agent Knowledge Base

> **Scope**: This knowledge base covers the XiansAi Agent Development Kit (ADK) — an open-source, LLM-agnostic enterprise framework for building AI agents in .NET 9.
> **Docs**: https://xiansaiplatform.github.io/XiansAi.PublicDocs/
> **NuGet**: `XiansAi.Lib`

---

## Platform Overview

XiansAi is an enterprise-grade Agent Development Kit built on top of **Temporal.io** (workflow engine) and **Microsoft Semantic Kernel**. It supports:

- **Multi-agent systems** with peer-to-peer handoffs and hierarchical teams
- **Two flow types**: Conversational (non-deterministic, LLM-driven) and Business Process (deterministic, Temporal workflows)
- **Multi-channel communication**: WebSocket, REST/SSE, Webhooks
- **Knowledge management**: CAG, RAG, and cache-memory built-in
- **Multi-tenancy** from the ground up — suitable for product/enterprise deployments
- **LLM-agnostic**: Works with OpenAI, Azure OpenAI, and any compatible provider

### Core Components

| Component | Purpose | Repo/Package |
|---|---|---|
| **XiansAi.Lib** | .NET agent SDK | NuGet `XiansAi.Lib` |
| **Xians Server** | Core platform API & orchestration | Docker |
| **Xians Agent Portal** | Management & monitoring UI | Docker |
| **Xians Web SDK** | Frontend TypeScript client | NPM |
| **Temporal** | Workflow engine (included in Docker Compose) | temporal.io |

---

## Quick Start

### Prerequisites
- .NET 9 SDK
- Docker + Docker Compose (8 GB RAM min)
- OpenAI or Azure OpenAI API key

### 1 – Set Up Platform (Docker Compose)

```bash
# Clone the community edition and run
git clone https://github.com/XiansAiPlatform/XiansAi.Community
cd XiansAi.Community
docker compose up
```

### 2 – Create Agent Project

```bash
dotnet new console -n MyAgent
cd MyAgent
dotnet add package XiansAi.Lib
dotnet add package DotNetEnv
```

### 3 – Configure Connection

**.env**

```env
APP_SERVER_URL=https://api.xians.ai
APP_SERVER_API_KEY=your-api-key
```

**Program.cs**

```csharp
using XiansAi.Flow;
using DotNetEnv;

Env.Load();

var agent = new AgentTeam("My Agent");
var bot = agent.AddAgent<MyBot>();
await agent.RunAsync();
```

### 4 – Embed Source for Portal Visualization

Add to `.csproj` for each flow class file:

```xml
<ItemGroup>
  <EmbeddedResource Include="MyBot.cs">
    <LogicalName>%(Filename)%(Extension)</LogicalName>
  </EmbeddedResource>
</ItemGroup>
```

---

## Flow Types

### Conversational Flow (Non-Deterministic)

LLM-driven, adapts dynamically. Use for Q&A, customer support, open-ended tasks.

```csharp
using Temporalio.Workflows;
using XiansAi.Flow;

[Workflow("Agent Name:Flow Name")]   // naming convention: <agent>:<flow>
public class MyBot : FlowBase
{
    public MyBot()
    {
        SystemPrompt = "You are a helpful assistant.";
    }

    [WorkflowRun]
    public async Task Run()
    {
        await InitConversation();
    }
}
```

**Key rules**:
- `[Workflow]` and `[WorkflowRun]` attributes are **required** (Temporal)
- `InitConversation()` accepts a `string` (system prompt) or a `Knowledge` object
- Workflow name format: `"<AgentName>:<FlowName>"` — one tenant = one unique agent name
- Activate as **Singleton Flow Run** from the portal

### Business Process Flow (Deterministic)

Temporal-backed, predictable and auditable. Use for billing, approvals, document processing.

```csharp
using Microsoft.Extensions.Logging;
using Temporalio.Workflows;
using XiansAi.Flow;

[Workflow("My Agent:Order Flow")]
public class OrderFlow : FlowBase
{
    [WorkflowRun]
    public async Task<string> Run(string orderId, string customerId)
    {
        await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.ProcessOrder(orderId),
            new() { ScheduleToCloseTimeout = TimeSpan.FromMinutes(5) });

        return "completed";
    }
}

public class OrderActivities
{
    [Activity]
    public async Task ProcessOrder(string orderId) { /* ... */ }
}
```

Register activities:

```csharp
var flow = agent.AddAgent<OrderFlow>();
flow.AddActivities<OrderActivities>(new OrderActivities());
```

---

## Capabilities (Tools/Functions)

Capabilities are function-call tools that the LLM can invoke. They run as **Temporal activities**.

### Static Capabilities (no conversation context needed)

```csharp
using XiansAi.Flow.Router.Plugins;

public static class SearchCapabilities
{
    [Capability("Search products by keyword")]
    [Parameter("query", "Search keyword")]
    [Parameter("limit", "Max results to return (default: 10)")]
    [Returns("List of matching products")]
    public static async Task<List<Product>> SearchProducts(string query, int limit = 10)
    {
        // call external service
        return await _productService.SearchAsync(query, limit);
    }
}
```

Register:

```csharp
bot.AddCapabilities(typeof(SearchCapabilities));
```

### Instance Capabilities (with MessageThread injection)

```csharp
using XiansAi.Flow.Router.Plugins;
using XiansAi.Messaging;

public class AssistantCapabilities
{
    private readonly MessageThread _messageThread;

    public AssistantCapabilities(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    [Capability("Forward question to the web search bot")]
    [Parameter("query", "The question to search for")]
    [Returns("Answer from the web search bot")]
    public async Task<string?> AskWebBot(string query)
    {
        var response = await _messageThread.ForwardMessage(typeof(WebBot), query);
        return response.Text;
    }
}
```

Register:

```csharp
bot.AddCapabilities<AssistantCapabilities>();
// Framework auto-injects MessageThread
```

### Knowledge-Managed Capability Descriptions

Decouple LLM descriptions from code using the `[Knowledge]` attribute:

```csharp
[Knowledge("Capability - Upload Assessment")]   // matches portal knowledge item name
public async Task<string> UploadAssessment(string patientName, string issue) { /* ... */ }
```

Portal JSON structure:

```json
{
  "description": "Upload a patient pre-assessment",
  "returns": "Confirmation that assessment was uploaded",
  "parameters": {
    "patientName": "Patient's full name",
    "issue": "Primary complaint"
  }
}
```

---

## Agent Communication

### Message Types

| Type | Processing | Use Cases |
|---|---|---|
| **Chat** | Semantic Kernel + LLM | Conversations, Q&A |
| **Data** | DataProcessor RPC | API integrations, structured data |

Chat message API call:

```
POST /api/user/rest/converse?workflow=AgentName:FlowName&type=Chat&participantId=user123&text=Hello
```

Data message API call:

```
POST /api/user/rest/converse?workflow=AgentName:FlowName&type=Data&participantId=system&text=MethodName
Content-Type: application/json

{ "field1": "value1" }
```

### Sending Messages to Users

From within a workflow/capability:

```csharp
// Chat message
await _messageThread.SendChat("Hello, here is your update!");

// Structured data message
await _messageThread.SendData(new { status = "completed", orderId = "123" });

// Chat + data combined
await _messageThread.SendChat("Order complete", new { orderId = "123" });
```

### Proactive Messages (without MessageThread)

```csharp
// Send from current workflow
await MessageHub.Agent2User.SendChat(userId, "Your report is ready!");

// Impersonate another workflow
await MessageHub.Agent2User.SendChatAs(typeof(ReportFlow), userId, "Your report is ready!");
await MessageHub.Agent2User.SendDataAs(typeof(ReportFlow), userId, "status", statusData);
```

### Agent-to-Agent: Handoffs

Transfer conversation to a specialized agent:

```csharp
public class HandoffCapabilities
{
    private readonly MessageThread _messageThread;

    public HandoffCapabilities(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    [Capability("Transfer to the billing specialist")]
    [Parameter("userMessage", "The user's original message")]
    [Returns("Name of the agent that took over")]
    public string TransferToBilling(string userMessage)
    {
        _messageThread.SkipResponse = true;   // prevent duplicate responses
        _messageThread.SendHandoff(typeof(BillingBot), userMessage);
        return typeof(BillingBot).Name;
    }
}
```

Register: `bot.AddCapabilities<HandoffCapabilities>();`

> **Always set `SkipResponse = true` before a handoff** to prevent the current agent responding after transfer.

### Agent-to-Agent: Synchronous Chat

```csharp
// By workflow type (singleton)
var response = await MessageHub.Agent2Agent.SendChat(
    typeof(DataAnalysisBot),
    "Summarize the quarterly report for Q3 2025");

Console.WriteLine(response.Text);

// With timeout
var response = await MessageHub.Agent2Agent.SendChat(
    workflowIdOrType: "CustomerService-123",
    message: "Classify this ticket",
    timeoutSeconds: 60);
```

### Agent-to-Agent: Synchronous Data RPC

```csharp
var response = await MessageHub.Agent2Agent.SendData(
    targetWorkflowType: typeof(DocumentProcessorFlow),
    data: new ProcessDocumentRequest { DocumentId = "doc-456" },
    methodName: "ProcessDocument");

var result = response?.Data;
```

### Asynchronous Events Between Flows

**Send event:**

```csharp
using XiansAi.Messaging;

MessageHub.SendFlowMessage(
    typeof(ReportFlow),
    new ReportRequest { Url = url, RecipientEmail = email });
```

**Receive event:**

```csharp
public class ReportFlow : FlowBase
{
    private readonly Queue<ReportRequest> _requests = new();

    public ReportFlow()
    {
        _messageHub.SubscribeAsyncFlowMessageHandler<ReportRequest>(async args =>
        {
            if (args.Payload != null) _requests.Enqueue(args.Payload);
        });
    }

    [WorkflowRun]
    public async Task Run()
    {
        await Workflow.WaitConditionAsync(() => _requests.Count > 0);
        var request = _requests.Dequeue();
        // process...
    }
}
```

### Data RPC Processor (External Triggers)

Receive structured Data messages from external systems:

```csharp
public class DocumentProcessor
{
    private readonly MessageThread _messageThread;

    public DocumentProcessor(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    // Invoked when external system sends Data message with text="ProcessDocument"
    public async Task<DocumentResult> ProcessDocument(DocumentRequest request)
    {
        return new DocumentResult { Id = request.DocumentId, Status = "processed" };
    }
}
```

Register:

```csharp
var flow = agent.AddAgent<DocumentFlow>();
flow.SetDataProcessor<DocumentProcessor>();                    // Activity mode (default)
flow.SetDataProcessor<DocumentProcessor>(processInWorkflow: true); // Workflow mode (for state)
```

### Skip LLM Response

Use when capabilities handle the response directly:

```csharp
// In a capability method:
_messageThread.SkipResponse = true;
await _messageThread.SendChat("Custom formatted response here");
```

### Welcome Message

```csharp
[WorkflowRun]
public async Task Run()
{
    RouterOptions.WelcomeMessage = "Hi! How can I help you today? 😊";
    await InitConversation();
}
```

### Threads and Scopes

- **Thread** = unique conversation between a user+agent+tenant (grouped by WorkflowId + ParticipantId + TenantId)
- **Scope** = sub-organization within a thread (e.g., per task, per document, per project phase)

```csharp
// Send scoped message
await _messageThread.SendChat("Working on your document...", scope: "doc-123");
```

---

## Agent Automation

### External Triggers

External systems call agents via REST or WebSocket. The agent handles it through a `DataProcessor` (see Data RPC above).

```
POST /api/user/rest/converse?workflow=DocumentAgent:DocumentFlow&type=Data&text=ProcessDocument
```

### Scheduled Flows

Declarative schedule attributes:

```csharp
[Workflow("Billing Agent:Scheduled Processor")]
public class BillingScheduledFlow : FlowBase
{
    [WorkflowRun]
    public async Task Run() => await InitSchedule();
}

public class BillingProcessor
{
    [DailySchedule("09:00")]
    public async Task RunDailyReport() { /* ... */ }

    [MonthlySchedule(1, "09:00")]   // 1st day at 9 AM
    public async Task RunMonthlyBilling() { /* ... */ }
}
```

Register:

```csharp
var flow = agent.AddAgent<BillingScheduledFlow>();
flow.SetScheduleProcessor<BillingProcessor>();
```

### Dynamic Scheduling (SchedulerHub)

```csharp
using XiansAi.Scheduler;
using Temporalio.Client.Schedules;

// Create
var handle = await SchedulerHub.CreateScheduleAsync(
    typeof(ReportFlow),
    new ScheduleSpec { CronExpressions = new List<string> { "0 9 * * 1-5" } },
    scheduleName: "weekday-report");

// Pause / Unpause / Delete
await SchedulerHub.PauseAsync("weekday-report", note: "Maintenance");
await SchedulerHub.UnpauseAsync("weekday-report");
await SchedulerHub.DeleteAsync("weekday-report");

// Trigger immediately
await SchedulerHub.TriggerAsync("weekday-report");

// Update cron
await SchedulerHub.UpdateAsync("weekday-report", input => {
    input.Description.Schedule.Spec.CronExpressions = new List<string> { "0 10 * * *" };
    return new ScheduleUpdate(input.Description.Schedule);
});
```

### Fault Tolerance

XiansAi uses Temporal's built-in retry/recovery. Key rules:

```csharp
// Always configure retry policies (default = infinite retries!)
var retryPolicy = new RetryPolicy
{
    InitialInterval = TimeSpan.FromSeconds(1),
    MaximumInterval = TimeSpan.FromMinutes(2),
    BackoffCoefficient = 2.0,
    MaximumAttempts = 5,
    NonRetryableErrorTypes = new[] { "ValidationException" }
};

await Workflow.ExecuteActivityAsync(
    () => MyActivity.ProcessAsync(data),
    new ActivityOptions
    {
        ScheduleToCloseTimeout = TimeSpan.FromMinutes(10),
        RetryPolicy = retryPolicy
    });
```

For non-retryable failures:

```csharp
throw new ApplicationFailureException("Invalid input", null, nonRetryable: true);
```

Enable fault-tolerant data/schedule processing:

```csharp
flow.SetDataProcessor<MyProcessor>(processInWorkflow: true);
```

### Long-Running Processes

```csharp
// Durable sleep (survives restarts)
await Workflow.DelayAsync(TimeSpan.FromDays(7));

// Wait for external approval
await Workflow.WaitConditionAsync(() => _approved);

// Human-in-the-loop approval via DataProcessor
public class ApprovalProcessor
{
    private readonly ApprovalFlow _flow;
    public ApprovalProcessor(MessageThread mt, ApprovalFlow flow) { _flow = flow; }

    public async Task Approve() { _flow.SetApproved(true); }
}
```

### Sub-Flows (Spawning Child Workflows)

```csharp
// Fire-and-forget
await AgentContext.StartWorkflow<OrderProcessingWorkflow>(
    order.OrderId,
    new object[] { order });

// Wait for result
var result = await AgentContext.ExecuteWorkflow<ValidationWorkflow, ValidationResult>(
    documentId,
    new object[] { documentRequest });
```

---

## Knowledge & Memory

### Types of Memory

| Memory Type | Description |
|---|---|
| System/Policy Prompt | Persistent instructions (role, rules) |
| Conversation History | Message transcript per thread |
| Working Memory | Internal reasoning artifacts |
| Tool Memory | Tool request/response context |
| RAG Knowledge | External indexed documents |
| User Profiles | Preferences, identity, personalization |
| Episodic Summaries | Prior session summaries |
| Organizational Memory | Team/org-level shared facts |
| Cache (CAG) | Prompt/output caches with invalidation |

### KnowledgeHub

```csharp
using XiansAi.Knowledge;

// Fetch (tenant-specific > global)
var knowledge = await KnowledgeHub.Fetch("company-policies");

// Update / create
var success = await KnowledgeHub.Update(
    "company-policies",
    "markdown",
    "# Company Policies\n\n1. ...");

// Use in InitConversation
await InitConversation(new Knowledge { Name = "company-policies" });
```

### Document Store (MemoryHub)

```csharp
using XiansAi.Memory;

// Save a document
await MemoryHub.Documents.SaveAsync(new Document
{
    Type = "Report",
    Key = reportId,
    Content = JsonSerializer.SerializeToElement(reportData),
    Metadata = new Dictionary<string, object> { { "userId", participantId } }
});

// Get by key
var doc = await MemoryHub.Documents.GetAsync("Report", reportId);

// Search by metadata
var docs = await MemoryHub.Documents.SearchAsync(
    type: "Report",
    metadata: new Dictionary<string, object> { { "userId", participantId } });

// Delete
await MemoryHub.Documents.DeleteAsync("Report", reportId);
```

---

## LLM Inference

### RouterOptions Configuration

Set per-agent in the workflow constructor:

```csharp
AgentContext.RouterOptions = new RouterOptions
{
    ProviderName = "azureopenai",           // "openai" or "azureopenai"
    ApiKey = Environment.GetEnvironmentVariable("AZURE_OPENAI_KEY"),
    ModelName = "gpt-4",
    DeploymentName = "gpt-4-deployment",    // Azure only
    Endpoint = "https://your.openai.azure.com/",
    Temperature = 0.3,
    MaxTokens = 4000,
    HistorySizeToFetch = 10,
    TokenLimit = 80000,
    TargetTokenCount = 50000,
    MaxTokensPerFunctionResult = 10000
};
```

Server-level env vars (applies globally):

```env
LLM_PROVIDER=azureopenai
LLM_API_KEY=your-key
LLM_ENDPOINT=https://your-resource.openai.azure.com/
LLM_DEPLOYMENT_NAME=gpt-4-deployment
LLM_MODEL_NAME=gpt-4
```

Agent-level overrides server-level.

### Direct LLM Chat Completion

For simple prompt→response without history or tools:

```csharp
using XiansAi.Inference;

var response = await SemanticRouterHub.ChatCompletionAsync(
    prompt: "Classify this ticket: Payment failed",
    systemInstruction: "You are a ticket classifier. Return a category name only.",
    routerOptions: new RouterOptions { Temperature = 0.1, MaxTokens = 50 });
```

### MCP Integration

Integrate any MCP-compatible server as agent capabilities:

```csharp
using ModelContextProtocol.Client;
using Microsoft.SemanticKernel;

public class PlaywrightMCP : IKernelModifier
{
    private static List<KernelFunction>? _functions;

#pragma warning disable SKEXP0001
    public async Task<Kernel> ModifyKernelAsync(Kernel kernel)
    {
        if (_functions == null)
        {
            var client = await McpClientFactory.CreateAsync(
                new StdioClientTransport(new StdioClientTransportOptions
                {
                    Name = "Playwright",
                    Command = "npx",
                    Arguments = new List<string> { "-y", "@playwright/mcp@latest", "--headless" }
                }));
            _functions = (await client.ListToolsAsync())
                .Select(f => f.AsKernelFunction()).ToList();
        }
        kernel.Plugins.AddFromFunctions("Playwright", _functions);
        return kernel;
    }
#pragma warning restore SKEXP0001
}
```

Register:

```csharp
var bot = agent.AddAgent<WebBot>();
bot.AddKernelModifier(new PlaywrightMCP());
```

### Chat Interceptors

Intercept and modify chat before/after LLM processing:

```csharp
public class ContentFilterInterceptor : IChatInterceptor
{
    public async Task<bool> BeforeAsync(ChatContext context)
    {
        // Return false to block the message
        if (ContainsProfanity(context.UserMessage)) return false;
        return true;
    }

    public async Task AfterAsync(ChatContext context)
    {
        // Modify or log after LLM response
        context.Response = SanitizeResponse(context.Response);
    }
}
```

Register: `bot.AddChatInterceptor<ContentFilterInterceptor>();`

---

## Project Structure Conventions

```
MyAgent/
├── Program.cs                  # Entry point: AgentTeam, AddAgent<>, RunAsync()
├── .env                        # APP_SERVER_URL, APP_SERVER_API_KEY
├── MyAgent.csproj              # EmbeddedResource entries for portal visualization
├── Flows/
│   ├── CustomerSupportBot.cs   # [Workflow] FlowBase : conversational
│   └── OrderProcessingFlow.cs  # [Workflow] FlowBase : business process
├── Capabilities/
│   ├── SearchCapabilities.cs   # static class — no MessageThread needed
│   └── HandoffCapabilities.cs  # instance class — MessageThread injected
├── DataProcessors/
│   └── OrderDataProcessor.cs   # Handles Data-type RPC messages
├── Activities/
│   └── OrderActivities.cs      # Temporal [Activity] methods
└── Models/
    └── OrderRequest.cs         # Request/response DTOs
```

---

## Naming Conventions

| Item | Convention | Example |
|---|---|---|
| AgentTeam name | Unique per tenant, PascalCase with spaces | `"Parkly Booking Agent"` |
| Workflow attribute | `"<AgentName>:<FlowName>"` | `"Parkly Booking Agent:Booking Bot"` |
| Capability methods | PascalCase, action-oriented | `GetAvailableSlots`, `BookAppointment` |
| Knowledge names (CAG) | Readable label | `"company-policies"`, `"product-catalog"` |
| DataProcessor methods | Match the `text` field of inbound Data messages | `ProcessBooking`, `GetStatus` |
| .env vars | UPPER_SNAKE_CASE | `APP_SERVER_URL`, `APP_SERVER_API_KEY` |

---

## Common Patterns

### Pattern: Conversational Bot with Capabilities and Handoff

```csharp
// Program.cs
var agent = new AgentTeam("Support Agent");
var bot = agent.AddAgent<SupportBot>();
bot.AddCapabilities<SupportCapabilities>();
bot.AddCapabilities<HandoffCapabilities>();
await agent.RunAsync();

// SupportBot.cs
[Workflow("Support Agent:Support Bot")]
public class SupportBot : FlowBase
{
    public SupportBot() { SystemPrompt = "You are a support agent."; }
    [WorkflowRun]
    public async Task Run() => await InitConversation();
}
```

### Pattern: Business Process with Error Handling

```csharp
[Workflow("Order Agent:Order Flow")]
public class OrderFlow : FlowBase
{
    [WorkflowRun]
    public async Task<string> Run(OrderRequest order)
    {
        var retryPolicy = new RetryPolicy
        {
            MaximumAttempts = 3,
            InitialInterval = TimeSpan.FromSeconds(2),
            NonRetryableErrorTypes = new[] { "ValidationException" }
        };

        await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.ValidateOrder(order),
            new() { ScheduleToCloseTimeout = TimeSpan.FromMinutes(1),
                    RetryPolicy = new RetryPolicy { MaximumAttempts = 1 } });

        await Workflow.ExecuteActivityAsync(
            (OrderActivities a) => a.ProcessPayment(order),
            new() { ScheduleToCloseTimeout = TimeSpan.FromMinutes(5),
                    RetryPolicy = retryPolicy });

        return "Order completed";
    }
}
```

### Pattern: Long-Running Human Approval

```csharp
[Workflow("Approval Agent:Approval Flow")]
public class ApprovalFlow : FlowBase
{
    private bool _approved;

    [WorkflowRun]
    public async Task Run(string requestId)
    {
        // Notify approver
        await MessageHub.Agent2User.SendChat(approverId, $"Please review request {requestId}");

        // Wait up to 7 days
        var approved = await Workflow.WaitConditionAsync(
            () => _approved,
            TimeSpan.FromDays(7));

        if (!approved)
            await MessageHub.Agent2User.SendChat(requesterId, "Request expired — not approved.");
    }

    public void SetApproved(bool value) => _approved = value;
}
```

### Pattern: Scheduled Report + Sub-Flow

```csharp
public class ReportProcessor
{
    [WeeklySchedule(DayOfWeek.Monday, "08:00")]
    public async Task SendWeeklyReports()
    {
        var users = await GetActiveUsers();
        foreach (var user in users)
        {
            await AgentContext.StartWorkflow<UserReportWorkflow>(
                user.Id,
                new object[] { user.Id, DateTime.UtcNow });
        }
    }
}
```

---

## Security Best Practices

- Store `APP_SERVER_API_KEY` and LLM keys in `.env` files (never hardcode)
- Use `DotNetEnv` to load `.env` at startup; exclude `.env` from source control
- Tag non-retryable validation/auth errors with `nonRetryable: true` to avoid infinite retries
- Use `nonRetryable: true` for `ValidationException` and `AuthenticationException`
- Validate all external inputs in DataProcessor methods before processing
- Apply scopes to isolate tenant message history

---

## Key Dependencies

| Package | Role |
|---|---|
| `XiansAi.Lib` | Core agent framework |
| `Temporalio` | Workflow engine bindings |
| `Microsoft.SemanticKernel` | LLM orchestration |
| `DotNetEnv` | `.env` file loader |
| `ModelContextProtocol` | MCP client for third-party tool servers |

---

## Accessing Documentation

When you need to look up or verify anything from the XiansAI docs, use the **`playwright-cli` skill** to browse the reference URLs listed below. The base URL for all relative paths is `https://xiansaiplatform.github.io/XiansAi.PublicDocs`.

## Reference Docs

| Topic | URL |
|---|---|
| Full documentation | https://xiansaiplatform.github.io/XiansAi.PublicDocs/ |
| Architecture | /0-architecture/1-why-xians-platform/ |
| Quick Start | /1-getting-started/0-platform-setup/ |
| Agent Project Setup | /1-getting-started/1-agent-project-setting-up/ |
| Conversational Flow | /1-getting-started/2-first-agent/ |
| Adding Capabilities | /1-getting-started/3-adding-capabilities/ |
| Business Processes | /1-getting-started/4-new-business-process/ |
| Message Types | /2-agent-communication/13-message-types/ |
| Threads & Scopes | /2-agent-communication/11-thread-and-scope/ |
| Sending Messages | /2-agent-communication/2-messaging/ |
| Handoffs | /2-agent-communication/3-handoffs/ |
| Events | /2-agent-communication/1-events/ |
| Data RPC | /2-agent-communication/10-handling-data-rpc/ |
| Proactive Messages | /2-agent-communication/15-proactive-messages/ |
| Sync Chat A2A | /2-agent-communication/16-synchronous-chat/ |
| Sync Data RPC A2A | /2-agent-communication/16-synchronous-data-rpc/ |
| Automation Intro | /4-automation/0-introduction/ |
| External Triggers | /4-automation/1-external-triggers/ |
| Scheduling SDK | /4-automation/2-scheduling-sdk/ |
| Fault Tolerance | /4-automation/3-fault-tolerance/ |
| Long-Running Processes | /4-automation/4-long-running-processes/ |
| Sub-Flows | /4-automation/5-creating-sub-flows/ |
| Types of Memory | /3-knowledge/6-types-of-memory/ |
| Accessing Knowledge | /3-knowledge/2-accessing-knowledge/ |
| Capabilities as Knowledge | /3-knowledge/3-capabilities/ |
| Document Store | /3-knowledge/5-document-store/ |
| LLM Completion | /5-inference/llm-completion/ |
| Configure LLM Provider | /5-inference/configure-llm-provider/ |
| MCP Integration | /5-inference/mcp-integration/ |
| Chat Interceptors | /5-inference/7-chat-interceptors/ |
