import { listSupplements } from './domain/presets';
import { AnalysisResult, PlannerSchedule } from './domain/types';
import { minutesToClock } from './domain/pk';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] ?? ch));
}

function renderSvg(result: AnalysisResult): string {
  const width = 960;
  const height = 320;
  const left = 54;
  const right = 20;
  const top = 22;
  const bottom = 36;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const ids = Object.keys(result.aucBySupplement);
  const colors = ['#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#f59e0b', '#22c55e', '#fb7185'];
  const maxY = Math.max(0.01, ...result.curve.flatMap((p) => ids.map((id) => p.concentrations[id] ?? 0))) * 1.15;
  const pathFor = (id: string) => result.curve.map((p, index) => {
    const x = left + (p.minute / 1440) * plotW;
    const y = top + plotH - ((p.concentrations[id] ?? 0) / maxY) * plotH;
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const lines = ids.map((id, i) => `<path d="${pathFor(id)}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="3" opacity="0.92"><title>${escapeHtml(id)}</title></path>`).join('\n');
  const ticks = [0, 6, 12, 18, 24].map((h) => {
    const x = left + (h / 24) * plotW;
    return `<line x1="${x}" x2="${x}" y1="${top}" y2="${top + plotH}" stroke="#263244"/><text x="${x}" y="${height - 10}" text-anchor="middle">${h}:00</text>`;
  }).join('\n');
  const legend = ids.map((id, i) => `<span><i style="background:${colors[i % colors.length]}"></i>${escapeHtml(id)}</span>`).join('');
  return `<div class="legend">${legend}</div><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Concentration time curves">
    <rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="#101827"/>
    <line x1="${left}" x2="${left + plotW}" y1="${top + plotH}" y2="${top + plotH}" stroke="#64748b"/>
    <line x1="${left}" x2="${left}" y1="${top}" y2="${top + plotH}" stroke="#64748b"/>
    ${ticks}
    <text x="12" y="28" fill="#cbd5e1">relative concentration</text>
    ${lines}
  </svg>`;
}

export function renderPlannerHtml(schedule: PlannerSchedule, result: AnalysisResult): string {
  const supplements = listSupplements();
  const doseRows = schedule.doses.map((d) => `<tr><td>${escapeHtml(minutesToClock(d.timeMinutes))}</td><td>${escapeHtml(d.supplementId)}</td><td>${d.amount}</td><td>${escapeHtml(d.form ?? '')}</td></tr>`).join('');
  const warningCards = result.warnings.map((w) => `<article class="card ${w.severity}"><strong>${escapeHtml(w.title)}</strong><p>${escapeHtml(w.detail)}</p></article>`).join('') || '<p>No warnings for the current modeled schedule.</p>';
  const recCards = result.recommendations.map((r) => `<article class="card"><strong>${escapeHtml(r.title)}</strong><p>${escapeHtml(r.detail)}</p><small>${escapeHtml(r.rationale)}</small></article>`).join('') || '<p>No timing recommendations generated.</p>';
  const peakRows = Object.entries(result.peakBySupplement).map(([id, p]) => `<tr><td>${escapeHtml(id)}</td><td>${p.value.toFixed(3)}</td><td>${escapeHtml(minutesToClock(p.minute))}</td><td>${(result.aucBySupplement[id] ?? 0).toFixed(3)}</td></tr>`).join('');
  const supplementOptions = supplements.map((s) => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.unit)})</option>`).join('');
  const initialState = JSON.stringify(schedule).replace(/</g, '\\u003c');

  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ADME Planner</title>
  <style>
  body{font-family:var(--vscode-font-family,Inter,system-ui,sans-serif);background:#0b1120;color:#e5e7eb;margin:0;padding:24px;line-height:1.45} h1,h2{margin:.2rem 0 .8rem}.disclaimer{border:1px solid #f59e0b;background:#451a03;color:#ffedd5;padding:14px;border-radius:10px;margin-bottom:18px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}.panel{background:#111827;border:1px solid #253044;border-radius:14px;padding:16px;box-shadow:0 8px 24px #0005}.score{font-size:40px;font-weight:800;color:#67e8f9}.card{background:#0f172a;border:1px solid #334155;border-radius:10px;padding:12px;margin:10px 0}.risk{border-color:#ef4444}.caution{border-color:#f59e0b}.info{border-color:#38bdf8}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #263244;padding:8px;text-align:left}.legend{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0}.legend span{display:inline-flex;align-items:center;gap:6px}.legend i{width:14px;height:14px;border-radius:50%;display:inline-block}button,input,select{border-radius:8px;border:1px solid #334155;background:#0f172a;color:#e5e7eb;padding:8px}button{background:#2563eb;border:0;cursor:pointer}.controls{display:flex;gap:8px;flex-wrap:wrap;align-items:end}.controls label{display:flex;flex-direction:column;font-size:12px;color:#cbd5e1}small{color:#94a3b8}svg text{fill:#94a3b8;font-size:12px}</style></head><body>
  <h1>ADME Supplement Timing Planner</h1>
  <div class="disclaimer"><strong>Educational only — not medical advice.</strong> This extension visualizes simplified pharmacokinetic concepts for common supplements. It does not diagnose, treat, prescribe, or recommend doses. Consult a qualified clinician before changing supplements, caffeine use, sleep aids, or nutrition plans.</div>
  <section class="grid"><div class="panel"><h2>Sleep compatibility</h2><div class="score">${result.sleepCompatibilityScore}/100</div><small>Bedtime ${escapeHtml(minutesToClock(schedule.sleep.bedtimeMinutes))}; lower score means modeled stimulant carryover.</small></div><div class="panel"><h2>Recovery window</h2><div class="score">${result.recoveryScore}/100</div><small>Scores protein/amino, hydration, and evening recovery-support signals around workout windows.</small></div></section>
  <section class="panel"><h2>Concentration-time curves</h2>${renderSvg(result)}</section>
  <section class="grid"><div class="panel"><h2>Modeled schedule</h2><table><thead><tr><th>Time</th><th>Substance</th><th>Amount</th><th>Form</th></tr></thead><tbody>${doseRows}</tbody></table></div><div class="panel"><h2>Add local dose (webview preview)</h2><div class="controls"><label>Substance<select id="substance">${supplementOptions}</select></label><label>Amount<input id="amount" type="number" step="0.1" value="1"></label><label>Time<input id="time" type="time" value="12:00"></label><button id="add">Add in webview</button></div><small>This updates the webview state and posts the draft to the extension for Memento storage; re-run Analyze Schedule for full engine analysis.</small></div></section>
  <section class="grid"><div class="panel"><h2>Warnings</h2>${warningCards}</div><div class="panel"><h2>Recommendations</h2>${recCards}</div></section>
  <section class="panel"><h2>PK summary</h2><table><thead><tr><th>Substance</th><th>Peak relative C</th><th>Peak time</th><th>AUC</th></tr></thead><tbody>${peakRows}</tbody></table></section>
  <script>
  const vscode = acquireVsCodeApi();
  let state = vscode.getState() || ${initialState};
  document.getElementById('add').addEventListener('click', () => {
    const id = 'web-' + Date.now();
    const [h,m] = document.getElementById('time').value.split(':').map(Number);
    const dose = { id, supplementId: document.getElementById('substance').value, amount: Number(document.getElementById('amount').value), timeMinutes: h*60+m, form: 'webview' };
    state = { ...state, doses: [...(state.doses || []), dose] };
    vscode.setState(state);
    vscode.postMessage({ type: 'draftSchedule', schedule: state });
    alert('Dose added to local webview draft. Run ADME: Analyze Schedule to recompute curves.');
  });
  </script></body></html>`;
}
