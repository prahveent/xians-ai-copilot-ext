using XiansAi.Flow.Router.Plugins;

/// <summary>
/// Static capabilities — use when no conversation interaction is needed.
/// Methods here are pure functions: external API calls, data lookups, calculations.
/// 
/// Register in Program.cs: bot.AddCapabilities(typeof(StaticCapabilities));
/// </summary>
public static class StaticCapabilities
{
    [Capability("Get a greeting message")]
    [Parameter("name", "The name of the person to greet")]
    [Returns("A personalised greeting string")]
    public static string Greet(string name)
    {
        return $"Hello, {name}! How can I assist you today?";
    }

    // Example: async external API call
    // [Capability("Search for items matching a query")]
    // [Parameter("query", "The search term")]
    // [Parameter("limit", "Maximum number of results to return (default: 10)")]
    // [Returns("List of matching items as JSON")]
    // public static async Task<string> SearchItems(string query, int limit = 10)
    // {
    //     // TODO: call external service
    //     throw new NotImplementedException();
    // }
}
