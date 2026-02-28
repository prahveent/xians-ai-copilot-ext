using XiansAi.Flow.Router.Plugins;
using XiansAi.Messaging;

/// <summary>
/// Instance capabilities — use when you need access to the active conversation thread.
/// The framework automatically injects MessageThread via constructor.
///
/// Use cases:
///   - Forwarding messages to other bots
///   - Sending custom responses back to the user
///   - Performing agent handoffs
///   - Accessing conversation history
///
/// Register in Program.cs: bot.AddCapabilities&lt;InstanceCapabilities&gt;();
/// </summary>
public class InstanceCapabilities
{
    private readonly MessageThread _messageThread;

    public InstanceCapabilities(MessageThread messageThread)
    {
        _messageThread = messageThread;
    }

    [Capability("Forward a question to a specialist bot and return its answer")]
    [Parameter("question", "The question to ask the specialist")]
    [Returns("The specialist bot's response")]
    public async Task<string?> AskSpecialist(string question)
    {
        // Forward to another bot and wait for the response
        var response = await _messageThread.ForwardMessage(typeof(ConversationalBot), question);
        return response.Text;
    }

    [Capability("Hand off the conversation to a specialist agent")]
    [Parameter("userMessage", "The original user message to preserve context")]
    [Returns("Name of the agent that took over")]
    public string HandoffToSpecialist(string userMessage)
    {
        // IMPORTANT: Always set SkipResponse = true BEFORE calling SendHandoff
        // This prevents the current agent from also generating a response after transfer
        _messageThread.SkipResponse = true;
        _messageThread.SendHandoff(typeof(ConversationalBot), userMessage);
        return typeof(ConversationalBot).Name;
    }

    [Capability("Send a formatted status update to the user")]
    [Parameter("message", "The status message to send")]
    [Returns("Message thread ID if successful")]
    public async Task<string?> SendStatusUpdate(string message)
    {
        return await _messageThread.SendChat(message);
    }
}
