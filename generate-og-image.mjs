import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const dir=path.dirname(fileURLToPath(import.meta.url))
const executablePath=process.env.PORTFOLIO_BROWSER_EXECUTABLE
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath,args:['--no-sandbox','--disable-dev-shm-usage']}: {})})
try{
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1})
 await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{margin:0;background:#f7f7f2;color:#202c28;font-family:"Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif}
 .frame{margin:44px;border:1px solid #b7c5bb;height:542px;display:flex;flex-direction:column;padding:44px 54px;position:relative}
 header{display:flex;justify-content:space-between;font-size:20px;font-weight:500;color:#245344;letter-spacing:.06em}
 .tag{font-size:16px;color:#54635b}h1{font-size:70px;line-height:1.18;letter-spacing:-.04em;margin:50px 0 18px;font-weight:800}
 h1 span{color:#245344}p{font-size:23px;margin:0;color:#54635b}
 footer{margin-top:auto;display:flex;justify-content:space-between;align-items:end;border-top:1px solid #b7c5bb;padding-top:23px;font-size:20px}
 .badge{display:flex;gap:16px;align-items:center;font-size:68px;line-height:1;font-weight:800;color:#245344}
 .badge small{font-size:18px;font-weight:500;color:#54635b;line-height:1.5}
 </style><body><div class="frame"><header><span>赖睿轩 · 工程作品集</span><span class="tag">SELECTED WORKS / 2027</span></header><h1>把方案做成<br><span>可核验的结果。</span></h1><p>软件质量 · AI 应用 · 数字化运营</p><footer><span>公开版本、可核证据、明确边界。</span><div class="badge">04 <small>精选工程<br>固定公开版本</small></div></footer></div></body></html>`)
 await page.screenshot({path:path.join(dir,'public','og-image.png')})
}finally{await browser.close()}
