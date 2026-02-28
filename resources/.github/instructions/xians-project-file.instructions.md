---
applyTo: "**/*.csproj"
---

# XiansAI SDK – Project File Instructions

## Required NuGet Packages

Every XiansAI agent project must include:

```xml
<PackageReference Include="XiansAi.Lib" Version="*" />
<PackageReference Include="DotNetEnv" Version="*" />
```

## Target Framework

```xml
<TargetFramework>net9.0</TargetFramework>
```

## Portal Visualization (Important)

Add an `<EmbeddedResource>` entry for **every Flow class** so the Xians Agent Portal can display the source code:

```xml
<ItemGroup>
  <EmbeddedResource Include="Flows\MyBot.cs">
    <LogicalName>%(Filename)%(Extension)</LogicalName>
  </EmbeddedResource>
  <EmbeddedResource Include="Flows\AnotherFlow.cs">
    <LogicalName>%(Filename)%(Extension)</LogicalName>
  </EmbeddedResource>
</ItemGroup>
```
