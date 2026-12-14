import { waitForMediaIdle } from './mediaActivity';
import type { ArchiveJob } from './archiveCompute';
const WORKER_TIMEOUT_MS = 30_000;
let worker:Worker|undefined,id=0,idle:ReturnType<typeof setTimeout>|undefined;
const pending=new Map<number,{resolve:(result:string)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
function dispose(){worker?.terminate();worker=undefined;clearTimeout(idle);}
function failPending(message:string){for(const task of pending.values()){clearTimeout(task.timer);task.reject(Error(message));}pending.clear();dispose();}
async function runInline(job:ArchiveJob){return (await import('./archiveCompute')).computeArchive(job);}
export async function archiveWork(job:ArchiveJob):Promise<string>{
 if(typeof Worker==='undefined')return runInline(job);
 clearTimeout(idle);
 if(!worker){
  try{
   worker=new Worker(new URL('../workers/archive.worker.ts',import.meta.url),{type:'module'});
  }catch{
   return runInline(job);
  }
  worker.onmessage=async({data})=>{
   const task=pending.get(data.id);
   if(!task)return;
   clearTimeout(task.timer);
   pending.delete(data.id);
   await waitForMediaIdle();
   if(data.error)task.reject(Error(data.error));else task.resolve(data.result);
   if(!pending.size)idle=setTimeout(dispose,30000);
  };
  worker.onerror=()=>failPending('Não foi possível preparar o backup. Seus dados locais foram preservados.');
  worker.onmessageerror=()=>failPending('Não foi possível ler o resultado do backup. Seus dados locais foram preservados.');
 }
 try{
  return await new Promise<string>((resolve,reject)=>{
   const request=++id;
   const timer=setTimeout(()=>{
    pending.delete(request);
    dispose();
    reject(Error('archive_worker_timeout'));
   },WORKER_TIMEOUT_MS);
   pending.set(request,{resolve,reject,timer});
   try{worker!.postMessage({id:request,job});}catch(error){clearTimeout(timer);pending.delete(request);reject(error);}
  });
 }catch(error){
  if(error instanceof Error && error.message==='archive_worker_timeout')return runInline(job);
  throw error;
 }
}
