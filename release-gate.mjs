import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=path.dirname(fileURLToPath(import.meta.url))
const dist=path.join(root,'dist')
const output=path.resolve(process.env.PORTFOLIO_TEST_OUTPUT||path.join(root,'test-results','portfolio-v9'))
const publicOrigin='https://lai-portfolio-xi.vercel.app'
const projects=[
 ['adaptive-quiz-system','自适应刷题系统','eac930f4760977cde4aea3b742772d2a8158ed70'],
 ['service-ticket-analytics','服务工单运营分析平台','fa68461e26e9c5dae4869757f8d7b1469a1719e1'],
 ['interactive-quiz-system','通用离线刷题系统','7255e4604b8b620bd957296eb019910627e4e348'],
 ['academic-report-workflow-skill','学术报告工作流 Skill','bc0d9331b7321c8c45775436d4934c173149546d'],
]
const allowedSources=new Set(projects.flatMap(([slug,_,sha])=>[
 'https://github.com/l535304334/'+slug+'/tree/'+sha,
 ...({
 'adaptive-quiz-system':['README.md','experiments/config/main.frozen.json','backend/pom.xml'],
 'service-ticket-analytics':['README.md','docs/metrics.md','evidence/M10/perf.md'],
 'interactive-quiz-system':['README.md','[题库]交互式刷题页面.html','tests/legacy/data-foundation.test.cjs'],
 'academic-report-workflow-skill':['README.md','scripts/validate_package.py','scripts/run_tests.py']
 }[slug]).map(file=>'https://github.com/l535304334/'+slug+'/blob/'+sha+'/'+file.split('/').map(encodeURIComponent).join('/'))
]))
const pages=[['/','把方案做成','home'],...projects.map(([slug,title])=>['/projects/'+slug,title,slug]),['/about','能力与方法','about'],['/resume','公开能力简表','resume']]
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.xml':'text/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'}
await fs.access(path.join(dist,'index.html'))
await fs.mkdir(output,{recursive:true})
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
  let file=path.resolve(dist,'.'+pathname)
  assert(file===dist||file.startsWith(dist+path.sep))
  try{if(!(await fs.stat(file)).isFile())throw Error('directory')}catch{file=path.join(dist,'index.html')}
  const bytes=await fs.readFile(file)
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
  res.end(bytes)
 }catch{res.writeHead(404);res.end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const origin='http://127.0.0.1:'+server.address().port
const executablePath=process.env.PORTFOLIO_BROWSER_EXECUTABLE
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath,args:['--no-sandbox','--disable-dev-shm-usage']}: {})})
const assertions=[], homeMetrics=[], screenshots=[], groups=[], pageErrors=[], outside=[]
function check(condition,label){assert.ok(condition,label);assertions.push(label)}
async function screenshot(page,name,fullPage=false){await page.screenshot({path:path.join(output,name+'.png'),fullPage,animations:'disabled'});screenshots.push(name+'.png')}
async function instrument(page){
 page.on('pageerror',error=>pageErrors.push(String(error)))
 await page.route('**/*',route=>{if(route.request().url().startsWith(origin+'/'))return route.continue();outside.push(route.request().url());return route.abort()})
}
async function routeReady(page,pathname,heading){
 await page.goto(origin+pathname,{waitUntil:'load'})
 await page.locator('.site-header').waitFor()
 await page.locator('.site-main h1').waitFor()
 if(heading)check((await page.locator('.site-main h1').innerText()).replace(/\s/g,'').includes(heading.replace(/\s/g,'')),pathname+' heading')
}
async function seo(page,p,good=true){
 const robots=await page.locator('meta[name="robots"]').getAttribute('content')
 check(robots===(good?'index, follow':'noindex, follow'),p+' robots')
 const links=page.locator('link[rel="canonical"]')
 check(good?(await links.count()===1&&(await links.getAttribute('href'))===publicOrigin+p):await links.count()===0,p+' canonical')
 check((await page.title()).includes('赖睿轩'),p+' title')
 check((await page.locator('meta[name="description"]').getAttribute('content')).length>10,p+' description')
}
async function layout(page,label,width){
 const x=await page.evaluate(()=>{
  const root=document.documentElement
  const candidates=[...document.querySelectorAll('.nav a,.button,.mode-buttons button,.evidence-links a,.case-link,.text-link')]
    .map(e=>({rect:e.getBoundingClientRect(),name:e.textContent.trim()}))
  const clickable=[...document.querySelectorAll('a,button')].filter(e=>!e.classList.contains('skip-link')).map(e=>e.getBoundingClientRect()).filter(r=>r.height>0&&r.width>0&&r.bottom>=0&&r.top<innerHeight&&r.left>=-1&&r.right<=innerWidth+1)
  const over=[...document.querySelectorAll('.shell,.project-card,.project-visual,.case-section,.case-hero,.nav,.tags,.brief-project,.role-row,.mode-buttons')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className)
  return {viewport:root.clientWidth,scroll:root.scrollWidth,short:candidates.filter(x=>x.rect.height>0&&x.rect.height<43.5).map(x=>[x.name,x.rect.height]),over,controls:clickable.length,headingCount:document.querySelectorAll('main h1').length,body:document.body.innerText}
 })
 check(x.scroll<=width+1,label+' no document horizontal overflow')
 check(x.over.length===0,label+' no key-container overflow '+JSON.stringify(x.over))
 check(x.short.length===0,label+' primary targets ≥44px '+JSON.stringify(x.short))
 check(x.headingCount===1,label+' exactly one H1')
 // Detect private identifier forms, not hex commit IDs or the intentionally public GitHub username.
 check(!/[\w.%+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\da-f])1[3-9]\d{9}(?:[^\da-f]|$)|[A-Z]:\\Users\\/im.test(x.body),label+' no contact/private path visible')
 return x
}
try{
 for(const width of [320,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,reducedMotion:'reduce'})
  const page=await context.newPage();await instrument(page)
  for(const [pathname,heading,kind] of pages){
   await routeReady(page,pathname,heading)
   const stats=await layout(page,width+' '+pathname,width)
   await seo(page,pathname)
   if(kind==='home'){
    check(await page.locator('.project-card').count()===4,width+' exactly four project cards')
    check(await page.locator('.project-card h3 a').count()===4,width+' all project titles navigable')
    check(await page.locator('.project-card').first().evaluate(el=>el.querySelector('h3').getBoundingClientRect().top<el.querySelector('.project-visual').getBoundingClientRect().top),width+' project title precedes chart')
    homeMetrics.push({width,viewport:stats.viewport,scroll:stats.scroll,aboveFoldControls:stats.controls})
    await screenshot(page,'home-'+width)
    if(width===390||width===1440)await screenshot(page,'home-full-'+width,true)
   }else if(kind!=='about'&&kind!=='resume'){
    check(await page.locator('.case-section').count()===4,width+' '+kind+' four case sections')
    check(await page.locator('.scope-box').count()===1,width+' '+kind+' explicit boundary')
    const evidence=await page.locator('.case-hero a,.evidence-links a').evaluateAll(els=>els.map(a=>a.href))
    check(evidence.length===4&&evidence.every(href=>allowedSources.has(href)),width+' '+kind+' exact pinned sources')
    check((await page.locator('.full-revision').innerText()).includes(projects.find(p=>p[0]===kind)[2]),width+' '+kind+' full SHA')
    if(width===320||width===1280)await screenshot(page,kind+'-'+width,true)
   }else if(width===390||width===1280)await screenshot(page,kind+'-'+width,true)
  }
  groups.push({name:'direct entry, layout, semantics and sources / '+width,passed:true})
  await context.close()
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'})
 await ctx.addInitScript(()=>{window.__printed=0;window.print=()=>window.__printed++})
 const page=await ctx.newPage();await instrument(page)
 await routeReady(page,'/','把方案做成')
 await page.keyboard.press('Tab')
 check(await page.evaluate(()=>document.activeElement.classList.contains('skip-link')),'keyboard skip link first')
 await page.keyboard.press('Enter')
 check(await page.evaluate(()=>document.activeElement.id==='main-content'),'keyboard skip focuses main')
 await page.getByRole('link',{name:'查看精选作品',exact:false}).click()
 check(await page.evaluate(()=>location.hash==='#projects'),'hero CTA goes to project section')
 await page.locator('.project-card h3 a').first().click()
 await page.locator('.case-hero h1').waitFor()
 check(page.url().endsWith('/projects/adaptive-quiz-system'),'click opens first case')
 check(await page.evaluate(()=>document.activeElement.tagName==='H1'),'route focuses case heading')
 await page.locator('.breadcrumb a').click()
 await page.locator('.project-grid').waitFor()
 check(page.url().endsWith('/#projects'),'breadcrumb returns to project section')
 check(await page.evaluate(()=>document.activeElement.id==='projects'),'return focuses project section')
 await page.locator('.project-card h3 a').last().click()
 await page.locator('.mode-buttons').waitFor()
 for(const name of ['RESEARCH','DRAFT','REVIEW','REVISE','FORMAT','AUDIT','FREEZE','PLAN']){
  const btn=page.getByRole('button',{name,exact:true});await btn.click()
  check(await btn.getAttribute('aria-pressed')==='true','workflow selected '+name)
  check(await page.locator('.mode-buttons [aria-pressed="true"]').count()===1,'workflow single selection '+name)
  check((await page.locator('#mode-description').innerText()).includes(name),'workflow shows '+name+' rules')
 }
 await page.getByRole('button',{name:'AUDIT',exact:true}).click()
 check((await page.locator('#mode-description').innerText()).includes('未执行的检查不得标记通过'),'AUDIT exact boundary')
 await screenshot(page,'workflow-audit-390',true)
 await page.getByRole('navigation').getByRole('link',{name:'简表'}).click()
 await page.locator('.brief-head').waitFor()
 await page.getByRole('button',{name:'打印简表 / PDF'}).click()
 check(await page.evaluate(()=>window.__printed===1),'print brief invokes browser print')
 await page.emulateMedia({media:'print'})
 check(await page.locator('.site-header').isHidden()&&await page.locator('.no-print').isHidden(),'print excludes navigation and action')
 check(await page.locator('.brief-project').count()===4,'print retains project summaries')
 await page.emulateMedia({media:'screen'})
 groups.push({name:'keyboard navigation, eight workflow states and print',passed:true})
 for(const [old,expected] of [
 ['/projects/exam-system','/projects/interactive-quiz-system'],
 ['/ai-engineering','/projects/academic-report-workflow-skill'],
 ['/ai-practice','/projects/academic-report-workflow-skill'],
 ['/skills','/about#capabilities'],['/interview','/#projects'],['/#stack','/about#capabilities'],['/#workbench','/#projects'],['/about#contact','/about']
 ]){
  await routeReady(page,old);check(page.url()===origin+expected,old+' safe redirect')
  await seo(page,expected.split('#')[0])
  if(expected.includes('#')){
   const hash=expected.split('#')[1]
   await page.waitForFunction(id=>{const r=document.getElementById(id)?.getBoundingClientRect();return r&&r.top>=-30&&r.top<100},hash)
   check(true,old+' direct deep link scrolls to semantic section')
  }
 }
 for(const [invalid,heading] of [
 ['/projects/jiangnan-travel','该案卷已移出'],['/projects/love-letter','该案卷已移出'],
 ['/projects/two-place-love','该案卷已移出'],['/projects/bus-reservation-qa','该案卷已移出'],
 ['/projects/no-such-case','没有找到'],['/no-such-page','没有找到']
 ]){
  await routeReady(page,invalid,heading);await seo(page,invalid,false)
  await layout(page,'invalid '+invalid,390)
  check(await page.locator('.empty-page a').count()===1,invalid+' clear return control')
  if(invalid==='/no-such-page')await screenshot(page,'404-390')
  await page.getByRole('link',{name:'返回首页精选项目',exact:false}).click()
  await page.locator('.project-grid').waitFor()
  check(page.url()===origin+'/#projects',invalid+' return navigation')
  await seo(page,'/')
 }
 groups.push({name:'legacy redirect, retired routes, 404 and robots restoration',passed:true})
 await ctx.close()
 const slow=await browser.newContext({viewport:{width:390,height:844}})
 const slowPage=await slow.newPage();let unblock
 const release=new Promise(resolve=>unblock=resolve)
 await slowPage.route('**/*',async r=>{
  if(!r.request().url().startsWith(origin+'/')){outside.push(r.request().url());return r.abort()}
  if(r.request().url().includes('/assets/')&&r.request().resourceType()==='script')await release
  return r.continue()
 })
 await slowPage.goto(origin+'/',{waitUntil:'commit'})
 await slowPage.locator('.boot [role="status"]').waitFor()
 check((await slowPage.locator('.boot [role="status"]').innerText()).includes('正在加载'),'initial loading fallback')
 check((await slowPage.locator('.boot a').getAttribute('href'))==='https://github.com/l535304334/lai-portfolio','loading fallback source')
 // Playwright screenshot waits on document.fonts.ready, which is deliberately
 // blocked by this held script. Capture the actual loading frame via Chromium CDP.
 const cdp=await slow.newCDPSession(slowPage)
 const loadingFrame=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
 await fs.writeFile(path.join(output,'loading-390.png'),Buffer.from(loadingFrame.data,'base64'));screenshots.push('loading-390.png');await cdp.detach()
 unblock();await slowPage.locator('.site-header').waitFor();check(await slowPage.locator('.boot').count()===0,'loading fallback resolves')
 await slow.close()
 const failed=await browser.newContext({viewport:{width:390,height:844}})
 const failedPage=await failed.newPage()
 await failedPage.route('**/*',r=>r.request().resourceType()==='script'?r.abort():r.continue())
 await failedPage.goto(origin+'/',{waitUntil:'load'})
 check(await failedPage.locator('.boot a').isVisible(),'script failed: source fallback stays reachable')
 check((await failedPage.locator('#boot-status').innerText()).includes('暂未能加载'),'script failed: loading state changes to explicit error')
 await screenshot(failedPage,'script-failed-390')
 await failed.close()
 groups.push({name:'initial loading and script failure fallback',passed:true})
 const xml=await fs.readFile(path.join(dist,'sitemap.xml'),'utf8')
 check((xml.match(/<loc>/g)||[]).length===7,'sitemap seven canonical URLs')
 check(pages.every(([p])=>xml.includes('<loc>'+publicOrigin+p+'</loc>')),'sitemap exact current routes')
 check((await fs.readFile(path.join(dist,'robots.txt'),'utf8')).includes(publicOrigin+'/sitemap.xml'),'robots points at canonical sitemap')
 const image=await fs.readFile(path.join(dist,'og-image.png'));check(image.readUInt32BE(16)===1200&&image.readUInt32BE(20)===630,'original OG dimensions')
 check((await fs.readdir(dist)).sort().join(',')==='assets,favicon.svg,index.html,og-image.png,robots.txt,sitemap.xml','only expected publish root entries')
 check(pageErrors.length===0,'no uncaught browser errors '+JSON.stringify(pageErrors))
 check(outside.length===0,'no external runtime requests '+JSON.stringify(outside))
 groups.push({name:'static asset and runtime network boundary',passed:true})
 const result={passed:true,browser:browser.version(),groups,assertions:assertions.length,homeMetrics,screenshots,checked:assertions}
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify(result,null,2)+'\n')
 await fs.rm(path.join(output,'failure.json'),{force:true})
 console.log('PASS',assertions.length,'assertions;',groups.length,'groups;',screenshots.length,'screenshots;',browser.version())
}catch(error){
 await fs.writeFile(path.join(output,'failure.json'),JSON.stringify({message:String(error),checked:assertions,groups,homeMetrics,screenshots,pageErrors,outside},null,2)+'\n')
 throw error
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
