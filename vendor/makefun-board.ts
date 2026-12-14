import * as fs from 'fs';
import * as path from 'path';

export interface DossierInput {
  dashboardDir: string;
  screenshotsDir: string;
  boardJsonPath: string;
}

export function buildDossier(input: DossierInput, outputPath: string) {
  const dashboardSources: Record<string, string> = {};
  if (fs.existsSync(input.dashboardDir)) {
    const files = fs.readdirSync(input.dashboardDir).sort();
    for (const file of files) {
      if (file.endsWith('.html') || file.endsWith('.css') || file.endsWith('.js')) {
        dashboardSources[file] = fs.readFileSync(path.join(input.dashboardDir, file), 'utf-8');
      }
    }
  }

  const screenshots: Record<string, string> = {};
  if (fs.existsSync(input.screenshotsDir)) {
    const files = fs.readdirSync(input.screenshotsDir).sort();
    for (const file of files) {
      if (file.endsWith('.png') || file.endsWith('.jpg')) {
        const buf = fs.readFileSync(path.join(input.screenshotsDir, file));
        screenshots[file] = buf.toString('base64');
      }
    }
  }

  const boardSummary = fs.existsSync(input.boardJsonPath) ? JSON.parse(fs.readFileSync(input.boardJsonPath, 'utf-8')) : null;

  const dossier = {
    version: "v1",
    created_at: boardSummary?.updated_at || "2024-11-14T00:00:00.000Z",
    dashboard_files: dashboardSources,
    screenshots: screenshots,
    board_summary: boardSummary
  };

  fs.writeFileSync(outputPath, JSON.stringify(dossier, null, 2));
}
