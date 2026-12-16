import fs from 'node:fs';
import path from 'node:path';
const dir=process.argv[2]||'sarif-results';
const reports=fs.readdirSync(dir).filter(x=>x.endsWith('.sarif'));
if(!reports.length)throw Error('Missing CodeQL SARIF report');
let count=0,blocking=0,unclassified=0,runs=0;
for(const name of reports){
  const sarif=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
  if(!Array.isArray(sarif.runs))throw Error('Invalid SARIF');
  for(const run of sarif.runs){
    runs++;
    const rules=new Map((run.tool?.driver?.rules||[]).map(r=>[r.id,r]));
    for(const result of run.results||[]){
      count++;
      const rule=rules.get(result.ruleId)||run.tool?.driver?.rules?.[result.ruleIndex];
      const value=rule?.properties?.['security-severity'];
      const severity=value==null?null:Number(value);
      if(severity===null||!Number.isFinite(severity))unclassified++;
      else if(severity>=7)blocking++;
      const loc=result.locations?.[0]?.physicalLocation;
      console.log(JSON.stringify({rule:result.ruleId,severity,level:result.level,file:loc?.artifactLocation?.uri,line:loc?.region?.startLine}));
    }
  }
}
if(!runs)throw Error('No CodeQL analysis runs');
console.log(JSON.stringify({codeqlResults:count,highOrCritical:blocking,unclassified,runs}));
if(blocking)process.exitCode=1;
