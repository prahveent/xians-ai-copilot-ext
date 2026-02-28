---
agent: agent
description: Set up and configure LLM providers (OpenAI, Azure OpenAI) and configure RouterOptions for XiansAI agents.
---

# Configure LLM Provider for XiansAI Agent

XiansAI supports OpenAI and Azure OpenAI. Configuration can be set at the **agent-level** (per-agent code) or **server-level** (environment variables for all agents). Agent-level always overrides server-level.

---

## Server-Level Configuration (recommended for production)

Set in `.env` or Docker/platform environment variables:

```env
# Choose provider: openai OR azureopenai
LLM_PROVIDER=azureopenai

# Azure OpenAI
LLM_API_KEY=your-azure-openai-api-key
LLM_ENDPOINT=https://your-resource.openai.azure.com/
LLM_DEPLOYMENT_NAME=gpt-4o
LLM_MODEL_NAME=gpt-4o

# OR for OpenAI:
# LLM_PROVIDER=openai
# LLM_API_KEY=your-openai-api-key
# LLM_MODEL_NAME=gpt-4o
```

---

## Agent-Level Configuration

Set inside the workflow constructor for per-agent control:

### Azure OpenAI

```csharp
using XiansAi.Flow;
using XiansAi.Common;

[Workflow("{AGENT_NAME}:{FLOW_NAME}")]
public class {FlowClassName} : FlowBase
{
    public {FlowClassName}()
    {
        AgentContext.RouterOptions = new RouterOptions
        {
            ProviderName = "azureopenai",
            ApiKey = Environment.GetEnvironmentVariable("AZURE_OPENAI_API_KEY"),
            ModelName = "gpt-4o",
            DeploymentName = Environment.GetEnvironmentVariable("AZURE_DEPLOYMENT_NAME"),
            Endpoint = Environment.GetEnvironmentVariable("AZURE_OPENAI_ENDPOINT"),
            Temperature = 0.3,
            MaxTokens = 4000
        };

        SystemPrompt = "You are a helpful assistant.";
    }

    [WorkflowRun]
    public async Task Run() => await InitConversation();
}
```

### OpenAI

```csharp
AgentContext.RouterOptions = new RouterOptions
{
    ProviderName = "openai",
    ApiKey = Environment.GetEnvironmentVariable("OPENAI_API_KEY"),
    ModelName = "gpt-4o",
    Temperature = 0.3,
    MaxTokens = 4000
};
```

---

## RouterOptions Reference

| Property | Type | Default | Description |
|---|---|---|---|
| `ProviderName` | string | from env | `"openai"` or `"azureopenai"` |
| `ApiKey` | string | from env | LLM provider API key |
| `ModelName` | string | from env | Model name (e.g. `"gpt-4o"`, `"gpt-4"`) |
| `DeploymentName` | string | from env | Azure OpenAI deployment name |
| `Endpoint` | string | from env | Azure OpenAI endpoint URL |
| `Temperature` | double | 0.3 | Response randomness (0.0–1.0) |
| `MaxTokens` | int | 10000 | Max tokens in response |
| `HistorySizeToFetch` | int | 10 | Conversation history messages to include |
| `TokenLimit` | int | 80000 | Trigger token reduction at this count |
| `TargetTokenCount` | int | 50000 | Reduce context to this count when over limit |
| `MaxTokensPerFunctionResult` | int | 10000 | Cap large capability results |
| `WelcomeMessage` | string | null | Auto-sent on empty user message |
| `HTTPTimeoutSeconds` | int | 300 | HTTP timeout for LLM calls |

---

## Direct LLM Chat Completion (without conversation context)

For one-off LLM calls (classification, analysis, extraction):

```csharp
using XiansAi.Inference;

// Simple call
var result = await SemanticRouterHub.ChatCompletionAsync(
    prompt: "Classify this support ticket: " + ticketText);

// With system instruction
var result = await SemanticRouterHub.ChatCompletionAsync(
    prompt: userMessage,
    systemInstruction: "You are a ticket classifier. Return one of: [billing, technical, general]");

// With custom options
var result = await SemanticRouterHub.ChatCompletionAsync(
    prompt: userMessage,
    systemInstruction: systemInstruction,
    routerOptions: new RouterOptions
    {
        Temperature = 0.1,   // low for deterministic classification
        MaxTokens = 50       // short response
    });

Console.WriteLine(result);
```

**Key characteristics of `ChatCompletionAsync`:**
- No conversation history
- No function/tool calling
- Each call is independent
- Best for: classification, extraction, summarization, analysis

---

## .env Template

```env
# Platform
APP_SERVER_URL=https://api.xians.ai
APP_SERVER_API_KEY=your-platform-api-key

# LLM (Azure OpenAI)
AZURE_OPENAI_API_KEY=your-azure-key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_DEPLOYMENT_NAME=gpt-4o
AZURE_MODEL_NAME=gpt-4o

# LLM (OpenAI)
# OPENAI_API_KEY=your-openai-key
```

> **Security**: Never hardcode API keys. Always load from environment variables or `.env` file. Add `.env` to `.gitignore`.
