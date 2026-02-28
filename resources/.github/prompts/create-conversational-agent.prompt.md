---
agent: agent
description: Scaffold a new XiansAI conversational agent project with bot flow, capabilities, and correct configuration.
---

# Create a Conversational XiansAI Agent

You are helping a developer scaffold a new XiansAI conversational agent. Ask for the following if not already provided:

1. **Agent name** (must be unique per tenant, e.g. "Parkly Support Agent")
2. **Bot flow name** (e.g. "Support Bot")
3. **Bot purpose / system prompt** (e.g. "You are a parking support agent that helps users book and manage parking slots.")
4. **Capabilities needed** (describe what actions the bot should perform; each becomes a `[Capability]` method)
5. **LLM provider** (openai or azureopenai)

## What to generate

### File: `Program.cs`

```csharp
using XiansAi.Flow;
using DotNetEnv;

Env.Load();

var agent = new AgentTeam("{AGENT_NAME}");

var bot = agent.AddAgent<{BOT_CLASS_NAME}>();
bot.AddCapabilities(typeof({CAPABILITIES_CLASS_NAME}));

await agent.RunAsync();
```

### File: `Flows/{BotClassName}.cs`

```csharp
using Temporalio.Workflows;
using XiansAi.Flow;

[Workflow("{AGENT_NAME}:{FLOW_NAME}")]
public class {BOT_CLASS_NAME} : FlowBase
{
    public {BOT_CLASS_NAME}()
    {
        SystemPrompt = "{SYSTEM_PROMPT}";
    }

    [WorkflowRun]
    public async Task Run()
    {
        RouterOptions.WelcomeMessage = "Hi! How can I help you today? 😊";
        await InitConversation();
    }
}
```

### File: `Capabilities/{CapabilitiesClassName}.cs`

For each capability the user described, generate a `[Capability]` decorated method with `[Parameter]` and `[Returns]` attributes.

Static version (no conversation context):
```csharp
using XiansAi.Flow.Router.Plugins;

public static class {CAPABILITIES_CLASS_NAME}
{
    [Capability("{CAPABILITY_DESCRIPTION}")]
    [Parameter("{PARAM_NAME}", "{PARAM_DESCRIPTION}")]
    [Returns("{RETURN_DESCRIPTION}")]
    public static async Task<{RETURN_TYPE}> {METHOD_NAME}({PARAM_TYPE} {PARAM_NAME})
    {
        // TODO: Implement
        throw new NotImplementedException();
    }
}
```

Instance version (when handoffs or SendChat/SendData needed):
```csharp
using XiansAi.Flow.Router.Plugins;
using XiansAi.Messaging;

public class {CAPABILITIES_CLASS_NAME}
{
    private readonly MessageThread _messageThread;

    public {CAPABILITIES_CLASS_NAME}(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    [Capability("{CAPABILITY_DESCRIPTION}")]
    [Parameter("{PARAM_NAME}", "{PARAM_DESCRIPTION}")]
    [Returns("{RETURN_DESCRIPTION}")]
    public async Task<{RETURN_TYPE}> {METHOD_NAME}({PARAM_TYPE} {PARAM_NAME})
    {
        // TODO: Implement
        throw new NotImplementedException();
    }
}
```

### File: `.env`

```env
# Platform connection
APP_SERVER_URL=https://api.xians.ai
APP_SERVER_API_KEY=your-api-key-here

# LLM Provider (choose one)
# For OpenAI:
# LLM_PROVIDER=openai
# LLM_API_KEY=your-openai-key
# LLM_MODEL_NAME=gpt-4o

# For Azure OpenAI:
# LLM_PROVIDER=azureopenai
# LLM_API_KEY=your-azure-openai-key
# LLM_ENDPOINT=https://your-resource.openai.azure.com/
# LLM_DEPLOYMENT_NAME=gpt-4o
# LLM_MODEL_NAME=gpt-4o
```

### File: `{ProjectName}.csproj`

Include the EmbeddedResource entries so the portal can visualize the flow:
```xml
<ItemGroup>
  <EmbeddedResource Include="Flows/{BotClassName}.cs">
    <LogicalName>%(Filename)%(Extension)</LogicalName>
  </EmbeddedResource>
</ItemGroup>
```

## Naming Rules

- Workflow attribute must be `"<AgentName>:<FlowName>"` — exact same casing as `AgentTeam` constructor
- One tenant can only have ONE agent with a given name; suggest appending a unique suffix if unsure
- Class names: PascalCase without spaces (e.g. `ParklyBookingBot`)
- Capabilities class: name it `{Purpose}Capabilities.cs` (e.g. `BookingCapabilities.cs`)

## After scaffolding

1. Run `dotnet run` to deploy the agent
2. Log into the Xians Agent Portal
3. Find the agent under **Agent Definitions**
4. Click **Activate** and select **Singleton Flow Run**
5. Test in the **Messaging Playground**
