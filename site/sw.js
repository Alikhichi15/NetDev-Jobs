const prefix='netdev:'+self.registration.scope
const version=prefix+'v1'
const assets=['./','./index.html','./style.css','./app.js','./time.js','./icon.svg','./network.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll([...assets,'./jobs.json'])
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const r=e.request
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
  e.respondWith((async()=>{
    const cache=await caches.open(version)
    try{
      const res=await fetch(r)
      if(res.ok){
        if(r.url.endsWith('/jobs.json'))await res.clone().json()
        await cache.put(r,res.clone())
        return res
      }
      return await cache.match(r)||res
    }catch{
      return await cache.match(r)||Response.error()
    }
  })())
})
