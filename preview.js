import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'}
export const server=createServer(async(req,res)=>{
  try{
    const file=req.url==='/'?'index.html':req.url.slice(1)
    if(!/^[\w.-]+$/.test(file)||!types[extname(file)])throw Error()
    const content=await readFile(new URL('./site/'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(file)]})
    res.end(content)
  }catch{res.writeHead(404);res.end()}
})
server.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
