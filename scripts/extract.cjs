const fs = require('node:fs');
const path = require('node:path');

async function openFiles(directory, paths) {
  return new Map(await Promise.all(paths.map(async relative => {
    const location = relative === 'ini/battleclient.ini' ? 'INI/BattleClient.ini' : relative;
    const blob = await fs.openAsBlob(path.join(directory, location));
    return [relative, new File([blob], location)];
  })));
}

async function main() {
  const [installation, englishInstallation] = process.argv.slice(2);
  if (!installation) throw new Error('用法：node scripts/extract.cjs "中文安装目录" ["英文安装目录"]');

  const { importCampaigns, installationPaths, englishPaths } = await import('../src/import-campaigns.js');
  const files = await openFiles(installation, installationPaths);
  const englishFiles = englishInstallation ? await openFiles(englishInstallation, englishPaths) : undefined;
  const { catalog, missions } = await importCampaigns(files, { englishFiles });
  const output = path.resolve(__dirname, '..', 'data');
  fs.mkdirSync(path.join(output, 'missions'), { recursive: true });
  for (const mission of missions.values()) {
    fs.writeFileSync(path.join(output, 'missions', mission.id + '.json'), JSON.stringify(mission, null, 2) + '\n');
  }
  fs.writeFileSync(path.join(output, 'campaigns.json'), JSON.stringify(catalog, null, 2) + '\n');
  console.log('已提取', catalog.length, '关，合计', catalog.reduce((total, mission) => total + mission.count, 0), '条记录。');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
