import { readFileSync } from "node:fs";

const { files } = JSON.parse(readFileSync("reports/mutation/mutation.json", "utf8"));
const entries = Object.entries(files);
for (const suffix of ["lib/tasks.ts", "lib/suggestions.ts", "lib/date-plan.ts", "lib/reschedule.ts", "app/api/tasks/[[...path]]/route.ts"]) {
  if (!entries.some(([path, file]) => path.endsWith(suffix) &&
      file.mutants.some(m => ["Killed", "Survived", "Timeout"].includes(m.status)))) {
    throw new Error("Missing mutation evidence for " + suffix);
  }
}
for (const [path, file] of entries) {
  for (const mutant of file.mutants) {
    if (["Survived", "Timeout", "NoCoverage"].includes(mutant.status))
      console.log(path, mutant.location.start.line, mutant.mutatorName, mutant.status);
  }
}
