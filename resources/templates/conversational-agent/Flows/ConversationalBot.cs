using Temporalio.Workflows;
using XiansAi.Flow;

/// <summary>
/// A conversational (non-deterministic) bot flow backed by an LLM via Semantic Kernel.
/// 
/// Naming convention: "[AgentTeam name]:[Flow name]" — must match AgentTeam constructor exactly.
/// 
/// Activate as Singleton Flow Run in the Xians Agent Portal after first dotnet run.
/// </summary>
[Workflow("My Agent:Conversational Bot")]
public class ConversationalBot : FlowBase
{
    public ConversationalBot()
    {
        // Define the LLM system prompt (role and behaviour instructions)
        SystemPrompt = "You are a helpful assistant.";
    }

    [WorkflowRun]
    public async Task Run()
    {
        // Optional: set a welcome message sent on empty user trigger
        RouterOptions.WelcomeMessage = "Hi! How can I help you today? 😊";

        // Begins the conversation loop — listens for user messages and routes to LLM + capabilities
        await InitConversation();
    }
}
