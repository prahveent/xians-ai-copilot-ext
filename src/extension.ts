import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { XiansSdkTreeProvider, FileItem } from './treeProvider';

export function activate(context: vscode.ExtensionContext) {
    const treeProvider = new XiansSdkTreeProvider(context.extensionPath);

    const treeView = vscode.window.createTreeView('xiansSdkFiles', {
        treeDataProvider: treeProvider,
        showCollapseAll: false
    });

    context.subscriptions.push(
        treeView,

        vscode.commands.registerCommand('xiansSdk.previewFile', async (item: FileItem) => {
            const srcPath = path.join(context.extensionPath, 'resources', item.relativePath);
            const uri = vscode.Uri.file(srcPath);
            const ext = path.extname(item.relativePath).toLowerCase();
            if (ext === '.md') {
                await vscode.commands.executeCommand('markdown.showPreview', uri);
            } else {
                const doc = await vscode.workspace.openTextDocument(uri);
                await vscode.window.showTextDocument(doc, { preview: true });
            }
        }),

        vscode.commands.registerCommand('xiansSdk.downloadFile', async (item: FileItem) => {
            await downloadFile(context.extensionPath, item);
        }),

        vscode.commands.registerCommand('xiansSdk.downloadAll', async () => {
            await downloadAll(context.extensionPath, treeProvider);
        }),

        vscode.commands.registerCommand('xiansSdk.refreshView', () => {
            treeProvider.refresh();
        })
    );
}

async function downloadFile(extensionPath: string, item: FileItem): Promise<void> {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
        vscode.window.showErrorMessage(
            'No workspace folder is open. Please open a project folder before downloading.'
        );
        return;
    }

    const srcPath = path.join(extensionPath, 'resources', item.relativePath);
    const destPath = path.join(workspaceFolder.uri.fsPath, item.relativePath);

    // Warn if file already exists
    if (fs.existsSync(destPath)) {
        const choice = await vscode.window.showWarningMessage(
            `${item.relativePath} already exists. Overwrite?`,
            { modal: true },
            'Overwrite',
            'Cancel'
        );
        if (choice !== 'Overwrite') {
            return;
        }
    }

    try {
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.copyFileSync(srcPath, destPath);

        const choice = await vscode.window.showInformationMessage(
            `✓ Downloaded: ${item.relativePath}`,
            'Open File'
        );
        if (choice === 'Open File') {
            const doc = await vscode.workspace.openTextDocument(destPath);
            await vscode.window.showTextDocument(doc);
        }
    } catch (err) {
        vscode.window.showErrorMessage(`Failed to download ${item.label}: ${String(err)}`);
    }
}

async function downloadAll(extensionPath: string, provider: XiansSdkTreeProvider): Promise<void> {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
        vscode.window.showErrorMessage(
            'No workspace folder is open. Please open a project folder before downloading.'
        );
        return;
    }

    const files = provider.getAllFiles();

    // Check for existing files
    const existingFiles = files.filter((f: FileItem) =>
        fs.existsSync(path.join(workspaceFolder.uri.fsPath, f.relativePath))
    );

    if (existingFiles.length > 0) {
        const choice = await vscode.window.showWarningMessage(
            `${existingFiles.length} file(s) already exist in .github. Overwrite all?`,
            { modal: true },
            'Overwrite All',
            'Skip Existing',
            'Cancel'
        );
        if (choice === 'Cancel') {
            return;
        }

        if (choice === 'Skip Existing') {
            const newFiles = files.filter((f: FileItem) =>
                !fs.existsSync(path.join(workspaceFolder.uri.fsPath, f.relativePath))
            );
            await copyFiles(extensionPath, workspaceFolder.uri.fsPath, newFiles);
            return;
        }
    }

    await copyFiles(extensionPath, workspaceFolder.uri.fsPath, files);
}

async function copyFiles(
    extensionPath: string,
    workspacePath: string,
    files: FileItem[]
): Promise<void> {
    let count = 0;
    const errors: string[] = [];

    for (const file of files) {
        const srcPath = path.join(extensionPath, 'resources', file.relativePath);
        const destPath = path.join(workspacePath, file.relativePath);
        try {
            fs.mkdirSync(path.dirname(destPath), { recursive: true });
            fs.copyFileSync(srcPath, destPath);
            count++;
        } catch (err) {
            errors.push(file.relativePath);
        }
    }

    if (errors.length > 0) {
        vscode.window.showWarningMessage(
            `Downloaded ${count} files. Failed: ${errors.join(', ')}`
        );
    } else {
        vscode.window.showInformationMessage(
            `✓ Downloaded ${count} XiansAI SDK files to .github folder.`
        );
    }
}

export function deactivate() {}
