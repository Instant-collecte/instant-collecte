(()=>{
 let worker,sequence=0,queue=Promise.resolve();const pending=new Map();
 function stop(){worker?.terminate();worker=null;for(const {reject,timer} of pending.values()){clearTimeout(timer);reject(Error('worker unavailable'));}pending.clear();}
 function process(file){
  if(!worker){worker=new Worker('/atelier/photo-import-worker.js');worker.onmessage=({data})=>{const job=pending.get(data.id);if(!job)return;pending.delete(data.id);clearTimeout(job.timer);data.error?job.reject(Error(data.error)):job.resolve(data.result);};worker.onerror=stop;}
  return new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(stop,45000);pending.set(id,{resolve,reject,timer});try{worker.postMessage({id,file});}catch{stop();}});
 }
 window.ICPhotoImport={decode(file,fallback){const job=queue.then(async()=>{
  if(file.size>30*1024*1024)throw Error('Cette photo dépasse 30 Mo. Choisissez une version plus légère.');
  if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function')try{return await process(file);}catch{}
  // Older Safari still gets a paint before its compatibility decoder starts.
  await new Promise(resolve=>setTimeout(resolve,0));return fallback(file);
 });queue=job.catch(()=>{});return job;}};
})();
