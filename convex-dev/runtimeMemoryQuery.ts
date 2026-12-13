import { proveDirectFactLookup, directFactLookupSourceIds, directFactProofCompatible, directFactTraversalComplete, DIRECT_FACT_RECALL_ROUTE } from "../src/domain/memory-direct-recall";
import type { DerivedFact, SourceLineage } from "../src/domain/contracts";
import type { MemoryEffortRequest } from "../src/domain/memory-effort";
import { resolveMemoryEffortPolicy,memoryEffortCandidateLimit } from "../src/domain/memory-effort";
import { traverseConvexMemory,factEvidenceNode,sourceEvidenceNode,createMemoryRetrievalWorkClock,type RecallTraversalProfile } from "./runtimeMemoryTraversal";
import { memoryEffortRequest } from "./runtimeMemorySchema";
import { publicRecallBudgetRequest } from "./runtimeMemoryServices";
/** Original public recall preparation in one fresh native snapshot. */
import {v} from 'convex/values';
import {makeFunctionReference} from 'convex/server';
import type {FunctionReference} from 'convex/server';
import {internalQuery,internalMutation} from './_generated/server';
import type {QueryCtx,MutationCtx,ActionCtx} from './_generated/server';
import type {RuntimeAuthorityReference} from '../src/auth/verified';
import type {MemoryModel,MemoryRepository} from '../src/domain/contracts';
import {runtimeAuthorityReference} from './runtimeAuthSchema';
import {createAuthorityReadScope,createMemorySourceReadScope,withNativeSnapshotReads} from './runtimeAuth';
import {canonicalModelJson} from '../src/domain/model-policy';
import {normalizeSourceText,semanticHash} from '../src/domain/profile';
import {ConvexMemoryRepository,createActionMemoryRepository,memoryError,memoryScope,canonicalMemoryValue,readInBatches,captureRecallVectors,captureRecallFact,vectorScopeKey,vectorOwnerScopeKey} from './runtimeMemoryRepository';
import type {MemoryDeliveryBindings} from './runtimeMemoryRepository';
import {assertMemoryRequestId,completeRecallDelivery,rankPublicRecallItems,vectorRecallItems} from './runtimeMemoryServices';
import {sourceRecallWindows,assembleSourceWindows,readSourcePage} from './runtimeSourceRecall';
import {benchmarkScope} from './runtimeBenchmarkAssertions';
import {packSourceRecall} from '../src/domain/source-first-recall';
import {validateModelEmbeddings} from '../src/domain/sources';
import {LARGE_EMBEDDING_PROFILE} from '../src/domain/profile';
import type {EmbeddingProfile} from '../src/domain/profile';
import type {Id} from './_generated/dataModel';
import {embeddingProfile,memoryDeliveryBindings} from './runtimeMemorySchema';
import {readCurrentEmbeddingProfile,resolveHandler,admitHandler,MODEL_LEDGER_STORAGE_LIMITS} from './runtimeModelPolicy';
import {GatewayDispatchError,assertGatewayReservedRequest} from './runtimeGateway';
import type {GatewayBinding,GatewayResolution,GatewayCheckpoint,GatewayAdmissionCheckpoint} from './runtimeGateway';
import {createGatewayMemoryModel} from './runtimeMemoryGateway';
import {boundedRefusal,throwRefusal} from './runtimeMemoryRefusal';
import type {Refusal} from './runtimeMemoryRefusal';
import {traceRuntimePhase} from './runtimeLatencyTrace';
import {activeToolContext} from './runtimeAgent';
import {mergeContextWitness} from '../src/domain/context-witness';
import type {ContextSourceWitness,ContextSourcePermission} from '../src/domain/context-witness';
import {utf8Bytes} from '../src/domain/transcript';
type Input={text:string;requestId:string;limit:number;memory?:MemoryEffortRequest;sourceFirst?:true};
type Args={reference:RuntimeAuthorityReference;runBudgetId:string;input:Input};
const args={reference:runtimeAuthorityReference,runBudgetId:v.string(),input:v.object({text:v.string(),requestId:v.string(),limit:v.number(),memory:v.optional(memoryEffortRequest),sourceFirst:v.optional(v.literal(true))})};
async function binding(ctx:Pick<QueryCtx,'db'|'runQuery'>,a:Args) {
  assertMemoryRequestId(a.input.requestId);const text=normalizeSourceText(a.input.text);
  if(!Number.isSafeInteger(a.input.limit)||a.input.limit<1||a.input.limit>100)memoryError('INVALID_INPUT','Limit must be between 1 and 100');
  const key=canonicalModelJson(['run',a.reference.tenantId,a.reference.memorySpaceId,a.reference.principalId,'embedding.query',a.input.requestId]);
  if(await semanticHash(key)!==a.runBudgetId)memoryError('POLICY_DENIED','Recall budget binding changed');
  const accounts=await ctx.db.query('runtimeBudgetAccounts').withIndex('by_run',q=>q.eq('runBudgetId',a.runBudgetId)).take(2);
  if(accounts.length!==1||accounts[0].requestCanonical!==canonicalModelJson(publicRecallBudgetRequest(text,a.input.limit,a.input.memory,a.input.sourceFirst)))memoryError('POLICY_DENIED','Recall request binding changed');
  const profile=await readCurrentEmbeddingProfile(ctx,a.reference,'embedding.query',a.runBudgetId);
  return await queryBinding(a,profile);
}
async function queryBinding(a:Args,profile:EmbeddingProfile,parentOperationId?:Id<'runtimeModelOperations'>) {
  const text=normalizeSourceText(a.input.text);
  const operationId=`embedding.query:${JSON.stringify([a.reference.tenantId,a.reference.memorySpaceId,a.reference.principalId,a.input.requestId,profile.profileId])}`;
  const request:Parameters<MemoryModel['embed']>[0]={purpose:'embedding.query',operationId,policyVersion:profile.profileId,attempt:1,profile,texts:[text]};
  const semanticId=await semanticHash(canonicalModelJson([request.purpose,request.operationId,request.policyVersion]));
  const selected:GatewayBinding={reference:a.reference,operationKey:'embedding.query',runBudgetId:a.runBudgetId,semanticId,ordinal:0,
    ...(parentOperationId===undefined?{}:{parentOperationId})};
  return {profile,request,binding:selected};
}
function resolution(value:Awaited<ReturnType<typeof resolveHandler>>):GatewayResolution {
  if(value.storageLimits.embeddingValuesPerCall!==1)throw new GatewayDispatchError('CAPABILITY_UNAVAILABLE');
  return {...value,storageLimits:{...value.storageLimits,embeddingValuesPerCall:1}};
}
export async function preparePublicRecallHandler(ctx:QueryCtx,a:Args) {
  const repository=new ConvexMemoryRepository(ctx,a.reference,'read',undefined,{now:()=>Date.now()},(key,id)=>readCurrentEmbeddingProfile(ctx,a.reference,key,id));
  // Original public readiness control remains first; its failures stay not-dispatched.
  const controlProfile=await readCurrentEmbeddingProfile(ctx,a.reference,'embedding.query',a.runBudgetId);
  await repository.assertProfileReady(controlProfile,a.runBudgetId);
  try {
    await repository.recheckAuthority();await repository.assertReadAuthority();
    await repository.recheckAuthority();const selected=await binding(ctx,a);
    await repository.assertProfileReady(selected.profile,a.runBudgetId);
    await repository.recheckAuthority();
    const initial=resolution(await resolveHandler(ctx,selected.binding)),governed=resolution(await resolveHandler(ctx,selected.binding));
    return {kind:'prepared' as const,...selected,resolutions:[initial,governed] as const};
  }catch(error){return {kind:'refused' as const,refusal:boundedRefusal(error)};}
}
export const prepare=internalQuery({args,handler:(ctx,a)=>preparePublicRecallHandler(createMemorySourceReadScope(ctx),a)});
type AdmitArgs=Args&{bindingCanonical:string;requestCanonical:string;snapshotCanonical:string};
type Admission={result:GatewayAdmissionCheckpoint}|{refusal:Refusal};
const checkpoint=makeFunctionReference('runtimeModelPolicy:checkpointRecall') as unknown as FunctionReference<'mutation','internal',
  {reference:RuntimeAuthorityReference;attemptId:Parameters<typeof assertGatewayReservedRequest>[0]['attemptId'];requestCanonical:string},GatewayCheckpoint>;
export async function admitPublicRecallHandler(ctx:MutationCtx,a:AdmitArgs):Promise<Admission> {
  const selected=await binding(ctx,a);
  return await admitSelectedRecall(ctx,a,selected);
}
async function admitSelectedRecall(ctx:MutationCtx,a:AdmitArgs,selected:Awaited<ReturnType<typeof queryBinding>>):Promise<Admission> {
  if(a.bindingCanonical!==canonicalModelJson(selected.binding))memoryError('POLICY_DENIED','Recall admission binding changed');
  let request:Record<string,unknown>;
  try{request=JSON.parse(a.requestCanonical) as Record<string,unknown>;}catch{return memoryError('INVALID_INPUT','Invalid recall embedding request');}
  if(!request||request.semanticId!==selected.binding.semanticId||canonicalModelJson(request.texts)!==canonicalModelJson(selected.request.texts)
    ||canonicalModelJson(request.profile)!==canonicalModelJson(selected.profile)||canonicalModelJson(request.batch)!==canonicalModelJson({ordinal:0,start:0,end:1}))memoryError('POLICY_DENIED','Recall embedding request changed');
  const admission=await admitHandler(ctx,{...selected.binding,requestCanonical:a.requestCanonical});
  if(admission.status!=='reserved')return {result:{admission}};
  try {
    assertGatewayReservedRequest(admission,a.requestCanonical,a.snapshotCanonical,MODEL_LEDGER_STORAGE_LIMITS.canonicalBytes);
    const permit=await ctx.runMutation(checkpoint,{reference:a.reference,attemptId:admission.attemptId,requestCanonical:admission.requestCanonical});
    return {result:{admission,permit}};
  }catch(error){return {refusal:boundedRefusal(error)};}
}
export const admit=internalMutation({args:{...args,bindingCanonical:v.string(),requestCanonical:v.string(),snapshotCanonical:v.string()},
  handler:(ctx,a)=>admitPublicRecallHandler(createAuthorityReadScope(ctx,{policyMetadata:true}),a)});
export const publicRecallPreparation=makeFunctionReference('runtimeMemoryQuery:prepare') as unknown as FunctionReference<'query','internal',Args,Awaited<ReturnType<typeof preparePublicRecallHandler>>>;
const admitRef=makeFunctionReference('runtimeMemoryQuery:admit') as unknown as FunctionReference<'mutation','internal',AdmitArgs,Admission>;

/** Private approved-tool selectors never substitute for its durable input,
 * parent model, active attempt or approval actor. No public recall budget reuse. */
type ToolRecallArgs=Args&{tool:{runId:string;attemptNumber:number;leaseVersion:number;operationId:string;parentOperationId:Id<'runtimeModelOperations'>}};
const toolArgs={...args,tool:v.object({runId:v.string(),attemptNumber:v.number(),leaseVersion:v.number(),operationId:v.string(),parentOperationId:v.id('runtimeModelOperations')})};
async function currentRecallTool(ctx:QueryCtx,a:ToolRecallArgs) {
  const {parentOperationId,...attempt}=a.tool;
  const {current,op}=await activeToolContext(ctx,{...attempt,reference:a.reference});
  if(current.snapshot.version!==8||op.toolName!=='memory_recall'||a.input.memory!==undefined||a.input.sourceFirst!==undefined||a.input.requestId!==op.operationId
    ||current.run.runBudgetId!==a.runBudgetId||!Number.isSafeInteger(a.input.limit)||a.input.limit<1||a.input.limit>10
    ||canonicalModelJson(JSON.parse(op.requestCanonical))!==canonicalModelJson({text:a.input.text,limit:a.input.limit}))memoryError('POLICY_DENIED','Tool recall binding changed');
  const models=await ctx.db.query('runtimeAgentOperations').withIndex('by_attempt',q=>q.eq('tenantId',current.run.tenantId)
    .eq('memorySpaceId',current.run.memorySpaceId).eq('runId',current.run.runId).eq('attemptNumber',current.run.attemptNumber).eq('kind','model').eq('ordinal',op.ordinal)).take(2);
  const parent=await ctx.db.get('runtimeModelOperations',parentOperationId);
  if(models.length!==1||models[0].state!=='complete'||models[0].nativeModelOperationId!==parentOperationId
    ||!parent||parent.runAccountId!==current.run.runAccountId||parent.operationKey!=='agent.respond'
    ||canonicalModelJson(parent.reference)!==canonicalModelJson(a.reference))memoryError('POLICY_DENIED','Tool recall parent changed');
}
function toolRepository(ctx:QueryCtx,a:ToolRecallArgs) {
  return new ConvexMemoryRepository(ctx,a.reference,'read',undefined,{now:()=>Date.now()},(key,id)=>readCurrentEmbeddingProfile(ctx,a.reference,key,id));
}
export async function prepareToolRecallHandler(nativeCtx:QueryCtx,a:ToolRecallArgs) {
  const ctx=createMemorySourceReadScope(nativeCtx),repository=toolRepository(ctx,a);
  assertMemoryRequestId(a.input.requestId);
  await currentRecallTool(ctx,a);await repository.recheckAuthority();await repository.assertReadAuthority();
  // Original resolveProfile recheck, profile readiness, prepare recheck and two
  // Gateway resolutions still execute; only their Action RPC setup is removed.
  await currentRecallTool(ctx,a);await repository.recheckAuthority();
  const profile=await readCurrentEmbeddingProfile(ctx,a.reference,'embedding.query',a.runBudgetId);
  await repository.assertProfileReady(profile,a.runBudgetId);
  await currentRecallTool(ctx,a);await repository.recheckAuthority();
  const selected=await queryBinding(a,profile,a.tool.parentOperationId);
  const initial=resolution(await resolveHandler(ctx,selected.binding)),governed=resolution(await resolveHandler(ctx,selected.binding));
  return {...selected,resolutions:[initial,governed] as const};
}
export const prepareToolRecall=internalQuery({args:toolArgs,handler:prepareToolRecallHandler});
type ToolAdmitArgs=ToolRecallArgs&Pick<AdmitArgs,'bindingCanonical'|'requestCanonical'|'snapshotCanonical'>;
export const admitToolRecall=internalMutation({args:{...toolArgs,bindingCanonical:v.string(),requestCanonical:v.string(),snapshotCanonical:v.string()},handler:async(nativeCtx,a):Promise<Admission>=>{
  const ctx=createMemorySourceReadScope(nativeCtx);await currentRecallTool(ctx,a);
  const profile=await readCurrentEmbeddingProfile(ctx,a.reference,'embedding.query',a.runBudgetId);
  // The shared parent preserves the original reservation and child checkpoint
  // rollback boundary. A checkpoint refusal never erases admitted liability.
  return await admitSelectedRecall(ctx,a,await queryBinding(a,profile,a.tool.parentOperationId));
}});
type ToolReadArgs=ToolRecallArgs&{profile:EmbeddingProfile};
const toolReadArgs={...toolArgs,profile:embeddingProfile};
export const prepareToolReads=internalQuery({args:toolReadArgs,handler:async(nativeCtx,a)=>{
  const ctx=createMemorySourceReadScope(nativeCtx);await currentRecallTool(ctx,a);
  const repository=toolRepository(ctx,a),authority=await repository.authority(undefined,'read');
  await repository.assertProfileReady(a.profile,a.runBudgetId);return {resourceAccess:authority.resourceAccess};
}});
export async function readToolMatchesHandler(nativeCtx:QueryCtx,a:ToolReadArgs&{hits:{id:Id<'runtimeMemoryVectors'>;score:number}[]}) {
  const ctx=createMemorySourceReadScope(nativeCtx),sourceCtx=withNativeSnapshotReads(nativeCtx,ctx),repository=toolRepository(ctx,a);
  await currentRecallTool(ctx,a);
  const bindings:MemoryDeliveryBindings={sources:[],facts:[],vectors:[]},witnesses=new Map<string,ContextSourceWitness>();
  const remember=async(sourceId:string,expected:{sourceEventId:string;sourceRevision:number;contentHash?:string},permission:ContextSourcePermission)=>{
    const source=await new ConvexMemoryRepository(sourceCtx,a.reference,'read').getSource(sourceId);
    if(!source||source.lineage.sourceEventId!==expected.sourceEventId||source.lineage.sourceRevision!==expected.sourceRevision
      ||expected.contentHash!==undefined&&source.contentHash!==expected.contentHash)memoryError('STALE_CONTEXT','Tool source changed');
    const witness=mergeContextWitness(witnesses.get(sourceId),{sourceId,sourceEventId:source.lineage.sourceEventId,sourceRevision:source.lineage.sourceRevision,contentHash:source.contentHash,permissions:[permission]});
    if(!witness)memoryError('STALE_CONTEXT','Tool source changed');witnesses.set(sourceId,witness);return source;
  };
  // The tool wrapper historically performs vectors and their witnesses before
  // facts. Keep this order and all consumed-row bindings in the native parent.
  const matches=await repository.hydrateVectors(a.hits,a.profile,a.runBudgetId);
  await captureRecallVectors(bindings,matches,a.profile,{runBudgetId:a.runBudgetId});
  for(const match of matches)await remember(match.source.lineage.sourceId,{...match.source.lineage,contentHash:match.source.contentHash},'canViewMemories');
  await currentRecallTool(ctx,a);
  const facts=await repository.listFacts({limit:a.input.limit});
  for(const fact of facts)await captureRecallFact(bindings,fact,await remember(fact.lineage.sourceId,fact.lineage,'canViewFacts'));
  await currentRecallTool(ctx,a);await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  return {vectorItems:vectorRecallItems(matches),facts,bindings,witnesses:[...witnesses.values()]};
}
export const readToolMatches=internalQuery({args:{...toolReadArgs,hits:v.array(v.object({id:v.id('runtimeMemoryVectors'),score:v.number()}))},handler:readToolMatchesHandler});
export const deliverToolRecall=internalMutation({args:{...toolArgs,bindings:memoryDeliveryBindings},handler:async(nativeCtx,a)=>{
  const ctx=createMemorySourceReadScope(nativeCtx);await currentRecallTool(ctx,a);
  return await toolRepository(ctx,a).checkDelivery(a.bindings,nativeCtx);
}});
const toolPrepareRef=makeFunctionReference('runtimeMemoryQuery:prepareToolRecall') as unknown as FunctionReference<'query','internal',ToolRecallArgs,Awaited<ReturnType<typeof prepareToolRecallHandler>>>;
const toolAdmitRef=makeFunctionReference('runtimeMemoryQuery:admitToolRecall') as unknown as FunctionReference<'mutation','internal',ToolAdmitArgs,Admission>;
const toolReadsRef=makeFunctionReference('runtimeMemoryQuery:prepareToolReads') as unknown as FunctionReference<'query','internal',ToolReadArgs,{resourceAccess:string}>;
const toolMatchesRef=makeFunctionReference('runtimeMemoryQuery:readToolMatches') as unknown as FunctionReference<'query','internal',ToolReadArgs&{hits:{id:Id<'runtimeMemoryVectors'>;score:number}[]},Awaited<ReturnType<typeof readToolMatchesHandler>>>;
const toolDeliveryRef=makeFunctionReference('runtimeMemoryQuery:deliverToolRecall') as unknown as FunctionReference<'mutation','internal',ToolRecallArgs&{bindings:MemoryDeliveryBindings},Awaited<ReturnType<ConvexMemoryRepository['checkDelivery']>>>;
export async function recallToolMemory(ctx:ActionCtx,a:ToolRecallArgs,checkCurrent:()=>Promise<void>) {
  await checkCurrent();const proposal=await ctx.runQuery(toolPrepareRef,a);
  const repository=createActionMemoryRepository(ctx,a.reference,'read');
  const model=createGatewayMemoryModel(ctx,repository,{runBudgetId:a.runBudgetId,parentOperationId:a.tool.parentOperationId,queryEmbedding:{
    binding:proposal.binding,requestCanonical:canonicalModelJson(proposal.request),resolutions:proposal.resolutions,
    refresh:async()=>{await checkCurrent();return (await ctx.runQuery(toolPrepareRef,a)).resolutions[1];},
    admitAndCheckpoint:async request=>{await checkCurrent();const admitted=await ctx.runMutation(toolAdmitRef,{...a,requestCanonical:request.requestCanonical,snapshotCanonical:request.snapshotCanonical,bindingCanonical:canonicalModelJson({reference:request.reference,operationKey:request.operationKey,runBudgetId:request.runBudgetId,semanticId:request.semanticId,ordinal:request.ordinal,...(request.parentOperationId?{parentOperationId:request.parentOperationId}:{})})});if('refusal' in admitted)return throwRefusal(admitted.refusal);return admitted.result;},
  }});
  const embedded=await model.embed(proposal.request);validateModelEmbeddings(embedded,proposal.profile,1);
  const readArgs={...a,profile:proposal.profile};await checkCurrent();const plan=await ctx.runQuery(toolReadsRef,readArgs);
  const hits=await ctx.vectorSearch('runtimeMemoryVectors',proposal.profile.indexName===LARGE_EMBEDDING_PROFILE.indexName?'by_large_embedding_v1':'by_default_embedding_v1',{
    vector:[...embedded.vectors[0]!],limit:a.input.limit,filter:q=>plan.resourceAccess==='own'?q.eq('scopeProfileOwnerKey',vectorOwnerScopeKey(a.reference.tenantId,a.reference.memorySpaceId!,proposal.profile.profileId,a.reference.principalId)):q.eq('scopeProfileKey',vectorScopeKey(a.reference.tenantId,a.reference.memorySpaceId!,proposal.profile.profileId)),
  });
  await checkCurrent();const read=await ctx.runQuery(toolMatchesRef,{...readArgs,hits:hits.map(hit=>({id:hit._id,score:hit._score}))});
  const recalled=await completeRecallDelivery({clock:{now:()=>Date.now()},finalDelivery:async()=>{await checkCurrent();return await ctx.runMutation(toolDeliveryRef,{...a,bindings:read.bindings});}},a.input,proposal.profile.profileId,read.vectorItems,read.facts);
  if(utf8Bytes(recalled.context)>8192||read.witnesses.length>32)memoryError('CONTEXT_LIMIT_EXCEEDED','Tool context exceeds bound');
  return {result:{context:recalled.context,profileId:recalled.profileId},witnesses:read.witnesses};
}
/** Public native read parents only. No model proposal grants retrieval authority.
 * Keep ANN outside Convex queries and ranking before the independent final mutation. */
// Private Action epoch, not a client deadline/policy or a delivery authority proof.
type ReadArgs=Args&{profile:EmbeddingProfile;retrievalStartedAt?:number};
function directLimit(input:Input){return input.memory===undefined?input.limit:Math.min(input.limit,memoryEffortCandidateLimit(resolveMemoryEffortPolicy(input.memory)));}
const readArgs={...args,profile:embeddingProfile,retrievalStartedAt:v.optional(v.number())};
function readRepository(ctx:QueryCtx,a:ReadArgs) {
  assertMemoryRequestId(a.input.requestId);
  if(!Number.isSafeInteger(a.input.limit)||a.input.limit<1||a.input.limit>100)memoryError('INVALID_INPUT','Limit must be between 1 and 100');
  return new ConvexMemoryRepository(ctx,a.reference,'read',undefined,{now:()=>Date.now()},
    (key,id)=>readCurrentEmbeddingProfile(ctx,a.reference,key,id));
}
export async function prepareRecallReadsHandler(nativeCtx:QueryCtx,a:ReadArgs) {
  const ctx=createMemorySourceReadScope(nativeCtx),repository=readRepository(ctx,a);
  const authority=await repository.authority(undefined,'read');
  await repository.assertProfileReady(a.profile,a.runBudgetId);
  return {resourceAccess:authority.resourceAccess};
}
export const prepareReads=internalQuery({args:readArgs,handler:prepareRecallReadsHandler});
type RecallHit={id:Id<'runtimeMemoryVectors'>;score:number};
type RecallReadInput=ReadArgs&{hits:RecallHit[]};
type FactRead={facts:DerivedFact[];candidateWorkBound:boolean;bindings:MemoryDeliveryBindings};
type VectorRead={seeds:ReturnType<typeof sourceEvidenceNode>[];bindings:MemoryDeliveryBindings};
const recallHit=v.object({id:v.id('runtimeMemoryVectors'),score:v.number()});
const emptyBindings=():MemoryDeliveryBindings=>({sources:[],facts:[],vectors:[]});

async function hydrateRecallVectors(repository:ConvexMemoryRepository,a:RecallReadInput):Promise<VectorRead> {
  const matches=await repository.hydrateVectors(a.hits,a.profile,a.runBudgetId), bindings=emptyBindings();
  await captureRecallVectors(bindings,matches,a.profile,{runBudgetId:a.runBudgetId});
  return {bindings,seeds:matches.map(match=>({...sourceEvidenceNode(match.source,match.score),item:vectorRecallItems([match])[0]!}))};
}
async function hydrateRecallFacts(nativeCtx:QueryCtx,ctx:QueryCtx,sourceCtx:QueryCtx,a:ReadArgs,directFacts?:Pick<FactRead,'facts'|'candidateWorkBound'>):Promise<FactRead> {
  const repository=readRepository(ctx,a);
  const candidates=directFacts??(a.input.memory===undefined
    ?{facts:await repository.listFacts({limit:a.input.limit}),candidateWorkBound:false}
    :await repository.searchFactCandidates(a.input.text,directLimit(a.input)));
  const bindings=emptyBindings();
  const sourceRepository=new ConvexMemoryRepository(sourceCtx,a.reference,'read');
  for(const fact of candidates.facts)await captureRecallFact(bindings,fact,
    await sourceRepository.getSource(fact.lineage.sourceId,directFacts?'canViewFacts':undefined));
  await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  return {...candidates,bindings};
}
function mergeRecallBindings(branches:MemoryDeliveryBindings[]):MemoryDeliveryBindings {
  const bindings=emptyBindings(), sources=new Set<string>(), facts=new Set<string>();
  for(const branch of branches) {
    for(const value of branch.sources) {
      const key=canonicalModelJson(value);
      if(!sources.has(key)){sources.add(key);bindings.sources.push(value);}
    }
    for(const value of branch.facts) {
      const key=JSON.stringify([value.factId,value.payloadHash]);
      if(!facts.has(key)){facts.add(key);bindings.facts.push(value);}
    }
    bindings.vectors.push(...branch.vectors);
  }
  return bindings;
}
/**
 * Search relevance order and cosine similarity have no common numeric scale.
 * Interleave the two ordered channels, giving distinct source revisions first
 * claim on the slate. Keep duplicate seeds for graph traversal and let the
 * original eligibility checks, literal-proof priority and work limits apply.
 */
export function interleaveSourceSeeds(vectors: VectorRead['seeds'], facts: VectorRead['seeds']) {
  const first: VectorRead['seeds']=[], repeats: VectorRead['seeds']=[];
  const seen=new Set<string>();
  for(let i=0;i<Math.max(vectors.length,facts.length);i++) {
    for(const seed of [vectors[i],facts[i]]) {
      if(!seed||!Number.isFinite(seed.item.score)||seed.item.score<=0)continue;
      const {sourceId,sourceEventId,sourceRevision}=seed.lineage;
      const key=JSON.stringify([sourceId,sourceEventId,sourceRevision]);
      (seen.has(key)?repeats:first).push(seed);
      seen.add(key);
    }
  }
  return [...first,...repeats].map((seed,index)=>({...seed,item:{...seed.item,score:1/(index+1)}}));
}
async function rankRecallMatches(nativeCtx:QueryCtx,ctx:QueryCtx,sourceCtx:QueryCtx,a:ReadArgs,
  seeds:VectorRead['seeds'], factRead:FactRead, bindings:MemoryDeliveryBindings, rawHitCount:number,
  directFacts:boolean, inspectFact:((fact:DerivedFact)=>void)|undefined,workClock:ReturnType<typeof createMemoryRetrievalWorkClock>,
  options?:{retainSeedsOnWork?:true;candidateSlate?:true;profile?:true;deferSourcePages?:true}) {
  await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  const policy=a.input.memory===undefined?undefined:resolveMemoryEffortPolicy(a.input.memory);
  let profile:RecallTraversalProfile|undefined;
  const factSeeds=factRead.facts.map(fact=>factEvidenceNode(fact,directFacts?1:undefined));
  const mix=options?.candidateSlate&&a.input.sourceFirst&&benchmarkScope(a.reference.tenantId,a.reference.memorySpaceId!);
  const ordered=mix?interleaveSourceSeeds(seeds,factSeeds):[...seeds,...factSeeds];
  const effortResult=policy===undefined?undefined:await traverseConvexMemory(sourceCtx,readRepository(ctx,a),
    ordered,
    options?.candidateSlate?{...policy,maxEntries:Math.min(a.input.limit,50)}:policy,
    bindings,undefined,inspectFact,a.input.text,a.retrievalStartedAt,workClock,{
      ...(options?.retainSeedsOnWork?{retainSeedsOnWork:true}:{}),...(options?.profile?{profile:value=>{profile=value;}}:{}),
    });
  if(effortResult)for(const stage of [...(factRead.candidateWorkBound?["direct-fact-candidate-work-bound"]:[]),...(rawHitCount===directLimit(a.input)?["direct-vector-candidate-work-bound"]:[])]){
    if(!effortResult.memoryEffort.unavailableStages.includes(stage))effortResult.memoryEffort.unavailableStages.push(stage);
    if(!effortResult.memoryEffort.stopReasons.includes("work"))effortResult.memoryEffort.stopReasons.push("work");
  }
  if(effortResult&&a.input.text.length>1024){effortResult.memoryEffort.unavailableStages.push("query-search-work-bound");effortResult.memoryEffort.stopReasons.push("work");}
  if(effortResult)effortResult.memoryEffort.retrievalRoute=directFacts?DIRECT_FACT_RECALL_ROUTE:'semantic-v1';
  const vectorItems=seeds.map(seed=>seed.item),facts=factRead.facts;
  const baseRead={vectorItems,facts,bindings,...(effortResult?{effortResult}:{}),...(profile?{profile}:{})};
  if(!a.input.sourceFirst||options?.deferSourcePages)return baseRead;
  const ranked=effortResult?.items??rankPublicRecallItems(vectorItems,facts,{now:()=>Date.now()},a.input.limit);
  const lineages=new Map<string,SourceLineage>(effortResult?.itemLineages??[
    ...seeds.map(seed=>[`memory:${seed.item.id}`,seed.lineage] as const),
    ...facts.map(fact=>[`fact:${fact.factId}`,fact.lineage] as const),
  ]);
  const sourceFirst=await sourceRecallWindows(sourceCtx,readRepository(ctx,a),ranked,lineages,bindings);
  await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  return {...baseRead,sourceFirst};
}
export async function readRecallMatchesHandler(nativeCtx:QueryCtx,a:RecallReadInput,directFacts?:Pick<FactRead,'facts'|'candidateWorkBound'>,
  inspectFact?:(fact:DerivedFact)=>void,workClock=createMemoryRetrievalWorkClock()) {
  const ctx=createMemorySourceReadScope(nativeCtx), sourceCtx=withNativeSnapshotReads(nativeCtx,ctx);
  // Preserve the original vector-first error order and validate both branches in this snapshot.
  const [vectors,facts]=await Promise.allSettled([
    Promise.resolve().then(()=>hydrateRecallVectors(readRepository(ctx,a),a)),
    Promise.resolve().then(()=>hydrateRecallFacts(nativeCtx,ctx,sourceCtx,a,directFacts)),
  ]);
  if(vectors.status==='rejected')throw vectors.reason;
  if(facts.status==='rejected')throw facts.reason;
  const bindings=mergeRecallBindings([vectors.value.bindings,facts.value.bindings]);
  return await rankRecallMatches(nativeCtx,ctx,sourceCtx,a,vectors.value.seeds,facts.value,bindings,a.hits.length,!!directFacts,inspectFact,workClock);
}
export const readMatches=internalQuery({args:{...readArgs,hits:v.array(recallHit)},handler:readRecallMatchesHandler});
export const RECALL_HYDRATION_PAGE_SIZE=8;
export async function readRecallVectorPageHandler(nativeCtx:QueryCtx,a:RecallReadInput):Promise<VectorRead> {
  if(a.hits.length>RECALL_HYDRATION_PAGE_SIZE)memoryError('INVALID_INPUT','Recall vector page exceeds bounded work');
  return await hydrateRecallVectors(readRepository(createMemorySourceReadScope(nativeCtx),a),a);
}
export const readVectorPage=internalQuery({args:{...readArgs,hits:v.array(recallHit)},handler:readRecallVectorPageHandler});
type FactPlan=Awaited<ReturnType<ConvexMemoryRepository['searchFactPins']>>;
type FactPageInput=ReadArgs & {pins:FactPlan['pins']};
export async function readRecallFactPhaseHandler(nativeCtx:QueryCtx,a:ReadArgs):Promise<FactPlan|FactRead> {
  const ctx=createMemorySourceReadScope(nativeCtx);
  if(a.input.memory===undefined)return await hydrateRecallFacts(nativeCtx,ctx,withNativeSnapshotReads(nativeCtx,ctx),a);
  const plan=await readRepository(ctx,a).searchFactPins(a.input.text,directLimit(a.input));
  await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  return plan;
}
export const readFactPhase=internalQuery({args:readArgs,handler:readRecallFactPhaseHandler});

// The relevance search supplies order only. Each page reloads the exact rows,
// checks scope, visibility and lineage, and carries fresh bindings into ranking.
export async function readRecallFactPageHandler(nativeCtx:QueryCtx,a:FactPageInput) {
  if(!a.input.memory||!a.pins.length||a.pins.length>RECALL_HYDRATION_PAGE_SIZE
    ||new Set(a.pins.map(pin=>pin.id)).size!==a.pins.length)
    memoryError('INVALID_INPUT','Invalid recall fact page');
  const ctx=createMemorySourceReadScope(nativeCtx),repository=readRepository(ctx,a);
  const authority=await repository.authority(undefined,'read');
  const sources=new ConvexMemoryRepository(withNativeSnapshotReads(nativeCtx,ctx),a.reference,'read');
  const checked=await readInBatches(a.pins,async pin=>{
    const row=await ctx.db.get('facts',pin.id);
    if(!row||row.tenantId!==repository.scope.tenantId||row.memorySpaceId!==repository.scope.memorySpaceId
      ||await semanticHash(canonicalMemoryValue(row))!==pin.payloadHash)
      memoryError('STALE_SOURCE','Recall fact changed between search and hydration');
    const fact=await repository.currentFact(row,authority);
    if(!fact)return null;
    const bindings=emptyBindings();
    await captureRecallFact(bindings,fact,await sources.getSource(fact.lineage.sourceId,'canViewFacts'));
    return {fact,bindings};
  });
  await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  const visible=checked.filter(row=>row!==null);
  return {facts:visible.map(row=>row.fact),bindings:mergeRecallBindings(visible.map(row=>row.bindings))};
}
export const readFactPage=internalQuery({
  args:{...readArgs,pins:v.array(v.object({id:v.id('facts'),payloadHash:v.string()}))},handler:readRecallFactPageHandler,
});
type RecallRankInput=ReadArgs&{vectors:VectorRead;facts:FactRead;rawHitCount:number;deferSourcePages?:true;benchProfile?:"baseline"|"reserve"|"slate"};
function isWindowsRehearsalRecall(a:ReadArgs):boolean {
  const match=/^windows-lme-([a-f0-9]{22})$/.exec(a.reference.tenantId);
  return !!match&&a.reference.memorySpaceId===`memory-${match[1]}`&&a.input.requestId===`recall-${match[1]}`
    &&a.input.limit===100&&a.input.memory?.effort==="normal"&&a.input.memory.maxEntries===100;
}
export async function rankRecallPhaseHandler(nativeCtx:QueryCtx,a:RecallRankInput) {
  if(!Number.isSafeInteger(a.rawHitCount)||a.rawHitCount<0||a.rawHitCount>directLimit(a.input)
    ||a.vectors.seeds.length>a.rawHitCount||a.facts.facts.length>a.input.limit)
    memoryError('INVALID_INPUT','Recall ranking inputs exceed the selected candidate limits');
  const workClock=createMemoryRetrievalWorkClock(),ctx=createMemorySourceReadScope(nativeCtx);
  const bindings=mergeRecallBindings([a.vectors.bindings,a.facts.bindings]);
  const rehearsal=isWindowsRehearsalRecall(a);
  if(a.benchProfile&&!rehearsal)memoryError('FORBIDDEN','Recall profiling requires the rehearsal scope');
  const candidateSlate=rehearsal&&(a.benchProfile?a.benchProfile==='slate':process.env.CORTEX_REHEARSAL_RECALL_SLATE==='1');
  const retainSeedsOnWork=a.benchProfile?a.benchProfile!=='baseline':candidateSlate||process.env.CORTEX_RECALL_RESERVE_SEEDS==='1';
  return await rankRecallMatches(nativeCtx,ctx,withNativeSnapshotReads(nativeCtx,ctx),a,a.vectors.seeds,a.facts,bindings,a.rawHitCount,false,undefined,workClock,{
    ...(a.deferSourcePages?{deferSourcePages:true}:{}),...(retainSeedsOnWork?{retainSeedsOnWork:true}:{}),...(candidateSlate?{candidateSlate:true}:{}),...(a.benchProfile?{profile:true}:{}),
  });
}
export const rankReadPhases=internalQuery({
  args:{...readArgs,rawHitCount:v.number(),deferSourcePages:v.optional(v.literal(true)),
    benchProfile:v.optional(v.union(v.literal("baseline"),v.literal("reserve"),v.literal("slate"))),
    vectors:v.object({seeds:v.array(v.any()),bindings:memoryDeliveryBindings}),
    facts:v.object({facts:v.array(v.any()),candidateWorkBound:v.boolean(),bindings:memoryDeliveryBindings})},
  handler:rankRecallPhaseHandler,
});
/** Independent final mutation follows Action ranking; every source is read again. */
export async function finalRecallDeliveryHandler(nativeCtx:QueryCtx|MutationCtx,a:{reference:RuntimeAuthorityReference;bindings:MemoryDeliveryBindings}) {
  const ctx=createMemorySourceReadScope(nativeCtx);
  return await new ConvexMemoryRepository(ctx,a.reference,'read',undefined,{now:()=>Date.now()},
    (key,id)=>readCurrentEmbeddingProfile(ctx,a.reference,key,id)).checkDelivery(a.bindings,nativeCtx);
}
export const finalRecallDelivery=internalMutation({args:{reference:runtimeAuthorityReference,bindings:memoryDeliveryBindings},handler:finalRecallDeliveryHandler});
const finalRecallDeliveryRef=makeFunctionReference('runtimeMemoryQuery:finalRecallDelivery') as unknown as FunctionReference<'mutation','internal',Parameters<typeof finalRecallDeliveryHandler>[1],Awaited<ReturnType<typeof finalRecallDeliveryHandler>>>;
const prepareReadsRef=makeFunctionReference('runtimeMemoryQuery:prepareReads') as unknown as FunctionReference<'query','internal',ReadArgs,Awaited<ReturnType<typeof prepareRecallReadsHandler>>>;
const readMatchesRef=makeFunctionReference('runtimeMemoryQuery:readMatches') as unknown as FunctionReference<'query','internal',Parameters<typeof readRecallMatchesHandler>[1],Awaited<ReturnType<typeof readRecallMatchesHandler>>>;
const readVectorPageRef=makeFunctionReference('runtimeMemoryQuery:readVectorPage') as unknown as FunctionReference<'query','internal',RecallReadInput,VectorRead>;
const readFactPhaseRef=makeFunctionReference('runtimeMemoryQuery:readFactPhase') as unknown as FunctionReference<'query','internal',ReadArgs,FactPlan|FactRead>;
const readFactPageRef=makeFunctionReference('runtimeMemoryQuery:readFactPage') as unknown as FunctionReference<'query','internal',FactPageInput,Awaited<ReturnType<typeof readRecallFactPageHandler>>>;
const rankReadPhasesRef=makeFunctionReference('runtimeMemoryQuery:rankReadPhases') as unknown as FunctionReference<'query','internal',RecallRankInput,Awaited<ReturnType<typeof rankRecallPhaseHandler>>>;

type SourcePageInput=ReadArgs&{ids:string[];expand:boolean};
export async function readRecallSourcePageHandler(nativeCtx:QueryCtx,a:SourcePageInput) {
  if(!a.input.sourceFirst||!a.input.memory)memoryError('INVALID_INPUT','A source page requires source-first recall');
  const ctx=createMemorySourceReadScope(nativeCtx);
  const page=await readSourcePage(withNativeSnapshotReads(nativeCtx,ctx),readRepository(ctx,a),a.ids,a.expand);
  await new ConvexMemoryRepository(nativeCtx,a.reference,'read').recheckAuthority();
  return page;
}
export const readRecallSourcePage=internalQuery({
  args:{...readArgs,ids:v.array(v.string()),expand:v.boolean()},handler:readRecallSourcePageHandler,
});
const sourcePageRef=makeFunctionReference('runtimeMemoryQuery:readRecallSourcePage') as unknown as
  FunctionReference<'query','internal',SourcePageInput,Awaited<ReturnType<typeof readRecallSourcePageHandler>>>;

async function hydratePages<T,R>(items:T[],read:(page:T[])=>Promise<R>) {
  const pages:T[][]=[];
  for(let i=0;i<items.length;i+=RECALL_HYDRATION_PAGE_SIZE)pages.push(items.slice(i,i+RECALL_HYDRATION_PAGE_SIZE));
  return await readInBatches(pages,read);
}
export async function readRecallFactPages(ctx:ActionCtx,a:ReadArgs):Promise<FactRead> {
  const plan=await ctx.runQuery(readFactPhaseRef,a);
  if(!('pins' in plan))return plan;
  const pages=await hydratePages(plan.pins,pins=>ctx.runQuery(readFactPageRef,{...a,pins}));
  return {facts:pages.flatMap(page=>page.facts),candidateWorkBound:plan.candidateWorkBound,
    bindings:mergeRecallBindings(pages.map(page=>page.bindings))};
}

async function readRecallInPages(ctx:ActionCtx,a:RecallReadInput) {
  const {hits,...read}=a;
  // Drain all started work. A faster failure in a later page must never
  // change the original vector-first failure order or emit partial results.
  const [vectorResult,factResult]=await Promise.allSettled([
    hydratePages(hits,page=>ctx.runQuery(readVectorPageRef,{...read,hits:page})),readRecallFactPages(ctx,read),
  ]);
  if(vectorResult.status==='rejected')throw vectorResult.reason;
  if(factResult.status==='rejected')throw factResult.reason;
  const vectorPages=vectorResult.value;
  const vectors={seeds:vectorPages.flatMap(page=>page.seeds),bindings:mergeRecallBindings(vectorPages.map(page=>page.bindings))};
  const start=Date.now();
  const ranked=await ctx.runQuery(rankReadPhasesRef,{...read,vectors,facts:factResult.value,rawHitCount:hits.length,
    ...(a.input.sourceFirst?{deferSourcePages:true as const}:{})});
  if(!a.input.sourceFirst)return ranked;
  if(!ranked.effortResult)memoryError('INVALID_STATE','Paged source recall requires ranked evidence');
  const trace=benchmarkScope(a.reference.tenantId,a.reference.memorySpaceId!);
  const rankEnd=Date.now(),pagesByPhase={anchor:0,neighbor:0};
  const sourceFirst=await assembleSourceWindows(ranked.effortResult.items,new Map(ranked.effortResult.itemLineages),
    ranked.bindings,trace,(ids,expand)=>{
      pagesByPhase[expand?'anchor':'neighbor']++;
      return ctx.runQuery(sourcePageRef,{...read,ids,expand});
    });
  if(trace)console.info('source-recall-pages',JSON.stringify({hits:hits.length,seeds:vectors.seeds.length,
    facts:factResult.value.facts.length,maxVectorScore:vectors.seeds.reduce((max,v)=>Math.max(max,v.item.score),0),
    vectorHitsAtOrAboveFactDefault:vectors.seeds.filter(v=>v.item.score>=0.7).length,
    selection:isWindowsRehearsalRecall(a)&&process.env.CORTEX_REHEARSAL_RECALL_SLATE==='1'?'alternate-distinct-v1':'stock',
    ranked:ranked.effortResult.items.length,rankMs:rankEnd-start,
    preRankMs:a.retrievalStartedAt===undefined?null:start-a.retrievalStartedAt,
    deadlineMs:ranked.effortResult.retrievalDeadlineMs,reasons:ranked.effortResult.memoryEffort.stopReasons,
    expandMs:Date.now()-rankEnd,pagesByPhase,windows:sourceFirst.candidates.length,bindings:ranked.bindings.sources.length}));
  return {...ranked,sourceFirst};
}
export async function finishPublicRecall(ctx:ActionCtx,a:ReadArgs,embedded:Awaited<ReturnType<MemoryModel['embed']>>,clock={now:()=>Date.now()},startedAt?:number) {
  validateModelEmbeddings(embedded,a.profile,1);
  if(startedAt===undefined&&a.input.memory!==undefined)startedAt=clock.now();
  const plan=await ctx.runQuery(prepareReadsRef,a),scope=memoryScope(a.reference);
  const hits=await ctx.vectorSearch('runtimeMemoryVectors',a.profile.indexName===LARGE_EMBEDDING_PROFILE.indexName?'by_large_embedding_v1':'by_default_embedding_v1',{
    vector:[...embedded.vectors[0]!],limit:directLimit(a.input),filter:q=>plan.resourceAccess==='own'
      ?q.eq('scopeProfileOwnerKey',vectorOwnerScopeKey(scope.tenantId,scope.memorySpaceId,a.profile.profileId,scope.principalId))
      :q.eq('scopeProfileKey',vectorScopeKey(scope.tenantId,scope.memorySpaceId,a.profile.profileId)),
  });
  const input={...a,...(startedAt===undefined?{}:{retrievalStartedAt:startedAt}),hits:hits.map(hit=>({id:hit._id,score:hit._score}))};
  // The vector and fact channels can be completely disjoint. Bound both
  // before expansion, even when very few vectors matched. Keep small reads
  // in one snapshot and preserve the legacy no-effort repository contract.
  const usePages=a.input.memory!==undefined&&(
    hits.length>RECALL_HYDRATION_PAGE_SIZE||directLimit(a.input)>2*RECALL_HYDRATION_PAGE_SIZE);
  const read=await (usePages?readRecallInPages(ctx,input):ctx.runQuery(readMatchesRef,input));
  const recall=await completeRecallDelivery({clock,finalDelivery:async()=>await ctx.runMutation(finalRecallDeliveryRef,{reference:a.reference,bindings:read.bindings})},
    a.input,a.profile.profileId,read.vectorItems,read.facts,read.effortResult,startedAt);
  if(!('sourceFirst' in read)||!read.sourceFirst)return recall;
  const {candidates,sourceRecall}=read.sourceFirst;
  const effective=recall.items.length===0?[]:candidates;
  const packed=packSourceRecall(effective,resolveMemoryEffortPolicy(a.input.memory).maxContextTokens);
  return {...recall,items:effective,context:packed.context,sourceRecall:effective.length?sourceRecall:{
    hits:sourceRecall.hits,unresolved:sourceRecall.unresolved,bounded:sourceRecall.bounded,
  }};
}
/** A direct miss is a discovery decision only. Errors propagate, and fallback
 * keeps the exact original governed embedding operation/financial boundaries. */
export async function readDirectPublicRecallHandler(nativeCtx:QueryCtx,a:Args&{retrievalStartedAt?:number}){
  const workClock=createMemoryRetrievalWorkClock();
  if(a.input.memory===undefined||a.input.sourceFirst)return null;
  const ctx=createMemorySourceReadScope(nativeCtx),selected=await binding(ctx,a);
  const repository=readRepository(ctx,{...a,profile:selected.profile});
  await repository.assertReadAuthority();await repository.assertProfileReady(selected.profile,a.runBudgetId);
  const candidates=await repository.searchFactCandidates(a.input.text,directLimit(a.input));
  const proofVersion=resolveMemoryEffortPolicy(a.input.memory).literalSourceProofVersion;
  const sourceIds=directFactLookupSourceIds(a.input.text,candidates,Date.now(),proofVersion);
  const sources=await Promise.all(sourceIds.map(sourceId=>repository.getSource(sourceId,'canViewFacts')));
  const proof=proveDirectFactLookup(a.input.text,candidates,Date.now(),proofVersion,sources.filter(source=>source!==null&&source!==undefined)),sufficient=proof!==undefined;
  traceRuntimePhase(a.runBudgetId,1,`recall.direct.candidates.${candidates.candidateWorkBound?'work-bound':sufficient?'sufficient':'insufficient'}`,{selectedFacts:candidates.facts.length});
  if(!proof)return null;
  let compatible=true;
  const read=await readRecallMatchesHandler(nativeCtx,{...a,profile:selected.profile,hits:[]},candidates,fact=>{compatible=compatible&&directFactProofCompatible(proof,[fact],Date.now());},workClock);
  const trace=read.effortResult?.memoryEffort,hasFact=!!read.effortResult?.items.some(item=>item.type==='fact');
  const complete=trace!==undefined&&directFactTraversalComplete(trace);
  traceRuntimePhase(a.runBudgetId,1,`recall.direct.traversal.${!hasFact?'no-fact':!compatible?'conflict':!complete?'partial':'ready'}`,{selectedFacts:trace?.entriesByKind.fact,selectedMemories:trace?.entriesByKind.memory,durationMs:trace?.durationMs});
  for(const reason of trace?.stopReasons??[])traceRuntimePhase(a.runBudgetId,1,`recall.direct.stop.${reason}`);
  if(!hasFact||!compatible||!complete||!read.effortResult)return null;
  const delivery=await finalRecallDeliveryHandler(nativeCtx,{reference:a.reference,bindings:read.bindings});
  return {read,delivery,profileId:selected.profile.profileId};
}
export const directReads=internalQuery({args:{...args,retrievalStartedAt:v.optional(v.number())},handler:readDirectPublicRecallHandler});
const directReadsRef=makeFunctionReference('runtimeMemoryQuery:directReads') as unknown as FunctionReference<'query','internal',Parameters<typeof readDirectPublicRecallHandler>[1],Awaited<ReturnType<typeof readDirectPublicRecallHandler>>>;
/** Budget creation/capture/attachment keep their original independent committed boundaries. */
export async function recallPublicMemory(ctx:ActionCtx,reference:RuntimeAuthorityReference,repository:MemoryRepository,runBudgetId:string,input:Input,proposal:Awaited<ReturnType<typeof preparePublicRecallHandler>>) {
  if(proposal.kind==='refused')return throwRefusal(proposal.refusal);
  const native={reference,runBudgetId,input};
  if(input.memory!==undefined){
    const startedAt=Date.now(),direct=await ctx.runQuery(directReadsRef,{...native,retrievalStartedAt:startedAt});
    if(direct)return await completeRecallDelivery({clock:{now:()=>Date.now()},finalDelivery:async()=>direct.delivery},input,direct.profileId,direct.read.vectorItems,direct.read.facts,direct.read.effortResult,startedAt);
  }
  const model=createGatewayMemoryModel(ctx,repository,{runBudgetId,queryEmbedding:{binding:proposal.binding,requestCanonical:canonicalModelJson(proposal.request),resolutions:proposal.resolutions,
    refresh:async()=>{const next=await ctx.runQuery(publicRecallPreparation,native);if(next.kind==='refused')return throwRefusal(next.refusal);return next.resolutions[1];},
    admitAndCheckpoint:async request=>{
      const result=await ctx.runMutation(admitRef,{...native,requestCanonical:request.requestCanonical,snapshotCanonical:request.snapshotCanonical,
        bindingCanonical:canonicalModelJson({reference:request.reference,operationKey:request.operationKey,runBudgetId:request.runBudgetId,semanticId:request.semanticId,ordinal:request.ordinal,
          ...(request.source===undefined?{}:{source:request.source}),...(request.parentOperationId===undefined?{}:{parentOperationId:request.parentOperationId})})});
      if('refusal' in result)return throwRefusal(result.refusal);return result.result;
    }}});
  const embedded=await model.embed(proposal.request);
  const startedAt=Date.now();
  return await finishPublicRecall(ctx,{...native,input:{...input,text:normalizeSourceText(input.text)},profile:proposal.profile},embedded,undefined,startedAt);
}
