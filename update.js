import {readFile,writeFile,rename} from 'node:fs/promises'
import {parse,merge} from './jobs.js'
import companies from './companies.json' with {type:'json'}
const file='site/jobs.json'
let old={jobs:[],firstSeen:{}}
try { old=JSON.parse(await readFile(file,'utf8')) } catch(e) { if(e.code!=='ENOENT') throw e }
const feeds=[
  {source:'Jobicy',url:'https://jobicy.com/api/v2/remote-jobs?count=100'},
  {source:'Remote OK',url:'https://remoteok.com/api'},
  {source:'Arbeitnow',url:'https://www.arbeitnow.com/api/job-board-api'},
  {source:'Arbeitnow',visa:true,url:'https://www.arbeitnow.com/api/job-board-api?visa_sponsorship=true'},
  ...companies.map(c=>({...c,url:c.source==='Lever'?
    'https://api.lever.co/v0/postings/'+encodeURIComponent(c.board)+'?mode=json':
    'https://boards-api.greenhouse.io/v1/boards/'+encodeURIComponent(c.board)+'/jobs?content=true'}))
]
const now=Date.now()
const firstSeen={...old.firstSeen}
async function fetchFeed(feed) {
  const label=feed.name||feed.source+(feed.visa?' visa':'')
  const items=[]
  let url=feed.url
  let failed=false
  try {
    for(let page=1;url && page<=5;page++){
      const res=await fetch(url,{signal:AbortSignal.timeout(30000),headers:{Accept:'application/json','User-Agent':'NetDevJobs/1.0 (noncommercial hourly job discovery)'}})
      if (!res.ok) throw Error('HTTP '+res.status)
      const body=await res.json()
      const rows=body.jobs||body.data||body
      if (!Array.isArray(rows)) throw Error('Unrecognized feed')
      for(const row of rows){
        try {
          const j=parse(row,feed,now)
          if(!j) continue
          if(!j.posted) j.seen=firstSeen[j.id]??=now
          items.push(j)
        } catch(error){console.warn(label,row?.id,error.message); failed=true}
      }
      url=feed.source==='Jobicy' && body.nextCursor ? feed.url+'&cursor='+encodeURIComponent(body.nextCursor):
        feed.source==='Arbeitnow' && body.links?.next ? feed.url+(feed.visa?'&':'?')+'page='+(page+1):null
    }
  }catch(error){console.error(label,error.message);failed=true}
  console.log(label,items.length)
  return {label,failed,items}
}
const results=await Promise.all(feeds.map(fetchFeed))
if(results.every(r=>r.failed && !r.items.length)) throw Error('No sources available, keeping last successful snapshot')
const jobs=merge(old.jobs,results.flatMap(r=>r.items),now)
const snapshot={updated:now,failed:results.filter(r=>r.failed).map(r=>r.label),firstSeen,jobs}
await writeFile(file+'.tmp',JSON.stringify(snapshot))
await rename(file+'.tmp',file)
console.log(jobs.length,'active jobs')
