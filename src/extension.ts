import * as vscode from 'vscode';
import { analyzeSchedule, createSampleSchedule } from './domain/analyzer';
import { PlannerSchedule } from './domain/types';
import { renderPlannerHtml } from './webview';

const STATE_KEY = 'adme.schedule.v1';
const DRAFT_KEY = 'adme.draftSchedule.v1';

async function getSchedule(context: vscode.ExtensionContext): Promise<PlannerSchedule> {
  return context.globalState.get<PlannerSchedule>(STATE_KEY) ?? createSampleSchedule();
}

async function saveSchedule(context: vscode.ExtensionContext, schedule: PlannerSchedule): Promise<void> {
  await context.globalState.update(STATE_KEY, schedule);
}

async function openPlanner(context: vscode.ExtensionContext): Promise<void> {
  const schedule = await getSchedule(context);
  const result = analyzeSchedule(schedule);
  const panel = vscode.window.createWebviewPanel('admePlanner', 'ADME Supplement Timing Planner', vscode.ViewColumn.One, { enableScripts: true, retainContextWhenHidden: true });
  panel.webview.html = renderPlannerHtml(schedule, result);
  panel.webview.onDidReceiveMessage(async (message: { type?: string; schedule?: PlannerSchedule }) => {
    if (message.type === 'draftSchedule' && message.schedule) {
      await context.globalState.update(DRAFT_KEY, message.schedule);
      vscode.window.setStatusBarMessage('ADME draft schedule saved locally in VS Code globalState.', 3500);
    }
  });
}

async function loadSampleStack(context: vscode.ExtensionContext): Promise<void> {
  const sample = createSampleSchedule();
  await saveSchedule(context, sample);
  await context.globalState.update(DRAFT_KEY, undefined);
  vscode.window.showInformationMessage('ADME sample stack loaded: caffeine, creatine, electrolytes, protein, magnesium, melatonin.');
  await openPlanner(context);
}

async function analyzeCurrentSchedule(context: vscode.ExtensionContext): Promise<void> {
  const draft = context.globalState.get<PlannerSchedule>(DRAFT_KEY);
  const schedule = draft ?? await getSchedule(context);
  if (draft) {
    await saveSchedule(context, draft);
    await context.globalState.update(DRAFT_KEY, undefined);
  }
  const result = analyzeSchedule(schedule);
  const topWarning = result.warnings[0]?.title ?? 'No major warnings';
  vscode.window.showInformationMessage(`ADME analysis complete. Sleep ${result.sleepCompatibilityScore}/100, recovery ${result.recoveryScore}/100. ${topWarning}.`);
  await openPlanner(context);
}

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('adme.openPlanner', () => openPlanner(context)),
    vscode.commands.registerCommand('adme.loadSampleStack', () => loadSampleStack(context)),
    vscode.commands.registerCommand('adme.analyzeSchedule', () => analyzeCurrentSchedule(context))
  );
}

export function deactivate(): void {}
