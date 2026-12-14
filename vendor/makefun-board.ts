import * as fs from 'fs';
import * as path from 'path';

export interface DossierInput {
  dashboardDir: string;
  screenshotsDir: string;
  boardJsonPath: string;
}

export function buildDossier(input: DossierInput, outputPath: string) {
  // Recolectar archivos fuente del dashboard (deben ser < 64KB en total)
  const dashboardSources: Record<string, string> = {};
  if (fs.existsSync(input.dashboardDir)) {
    const files = fs.readdirSync(input.dashboardDir);
    for (const file of files) {
      if (file.endsWith('.html') || file.endsWith('.css') || file.endsWith('.js')) {
        dashboardSources[file] = fs.readFileSync(path.join(input.dashboardDir, file), 'utf-8');
      }
    }
  }

  // Recolectar screenshots en base64
  const screenshots: Record<string, string> = {};
  if (fs.existsSync(input.screenshotsDir)) {
    const files = fs.readdirSync(input.screenshotsDir);
    for (const file of files) {
      if (file.endsWith('.png') || file.endsWith('.jpg')) {
        const buf = fs.readFileSync(path.join(input.screenshotsDir, file));
        screenshots[file] = buf.toString('base64');
      }
    }
  }

  const dossier = {
    version: "v1",
    created_at: new Date().toISOString(),
    dashboard_files: dashboardSources,
    screenshots: screenshots,
    board_summary: fs.existsSync(input.boardJsonPath) ? JSON.parse(fs.readFileSync(input.boardJsonPath, 'utf-8')) : null
  };

  fs.writeFileSync(outputPath, JSON.stringify(dossier, null, 2));
  console.log(`[Dossier] dossier.json written successfully to ${outputPath}`);
}
