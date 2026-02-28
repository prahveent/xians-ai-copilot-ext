---
agent: agent
description: Add a capability (LLM-callable tool/function) to an existing XiansAI agent bot flow.
---

# Add a Capability to an XiansAI Agent

Capabilities are LLM-invokable tools. Each public method decorated with `[Capability]` becomes a function the LLM can call automatically when the user's intent matches.

Gather the following before generating:

1. **Capability purpose** (what the function should do)
2. **Parameters** (names, types, descriptions)
3. **Return type and description**
4. **Does it need to send messages or perform handoffs?** (determines whether to use static or instance class)
5. **Should the description be managed via portal Knowledge?** (to avoid code redeployment)

---

## Option A: Static Capability (no message thread needed)

Use when: calling external APIs, fetching data, calculations — no need to interact with the conversation.

```csharp
using XiansAi.Flow.Router.Plugins;

public static class {CapabilityClassName}
{
    [Capability("{CAPABILITY_DESCRIPTION}")]
    [Parameter("{PARAM_1}", "{PARAM_1_DESCRIPTION}")]
    [Parameter("{PARAM_2}", "{PARAM_2_DESCRIPTION}")]
    [Returns("{RETURN_DESCRIPTION}")]
    public static async Task<{RETURN_TYPE}> {MethodName}(
        {PARAM_1_TYPE} {PARAM_1},
        {PARAM_2_TYPE} {PARAM_2} = {DEFAULT_VALUE})
    {
        try
        {
            // TODO: Implement
            throw new NotImplementedException();
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Failed in {MethodName}: {ex.Message}");
            throw;
        }
    }
}
```

Register in `Program.cs`:

```csharp
bot.AddCapabilities(typeof({CapabilityClassName}));
```

---

## Option B: Instance Capability (needs MessageThread)

Use when: sending messages to user, performing handoffs, forwarding to other bots, or accessing conversation history.

```csharp
using XiansAi.Flow.Router.Plugins;
using XiansAi.Messaging;

public class {CapabilityClassName}
{
    private readonly MessageThread _messageThread;

    public {CapabilityClassName}(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    [Capability("{CAPABILITY_DESCRIPTION}")]
    [Parameter("{PARAM}", "{PARAM_DESCRIPTION}")]
    [Returns("{RETURN_DESCRIPTION}")]
    public async Task<{RETURN_TYPE}> {MethodName}({PARAM_TYPE} {PARAM})
    {
        // Access conversation thread
        // await _messageThread.SendChat("Processing your request...");
        // var response = await _messageThread.ForwardMessage(typeof(SpecialistBot), query);
        
        // TODO: Implement
        throw new NotImplementedException();
    }
}
```

Register in `Program.cs`:

```csharp
bot.AddCapabilities<{CapabilityClassName}>();
// Framework auto-injects MessageThread
```

---

## Option C: Knowledge-Managed Description

Use when you want to update the LLM description without code redeployment:

```csharp
using XiansAi.Flow.Router.Plugins;

public class {CapabilityClassName}
{
    private readonly MessageThread _messageThread;

    public {CapabilityClassName}(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    // Description will come from portal knowledge item named "Capability - {KnowledgeItemName}"
    [Knowledge("Capability - {KnowledgeItemName}")]
    public async Task<string> {MethodName}(
        string {PARAM_1},
        string {PARAM_2})
    {
        // TODO: Implement
        throw new NotImplementedException();
    }
}
```

Portal knowledge item JSON (`"Capability - {KnowledgeItemName}"`):

```json
{
  "description": "{CAPABILITY_DESCRIPTION}",
  "returns": "{RETURN_DESCRIPTION}",
  "parameters": {
    "{PARAM_1}": "{PARAM_1_DESCRIPTION}",
    "{PARAM_2}": "{PARAM_2_DESCRIPTION}"
  }
}
```

---

## Handoff Capability Pattern

Use when a capability should transfer the conversation to a different agent:

```csharp
[Capability("Transfer to the {TargetAgent} specialist")]
[Parameter("userMessage", "The user's original message to preserve context")]
[Returns("Name of the agent that took over the conversation")]
public string HandoffTo{TargetAgentClass}(string userMessage)
{
    // CRITICAL: Always set SkipResponse = true before handoff
    // This prevents the current agent from also sending a response
    _messageThread.SkipResponse = true;
    _messageThread.SendHandoff(typeof({TargetAgentClass}), userMessage);
    return typeof({TargetAgentClass}).Name;
}
```

---

## Best Practices

- Keep each capability focused on ONE action
- Use clear, imperative method names: `GetAvailableSlots`, `BookParkingSlot`, `CancelReservation`
- Always include `[Returns]` — the LLM uses this to decide how to present results
- Validate inputs at the start; throw meaningful exceptions
- For handoffs: always `SkipResponse = true` FIRST, then call `SendHandoff`
- Capabilities run as Temporal activities — async I/O is fully supported
