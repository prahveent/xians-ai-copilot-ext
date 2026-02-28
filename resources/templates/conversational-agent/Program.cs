using XiansAi.Flow;
using DotNetEnv;

Env.Load();

// NOTE: Agent name must be unique per tenant.
// Each tenant can have only one agent with the same name.
var agent = new AgentTeam("My Agent");

// Add the conversational bot flow
var bot = agent.AddAgent<ConversationalBot>();

// Register capabilities (static - no MessageThread needed)
// bot.AddCapabilities(typeof(MyStaticCapabilities));

// Register capabilities (instance - MessageThread injected automatically)
// bot.AddCapabilities<MyInstanceCapabilities>();

// Optionally add an MCP kernel modifier
// bot.AddKernelModifier(new MyMcpModifier());

// Optionally add a chat interceptor
// bot.AddChatInterceptor<MyChatInterceptor>();

await agent.RunAsync();
