using XiansAi.Flow;
using DotNetEnv;

Env.Load();

var agent = new AgentTeam("My Agent");

// Register business process flow with its activities
var flow = agent.AddAgent<OrderProcessingFlow>();
flow.AddActivities<OrderActivities>(new OrderActivities());

// Optionally register a DataProcessor to accept external Data-type messages
// var flow2 = agent.AddAgent<DataProcessorFlow>();
// flow2.SetDataProcessor<OrderDataProcessor>();

// Optionally register a scheduled processor
// var scheduledFlow = agent.AddAgent<ScheduledFlow>();
// scheduledFlow.SetScheduleProcessor<ScheduledProcessor>();

await agent.RunAsync();
