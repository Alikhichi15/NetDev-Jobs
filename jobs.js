import {convert} from 'html-to-text'
import countries from 'i18n-iso-countries'
import english from 'i18n-iso-countries/langs/en.json' with { type:'json' }
import {createHash} from 'node:crypto'
import words from './keywords.json' with {type:'json'}
import {ageGroup} from './site/time.js'

countries.registerLocale(english)
const countryNames = Object.values(countries.getNames('en')).sort((a,b)=>b.length-a.length)
const patterns = Object.fromEntries(Object.entries(words).map(([k,v])=>[k,new RegExp('\\b(?:'+v.join('|')+')\\b','i')]))
const normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu,' ').trim()
export function category(title) {
  const t = normalize(title)
  if (patterns.exclude.test(t)) return null
  if (patterns.development.test(t) && /software|developer|full stack|dev ?ops|front ?end|back ?end/.test(t)) return 'dev'
  if (patterns.system.test(t)) return 'system'
  return patterns.development.test(t) ? 'dev' : null
}

export function sponsorship(text, flag=false) {
  const s = text.toLowerCase().replace(/[’']/g,'').replace(/\s+/g,' ')
  if (/\b(?:visa )?sponsorship\s*[:–-]?\s*(?:no\b|unavailable)|\b(?:cant|cannot|unable to|wont|do not)\s+(?:provide|offer)\s+(?:a )?visa\b/i.test(s)) return false
  const visa = '(?:(?:work |employment )?visa|work permit|immigration|h-?1b|employment) sponsorship'
  if (/\b(no|not|cannot|cant|without|unable|wont|dont|doesnt|isnt|arent|ineligible|never)\b[^.!?;]{0,80}\bsponsor(?:ship|ing)?\b|\bsponsorship\b[^.!?;]{0,40}\b(not|unavailable|isnt|cannot|wont|unsupported|is excluded)\b/.test(s)) return false
  if (/\b(?:no|not|unable|without|cannot|cant|wont|dont)\b[^.!?;]{0,60}\b(?:sponsorship|visa support|work permit support)\b/.test(s)) return false
  if (flag === true) return true
  return new RegExp('\\b(?:offer(?:s|ing)?|provide(?:s|d|ing)?|support(?:s)?|include(?:s)?|eligible for|benefits:) (?:a |full |relocation and )?'+visa+'\\b|\\b'+visa+'(?: is|:)? (?:available|offered|provided|supported|yes)\\b|\\b(?:we |can |will )sponsor (?:work |employment )?visas?\\b').test(s)
}

export function clean(value) {
  return convert(String(value ?? '').replace(/&lt;(\/?[\w!][^<>]*?)&gt;/gi,'<$1>'),{
    wordwrap:false, selectors:['script','style','iframe','img','svg','object','template','noscript'].map(selector=>({selector,format:'skip'}))
      .concat([{selector:'a',options:{ignoreHref:true}}])
  }).trim()
}
export function timestamp(v) {
  if (!v) return null
  const n = /^\d+$/.test(v) ? +v * (+v < 1e11 ? 1000 : 1) :
    Date.parse(/[T ]\d\d:\d\d/.test(v) && !/(Z|[+-]\d\d:?\d\d)$/i.test(v) ? v+'Z' : v)
  return Number.isFinite(n) && n>0 ? n : null
}
function places(location,code,url) {
  const match = new Set()
  const host=new URL(url).hostname
  if(host.endsWith('.arbeitnow.ch')) match.add('Switzerland')
  if(host.endsWith('.arbeitnow.co.uk')) match.add('United Kingdom')
  if (code && countries.getName(code,'en')) match.add(countries.getName(code,'en'))
  const tokens = location.split(/[,;|/·()–]| - /).map(x=>x.trim().replace(/^(remote:?\s+)|\s+only$/ig,''))
  for (const t of tokens) {
    const alias = /^(us|usa|u\.s\.a?\.?|united states of america)$/i.test(t)?'United States':
      /^(uk|great britain)$/i.test(t)?'United Kingdom':countryNames.find(n=>n.toLowerCase()===t.toLowerCase())
    if (alias) match.add(alias)
  }
  if (/\b(worldwide|anywhere|global)\b/i.test(location)) match.add('Worldwide')
  return [...match]
}
function pay(j) {
  const p=j.salaryRange||j
  const a=Number(p.min ?? p.salaryMin ?? p.salary_min)
  const b=Number(p.max ?? p.salaryMax ?? p.salary_max)
  if (!a && !b) return ''
  const fmt=n=>n.toLocaleString('en-US')
  return [p.currency||p.salaryCurrency,a&&b?fmt(a)+'–'+fmt(b):a?'From '+fmt(a):'Up to '+fmt(b),p.interval||p.salaryPeriod].filter(Boolean).join(' ')
}
export function parse(j, feed, now) {
  const {source,name,visa}=feed
  const title=clean(j.jobTitle||j.position||j.title||j.text)
  const type=category(title)
  if (!type) return
  const company=clean(name||j.companyName||j.company||j.company_name)
  const url=j.url||j.absolute_url||j.hostedUrl
  if (!company || typeof url!=='string' || !/^https?:\/\/[^\s]+$/i.test(url) || !URL.canParse(url)) return
  const location=clean(j.jobGeo || j.categories?.location || j.location?.name || (typeof j.location==='string'?j.location:''))
  const description=clean(j.jobDescription || j.content || [j.description,...(j.lists||[]).map(x=>x.text+'\n'+x.content),j.additional].filter(Boolean).join('\n\n'))
  const hint=[title,location,j.workplaceType,...(j.job_types||[]),...(j.tags||[])].join(' ')
  const mode=/\bhybrid\b/i.test(hint) || /\b(?:this (?:position|role) is (?:a )?hybrid|hybrid work (?:model|schedule))\b/i.test(description)?'Hybrid':
    /\b(on[- ]?site|not remote|non.remote)\b/i.test(hint)?'On-site':
    j.remote===true || ['Remote OK','Jobicy'].includes(source) || /\b(remote|homeoffice|home office|work from home)\b/i.test(hint)?'Remote':
    j.remote===false?'On-site':'Unspecified'
  if (type==='dev' && mode!=='Remote') return
  const posted=timestamp(j.pubDate||j.date||j.epoch||j.created_at||j.first_published||j.createdAt)
  const expires=timestamp(j.expiryDate||j.application_deadline)
  const id=createHash('sha256').update([company,title,location].map(normalize).join('|')).digest('hex').slice(0,24)
  return {id,company,title,location,mode,type,posted,expires,seen:now,description,url,source,
    apply:source==='Lever' && /^https:\/\/jobs(?:\.eu)?\.lever\.co\/\S+$/.test(j.applyUrl)?j.applyUrl:url,
    countries:places(location,j.country,url),salary:pay(j),visa:sponsorship(title+'. '+description,visa||j.visa_sponsorship)}
}
export function merge(previous, fresh, now) {
  const map=new Map(previous.filter(j=>category(j.title)===j.type).map(j=>[j.id,j]))
  const updated=new Set()
  for (const j of fresh) {
    const old=map.get(j.id)
    if (old) {
      j.seen=old.seen
      j.posted=Math.min(old.posted??Infinity,j.posted??Infinity)
      if (!isFinite(j.posted)) j.posted=null
      if (updated.has(j.id)) {
        if (old.visa && !j.visa) {old.posted=j.posted; continue}
        if (old.visa===j.visa && ['Lever','Greenhouse'].includes(old.source) && !['Lever','Greenhouse'].includes(j.source)) continue
      }
    }
    updated.add(j.id)
    map.set(j.id,j)
  }
  return [...map.values()].filter(j=>ageGroup(j,now) && (!j.expires||j.expires>now))
    .sort((a,b)=>(b.posted??b.seen)-(a.posted??a.seen))
}
