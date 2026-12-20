// Disposable installation only. This process has no authorization tickets and
// never invokes model actions. It holds the standard shared-backend lock.
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync,existsSync,lstatSync} from "node:fs";
import {join,resolve} from "node:path";
import {setTimeout as pause} from "node:timers/promises";
import {fileURLToPath} from "node:url";
import {verifyDisposableCiTargets} from "../verify-disposable-targets.mjs";
import {hash,sourceHash,root,stage,restore} from "./compose.mjs";
const where=fileURLToPath(new URL(".",import.meta.url));
const env=process.env;
const roles=["cli"];
const modes=["plain","title","small","large","toolsGenerate","toolsStream","jsonExtract","v1","image"];
const branch="ci/qualification-156-cli-8d25dbd-20261220";
const prefix="ciObservation156:";
const baseDigest="7e8fa73c16d1bac122784731b97fd840ac981cfe4461a70582c1db336147124d";
const cfgFile=join(where,"witness-plan.json");
const plan=JSON.parse(readFileSync(cfgFile,"utf8"));
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
const stable=o=>Array.isArray(o)?o.map(stable):o&&typeof o==="object"?
  Object.fromEntries(Object.keys(o).sort().map(k=>[k,stable(o[k])])):o;
const safeLabel=/^[A-Z_]{3,65}$/;
const ensure=(value,label)=>{if(!value)throw Error(label);};
const report=(role,code)=>console.log("QUALIFICATION_HOST",role,code);
const label=e=>safeLabel.test(e?.message)?e.message:"OPERATION_FAILED";
const batch=env.CORTEX_CI_RUN_ID;
const ticketPath=role=>join(env.RUNNER_TEMP,"temp-156-"+batch+"-"+role+".json");
const cleanGit=()=>ensure(!git("diff","--name-only","HEAD","--"),"TRACKED_SOURCE_CHANGED");
function guard(){
  ensure(env.GITHUB_ACTIONS==="true" && env.GITHUB_EVENT_NAME==="push" && env.GITHUB_RUN_ATTEMPT==="1" &&
    env.GITHUB_REPOSITORY==="SaintNick1214/Project-Cortex" && env.GITHUB_ACTOR==="SaintNick1214" &&
    env.GITHUB_REF==="refs/heads/"+branch && /^\d+-1$/.test(batch) && batch===env.GITHUB_RUN_ID+"-1" &&
    env.GITHUB_SHA===git("rev-parse","HEAD") && git("show","-s","--format=%P","HEAD")===root,"SOURCE_UNVERIFIED");
  const files=[".github/workflows/observe-156.yml",...["compose.mjs","host.mjs","journal-schema.txt","journal.ts.txt","native.ts.txt","witness-plan.json"].map(f=>"scripts/ci/release-observation/"+f)];
  ensure(git("diff","--no-renames","--name-status",root,"HEAD").split("\n").sort().join("\n")===
    files.map(f=>"A\t"+f).sort().join("\n"),"CHANGES_NOT_SCOPED");
  ensure(process.version==="v24.21.0" && JSON.parse(readFileSync("node_modules/convex/package.json")).version==="1.51.2" &&
    JSON.parse(readFileSync("node_modules/@convex-dev/ai-sdk-provider/package.json")).version==="0.2.1","UNSUPPORTED_TOOLCHAIN");
  ensure(plan.source===sourceHash() && plan.root===root && plan.windowEnd-plan.windowStart===1200000 &&
    ["requests","commitments"].every(k=>Object.keys(plan[k]).length===9 && modes.every(m=>/^[a-f0-9]{64}$/.test(plan[k][m])) &&
        new Set(Object.values(plan[k])).size===9),"PLAN_MISMATCH");
  const approved=JSON.parse(env.CORTEX_CI_DISPOSABLE_DEPLOYMENTS);
  const pair=verifyDisposableCiTargets(env);
  ensure(pair.length===2 && approved.length===2 && pair[0].kind==="sdk" && pair[0].deploymentType==="prod" &&
    pair[1].kind==="cli" && pair[1].deploymentType==="dev" && approved[0]==="prod:"+pair[0].deploymentName &&
    approved[1]===pair[1].deploymentName && hash(JSON.stringify(approved))===plan.approvedPair,"APPROVAL_MISMATCH");
  for(const path of [".env",".env.local","convex-dev/.env.local",".env.production"]){
    ensure(!existsSync(path),"UNEXPECTED_LOCAL_CONFIG");
  }
  return pair;
}
function authFile(){
  const path="convex-dev/auth.config.ts";
  ensure(lstatSync(path).isFile() && readFileSync(path,"utf8").startsWith("// Generated only for explicitly disposable CI deployments."),"PUBLIC_AUTH_REQUIRED");
  return hash(readFileSync(path));
}
function command(role,verb){
  const target=guard().find(x=>x.kind===role);
  ensure(target && roles.includes(role),"ROLE_MISMATCH");
  ensure(role==="cli" && target.kind==="cli" && target.deploymentType==="dev","CLI_ONLY");
  const suffix="_CLI";
  const url=env["CONVEX_URL"+suffix];
  const operations={
    inspect:["function-spec"],install:["deploy","--yes","--typecheck","enable","--codegen","disable"],
    initialize:["run",prefix+"initialize",JSON.stringify({batch}),"--url",url],
    status:["run",prefix+"status",JSON.stringify({batch}),"--url",url],
    retire:["run",prefix+"retire",JSON.stringify({batch}),"--url",url],
    retired:["run",prefix+"retired",JSON.stringify({batch}),"--url",url],
  };
  ensure(Object.hasOwn(operations,verb),"OPERATION_NOT_ALLOWED");
  let text;
  try {
    text=execFileSync(process.execPath,[resolve("node_modules/convex/bin/main.js"),...operations[verb]],{
      timeout:verb==="install"?175000:45000,maxBuffer:12*1024*1024,encoding:"utf8",stdio:["ignore","pipe","pipe"],
      env:{PATH:env.PATH,HOME:env.HOME,CI:"true",CONVEX_DISABLE_TELEMETRY:"1",NO_COLOR:"1",CONVEX_URL:url,
        CONVEX_DEPLOY_KEY:env["CONVEX_DEPLOY_KEY"+suffix],
        ...(verb==="install"||verb==="inspect"?{}:{CONVEX_DEPLOYMENT:target.deploymentType+":"+target.deploymentName})}
    });
  }catch(e){
    const detail=String(e.stderr||"")+String(e.stdout||"");
    const tag=["WRONG_HOST","UNEXPECTED_GATEWAY","NO_JOURNAL","ALREADY_INITIALIZED","BAD_PERMITS","LEASE_CLOSED","NOT_READY_TO_RETIRE"].find(k=>detail.includes(k));
    throw Error(tag??(verb==="install"?"DEPLOY_FAILED":verb==="inspect"?"SPEC_FAILED":"LIFECYCLE_FAILED"));
  }
  if(verb==="install")return;
  let data;
  try{data=JSON.parse(text);}catch{throw Error("OUTPUT_INVALID");}
  if(verb==="inspect"){
    ensure(data.url===url && Array.isArray(data.functions),"DEPLOYMENT_URL_MISMATCH");
    const functions=data.functions;
    const original=functions.filter(x=>!x.identifier?.startsWith("ciObservation156"));
    ensure(original.length===782 && hash(JSON.stringify(stable(original)))===baseDigest,"BASELINE_MISMATCH");
    const extra=functions.filter(x=>x.identifier?.startsWith("ciObservation156"));
    ensure(!extra.length || (extra.length===9 && extra.every(x=>x.visibility?.kind==="internal")),"UNEXPECTED_FUNCTIONS");
    return extra.length?"TEMPORARY":"BASELINE";
  }
  ensure(data.role===role,"RETURN_ROLE_MISMATCH");
  return data;
}
const fresh=()=>ensure(Date.now()>=plan.windowStart && Date.now()<plan.windowEnd,"SETUP_WINDOW_CLOSED");
function marker(role){
  const body=JSON.parse(readFileSync(ticketPath(role),"utf8"));
  ensure(body.role===role && body.batch===batch && body.auth===authFile() && body.source===plan.source &&
    Number.isSafeInteger(body.armUntil) && Number.isSafeInteger(body.deadline) && body.deadline>=body.armUntil &&
    body.deadline<=plan.windowEnd+1200000 && body.armUntil<=plan.windowEnd+240000,"MARKER_INVALID");
  return body;
}
function install(){
  guard();cleanGit();fresh();
  for(const role of roles)ensure(!existsSync(ticketPath(role)) && command(role,"inspect")==="BASELINE","NOT_PRISTINE");
  report("cli","MATCHED_EXACT_DISPOSABLE_PAIR");
  const auth=authFile(),deadline=Date.now()+1200000;
  for(const role of roles){
    cleanGit();fresh();
    const pair=guard(),selection=modes;
    const host=pair.find(x=>x.kind===role);
    const select=collection=>Object.fromEntries(selection.map(k=>[k,collection[k]]));
    const armUntil=Date.now()+240000;
    const payload={hostDigest:hash("https://"+host.deploymentName+".convex.cloud"),batch,role,armUntil,deadline,
      permits:select(plan.commitments),requests:select(plan.requests),source:plan.source};
    ensure(command(role,"inspect")==="BASELINE" && authFile()===auth,"BASELINE_CHANGED");
    const record={role,batch,armUntil,deadline,auth,source:plan.source};
    writeFileSync(ticketPath(role),JSON.stringify(record),{mode:0o600,flag:"wx"});
    stage(payload);
    try{command(role,"install");}finally{restore(payload);}
    cleanGit();
    ensure(command(role,"inspect")==="TEMPORARY","INSTALL_NOT_VISIBLE");
    const a=command(role,"initialize");
    ensure(a.status==="ARMED" && a.capacity===selection.length,"INITIALIZATION_FAILED");
    report(role,"INSTALLED_INTERNAL_ONLY");
  }
}
async function hold(){
  guard();cleanGit();
  const records=roles.map(marker);
  ensure(records.length===1 && records[0].role==="cli","DEADLINE_MISMATCH");
  report("cli","OPERATOR_WINDOW_OPEN");
  while(true){
    const info=records.map(r=>{
      const state=command(r.role,"status");
      ensure(state.batch===batch && state.deadline===r.deadline && state.armUntil===r.armUntil &&
        typeof state.closed==="boolean" && Array.isArray(state.entries),"STATE_INVALID");
      return state;
    });
    if(info.every(s=>s.closed)){
      ensure(info.every(s=>s.entries.length===9 && s.entries.every(x=>x.state==="observed")),"INCOMPLETE_OBSERVATIONS");
      report("cli","JOURNALS_COMPLETED");
      return;
    }
    ensure(Date.now()<records[0].deadline,"OPERATOR_WINDOW_EXPIRED");
    await pause(18000);
  }
}
async function cleanup(role){
  if(!existsSync(ticketPath(role)))return;
  const r=marker(role);
  cleanGit();
  if(command(role,"inspect")==="BASELINE"){
    report(role,"ALREADY_AT_BASELINE");
    return;
  }
  let ready=false;
  while(Date.now()<=r.deadline+34000){
    try{
      const state=command(role,"status");
      ensure(state.batch===batch && state.deadline===r.deadline,"WRONG_JOURNAL");
      ready=state.closed===true;
    }catch(e){if(label(e)==="NO_JOURNAL")ready=true;}
    if(ready && Date.now()>=r.armUntil+3000)break;
    await pause(12000);
  }
  if(command(role,"retired").status!=="EMPTY"){
    const receipt=command(role,"retire");
    ensure(receipt.status==="RETIRED" && Number.isSafeInteger(receipt.attempts) && Number.isSafeInteger(receipt.unknown),"RETIREMENT_FAILED");
    report(role,receipt.unknown?"CLOSED_WITH_UNKNOWN_OUTCOMES":"CLOSED_NO_UNKNOWN_OUTCOMES");
  }
  ensure(command(role,"retired").status==="EMPTY","ROWS_REMAIN");
  report(role,"TEMPORARY_ROW_ABSENT");
  cleanGit();
  ensure(!existsSync("convex-dev/ciObservation156.ts") && !existsSync("convex-dev/ciObservationNative.ts") && authFile()===r.auth,"RESTORE_SOURCE_CHANGED");
  command(role,"install");
  ensure(command(role,"inspect")==="BASELINE","BASELINE_NOT_RESTORED");
  report(role,"ORIGINAL_FUNCTIONS_RESTORED");
}
async function main(){
  const action=process.argv[2];
  if(action==="install")return install();
  if(action==="hold")return hold();
  ensure(action==="cleanup","MODE_DENIED");
  guard();
  let ok=true;
  for(const role of roles){
    try{await cleanup(role);}
    catch(e){ok=false;report(role,label(e));}
  }
  ensure(ok,"CLEANUP_INCOMPLETE");
}
main().catch(e=>{report("cli",label(e));process.exitCode=1;});
