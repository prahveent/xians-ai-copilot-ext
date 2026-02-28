import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export interface SdkFileEntry {
    label: string;
    relativePath: string;
    description: string;
}

interface SdkCategory {
    label: string;
    icon: string;
    files: SdkFileEntry[];
}

interface TemplateFolder {
    label: string;
    icon: string;
    description: string;
    files: SdkFileEntry[];
}

// ── .github files ─────────────────────────────────────────────────────────────

const SDK_CATEGORIES: SdkCategory[] = [
    {
        label: 'Copilot Instructions',
        icon: 'hubot',
        files: [
            {
                label: 'copilot-instructions.md',
                relativePath: '.github/copilot-instructions.md',
                description: 'XiansAI agent knowledge base & patterns'
            }
        ]
    },
    {
        label: 'Instructions',
        icon: 'book',
        files: [
            {
                label: 'xians-csharp-patterns.instructions.md',
                relativePath: '.github/instructions/xians-csharp-patterns.instructions.md',
                description: 'C# coding patterns for XiansAI agents'
            },
            {
                label: 'xians-project-file.instructions.md',
                relativePath: '.github/instructions/xians-project-file.instructions.md',
                description: 'Project file (.csproj) conventions'
            }
        ]
    },
    {
        label: 'Prompts',
        icon: 'comment-discussion',
        files: [
            {
                label: 'add-capability.prompt.md',
                relativePath: '.github/prompts/add-capability.prompt.md',
                description: 'Add a capability (tool/function) to an agent'
            },
            {
                label: 'agent-communication.prompt.md',
                relativePath: '.github/prompts/agent-communication.prompt.md',
                description: 'Handoffs, sync chat, events, proactive messages'
            },
            {
                label: 'configure-llm-provider.prompt.md',
                relativePath: '.github/prompts/configure-llm-provider.prompt.md',
                description: 'Configure OpenAI or Azure OpenAI provider'
            },
            {
                label: 'create-business-process-flow.prompt.md',
                relativePath: '.github/prompts/create-business-process-flow.prompt.md',
                description: 'Scaffold a deterministic business process flow'
            },
            {
                label: 'create-conversational-agent.prompt.md',
                relativePath: '.github/prompts/create-conversational-agent.prompt.md',
                description: 'Scaffold a conversational agent project'
            },
            {
                label: 'setup-scheduled-flow.prompt.md',
                relativePath: '.github/prompts/setup-scheduled-flow.prompt.md',
                description: 'Set up declarative or dynamic scheduled flows'
            }
        ]
    }
];

// ── Templates ──────────────────────────────────────────────────────────────────

const TEMPLATE_FOLDERS: TemplateFolder[] = [
    {
        label: 'Business Process',
        icon: 'circuit-board',
        description: 'Temporal-backed deterministic workflow template',
        files: [
            {
                label: 'Program.cs',
                relativePath: 'templates/business-process/Program.cs',
                description: 'Entry point — registers the flow and activities'
            },
            {
                label: 'Flows/OrderProcessingFlow.cs',
                relativePath: 'templates/business-process/Flows/OrderProcessingFlow.cs',
                description: 'Deterministic Temporal workflow with retry policies'
            },
            {
                label: 'Activities/OrderActivities.cs',
                relativePath: 'templates/business-process/Activities/OrderActivities.cs',
                description: 'Temporal activity implementations'
            },
            {
                label: 'DataProcessors/OrderDataProcessor.cs',
                relativePath: 'templates/business-process/DataProcessors/OrderDataProcessor.cs',
                description: 'Data RPC handler for external triggers'
            }
        ]
    },
    {
        label: 'Conversational Agent',
        icon: 'comment',
        description: 'LLM-driven conversational agent template',
        files: [
            {
                label: 'Program.cs',
                relativePath: 'templates/conversational-agent/Program.cs',
                description: 'Entry point — registers the bot and capabilities'
            },
            {
                label: 'MyAgent.csproj',
                relativePath: 'templates/conversational-agent/MyAgent.csproj',
                description: 'Project file with XiansAi.Lib and EmbeddedResource entries'
            },
            {
                label: '.env.example',
                relativePath: 'templates/conversational-agent/.env.example',
                description: 'Environment variable template for connection & LLM config'
            },
            {
                label: 'Flows/ConversationalBot.cs',
                relativePath: 'templates/conversational-agent/Flows/ConversationalBot.cs',
                description: 'FlowBase conversational bot class'
            },
            {
                label: 'Capabilities/StaticCapabilities.cs',
                relativePath: 'templates/conversational-agent/Capabilities/StaticCapabilities.cs',
                description: 'Static capability class (no MessageThread needed)'
            },
            {
                label: 'Capabilities/InstanceCapabilities.cs',
                relativePath: 'templates/conversational-agent/Capabilities/InstanceCapabilities.cs',
                description: 'Instance capability class (MessageThread injected)'
            }
        ]
    }
];

// ── Tree item helpers ──────────────────────────────────────────────────────────

function fileIcon(relativePath: string): vscode.ThemeIcon {
    const ext = path.extname(relativePath).toLowerCase();
    switch (ext) {
        case '.cs':    return new vscode.ThemeIcon('symbol-class');
        case '.csproj': return new vscode.ThemeIcon('symbol-namespace');
        case '.md':    return new vscode.ThemeIcon('markdown');
        case '.env':
        case '':       return new vscode.ThemeIcon('symbol-variable'); // .env.example has no ext
        default:       return new vscode.ThemeIcon('file');
    }
}

export class FileItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly relativePath: string,
        description: string
    ) {
        super(label, vscode.TreeItemCollapsibleState.None);
        this.description = description;
        this.contextValue = 'file';
        this.iconPath = fileIcon(relativePath);
        this.tooltip = new vscode.MarkdownString(
            `**${label}**\n\n${description}\n\n\`${relativePath}\``
        );
        this.command = {
            command: 'xiansSdk.previewFile',
            title: 'Preview',
            arguments: [this]
        };
    }
}

class CategoryItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly icon: string,
        public readonly files: SdkFileEntry[]
    ) {
        super(label, vscode.TreeItemCollapsibleState.Expanded);
        this.contextValue = 'category';
        this.iconPath = new vscode.ThemeIcon(icon);
        this.description = `${files.length} file${files.length !== 1 ? 's' : ''}`;
    }
}

class TemplatesRootItem extends vscode.TreeItem {
    constructor() {
        super('Templates', vscode.TreeItemCollapsibleState.Expanded);
        this.contextValue = 'templatesRoot';
        this.iconPath = new vscode.ThemeIcon('folder-library');
        this.description = `${TEMPLATE_FOLDERS.length} templates`;
    }
}

class TemplateFolderItem extends vscode.TreeItem {
    constructor(
        public readonly templateFolder: TemplateFolder
    ) {
        super(templateFolder.label, vscode.TreeItemCollapsibleState.Expanded);
        this.contextValue = 'templateFolder';
        this.iconPath = new vscode.ThemeIcon(templateFolder.icon);
        this.description = templateFolder.description;
        this.tooltip = templateFolder.description;
    }
}

// ── Tree provider ──────────────────────────────────────────────────────────────

export class XiansSdkTreeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<vscode.TreeItem | undefined | null>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    constructor(private readonly extensionPath: string) {}

    refresh(): void {
        this._onDidChangeTreeData.fire(null);
    }

    getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: vscode.TreeItem): vscode.TreeItem[] {
        if (!element) {
            const githubCategories = SDK_CATEGORIES.map(
                c => new CategoryItem(c.label, c.icon, c.files)
            );
            return [...githubCategories, new TemplatesRootItem()];
        }

        if (element instanceof CategoryItem) {
            return element.files.map(f => this._makeFileItem(f));
        }

        if (element instanceof TemplatesRootItem) {
            return TEMPLATE_FOLDERS.map(tf => new TemplateFolderItem(tf));
        }

        if (element instanceof TemplateFolderItem) {
            return element.templateFolder.files.map(f => this._makeFileItem(f));
        }

        return [];
    }

    private _makeFileItem(f: SdkFileEntry): FileItem {
        const item = new FileItem(f.label, f.relativePath, f.description);
        const resourcePath = path.join(this.extensionPath, 'resources', f.relativePath);
        if (!fs.existsSync(resourcePath)) {
            item.iconPath = new vscode.ThemeIcon('warning');
            item.description = 'Resource missing';
        }
        return item;
    }

    getAllFiles(): FileItem[] {
        const githubFiles = SDK_CATEGORIES.flatMap(c =>
            c.files.map(f => new FileItem(f.label, f.relativePath, f.description))
        );
        const templateFiles = TEMPLATE_FOLDERS.flatMap(tf =>
            tf.files.map(f => new FileItem(f.label, f.relativePath, f.description))
        );
        return [...githubFiles, ...templateFiles];
    }
}
