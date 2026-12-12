import {readFileSync,writeFileSync,existsSync,unlinkSync,lstatSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import assert from "node:assert/strict";
export const root="995bf58d127b15644e30ba4116ef471ab53f4b93";
const here=fileURLToPath(new URL(".",import.meta.url));
const nFile="convex-dev/ciObservationNative.ts", jFile="convex-dev/ciObservation151.ts", schema="convex-dev/schema.ts";
export const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
export const sourceHash=()=>hash(Buffer.concat(["native.ts.txt","journal.ts.txt","journal-schema.txt"].map(f=>readFileSync(join(here,f)))));
const read=name=>readFileSync(join(here,name),"utf8").trimEnd();
const base=()=>execFileSync("git",["show",root+":"+schema],{encoding:"utf8"});
function files(config) {
  const pristine=base(), marker="export default defineSchema({";
  assert.equal(pristine.split(marker).length,2);
  const journal=read("journal.ts.txt");
  assert.equal(journal.split("__OBSERVATION_CONFIG__").length,2);
  return {
    [nFile]:read("native.ts.txt")+"\n",
    [jFile]:journal.replace("__OBSERVATION_CONFIG__",()=>JSON.stringify(config))+"\n",
    [schema]:pristine.replace(marker,marker+"\n"+read("journal-schema.txt")),
  };
}
export function stage(config){
  const observed=files(config);
  assert.equal(readFileSync(schema,"utf8"),base());
  assert.equal(lstatSync(schema).isFile(),true);
  for(const f of [nFile,jFile])assert.equal(existsSync(f),false);
  for(const f of [nFile,jFile])writeFileSync(f,observed[f],{flag:"wx"});
  writeFileSync(schema,observed[schema]);
  return Object.fromEntries(Object.entries(observed).map(([k,v])=>[k,hash(v)]));
}
export function restore(config){
  const observed=files(config);
  for(const [p,v] of Object.entries(observed)){
    assert.equal(lstatSync(p).isFile(),true);
    assert.ok(hash(readFileSync(p))===hash(v),"Temporary source changed");
  }
  writeFileSync(schema,base());
  for(const f of [nFile,jFile])unlinkSync(f);
  assert.equal(hash(readFileSync(schema)),hash(base()));
}
