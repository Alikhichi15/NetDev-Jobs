import test from 'node:test'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
test('Google backup skips fresh data, requests missing update and detects rejected tokens',()=>{
  const now=Date.UTC(2026,11,28,8,3)
  let updated=now, status=204, requests=0
  const env={ Date:{now:()=>now},
    PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'test-only'})},
    UrlFetchApp:{fetch:(url,options)=>{
      if(url.endsWith('jobs.json'))return {getContentText:()=>JSON.stringify({updated})}
      assert.equal(url,'https://api.github.com/repos/Alikhichi15/NetDev-Jobs/actions/workflows/jobs.yml/dispatches')
      assert.deepEqual(JSON.parse(options.payload),{ref:'main',inputs:{backup:true}})
      requests++
      return {getResponseCode:()=>status}
    }}
  }
  runInNewContext(readFileSync('backup.gs','utf8'),env)
  env.checkNetDev()
  assert.equal(requests,0)
  updated-=3600000
  env.checkNetDev()
  assert.equal(requests,1)
  status=403
  assert.throws(()=>env.checkNetDev(),/403/)
})
import {due} from './check-update.mjs'
test('scheduled retries catch missed publications and skip fresh ones',()=>{
  const t=Date.UTC(2026,11,28,7,56)
  for(const minutes of [0,20,40]){
    const now=t+minutes*60000
    assert.equal(due('schedule',t-1,now),true)
    assert.equal(due('schedule',t,now),false)
    assert.equal(due('schedule',undefined,now),true)
    assert.equal(due('push',t,now),true)
  }
  assert.equal(due('schedule',t+40*60000,t+3600000),true)
})
import assert from 'node:assert/strict'
import {ageGroup,DAY} from './site/time.js'
import {parse,merge,category,sponsorship,clean,timestamp} from './jobs.js'
test('UTC age and first seen, exact 24h and 30d cutoffs',()=>{
  const seen=Date.UTC(2026,1,1)
  assert.equal(timestamp('2026-02-01 00:00:00'),seen)
  assert.equal(timestamp('2026-02-01T02:00:00+02:00'),seen)
  for(const [delta,want] of [[-1,null],[0,'today'],[DAY-1,'today'],[DAY,'old'],[30*DAY-1,'old'],[30*DAY,null]]){
    assert.equal(ageGroup({seen},seen+delta),want)
    assert.equal(ageGroup({posted:seen,seen:seen+DAY},seen+delta),want)
  }
})
test('title groups',()=>{
  for(const t of ['Network Engineer','IT Support Specialist','Linux Administrator','Help Desk','NOC Technician','System Administrator','Network Security Analyst','Cloud Operations']) assert.equal(category(t),'system',t)
  for(const t of ['Full-stack Developer','iOS Engineer','Data Engineer','QA Automation','DevOps Engineer','Software Engineer, Infrastructure','Game Developer']) assert.equal(category(t),'dev',t)
  for(const t of ['Sales Engineer','Sales Engineer – Network Security','Mechanical Systems Engineer','Business Development','HR Assistant']) assert.equal(category(t),null,t)
})
test('explicit sponsorship only',()=>{
  for(const t of ['Visa sponsorship available','We offer visa sponsorship','We can sponsor visas']) assert.ok(sponsorship(t))
  for(const t of ['No visa sponsorship','We cannot sponsor visas','Visa sponsorship is not available','We do not offer visa sponsorship','Must work without sponsorship']) assert.equal(sponsorship(t,true),false,t)
  for(const t of ['Visa sponsorship may be considered','Relocation assistance','Sponsored events','Do you require visa sponsorship?']) assert.equal(sponsorship(t),false)
  assert.ok(sponsorship('',true))
})
test('safe text, direct URLs, dedupe and age preservation',()=>{
  assert.equal(clean('<script>alert(1)</script><p>Hi &amp; bye</p>'),'Hi & bye')
  const row={title:'IT Support',company_name:'Mine',location:'Berlin',url:'https://example.org/job?q=1'}
  const feed={source:'Arbeitnow'}
  const a=parse(row,feed,1),b=parse({...row,title:'IT SUPPORT'},feed,DAY+1)
  assert.equal(parse({...row,url:'javascript:alert(1)'},feed,1),undefined)
  assert.equal(parse({...row,title:'Backend Engineer',remote:false},feed,1),undefined)
  const jobs=merge([a],[b],DAY+1)
  assert.equal(jobs.length,1)
  assert.equal(jobs[0].seen,1)
  assert.equal(jobs[0].url,row.url)
  assert.equal(merge(jobs,[],DAY*30+1).length,0)
})
