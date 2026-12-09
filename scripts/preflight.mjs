import { validateConfig } from "@campusos/config";

const report = validateConfig();
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
