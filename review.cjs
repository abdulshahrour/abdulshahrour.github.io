const { chromium }=require('playwright-core');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
fs.mkdirSync('review-images',{recursive:true});
let failures=[];
try {
for(const width of [390,1366,320,768,1024,1440]){
const page=await browser.newPage({viewport:{width,height:width>800?800:844}});
page.on('pageerror',error=>failures.push(error.message));
for(const name of ['index','about','contact','archer','forklift','replay']){
const url=pathToFileURL(process.cwd()+'/'+name+'.html').href;
await page.goto(url);
const audit=await page.evaluate(async()=>{
for(const img of document.images) img.loading='eager';
await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
const hero=document.querySelector('h1');
const info={overflow:document.documentElement.scrollWidth-innerWidth,broken:[...document.images].filter(x=>!x.naturalWidth).length,heading:hero.offsetHeight,nav:document.querySelector('nav').offsetHeight,buttons:[...document.querySelectorAll('nav a')].map(x=>x.offsetHeight)};
return info;
});
console.log(name,width,JSON.stringify(audit));
if(audit.overflow>1||audit.broken||audit.buttons.some(n=>n<44))failures.push(name+' '+width);
if([390,1366].includes(width))await page.screenshot({path:'review-images/'+name+width+'.png',fullPage:true});
if(name==='replay')await page.locator('#replay-demo input').press('End');
if(name==='archer'||name==='forklift'){
await page.locator('.chapters button').nth(1).click({timeout:5000});
await page.locator('video').evaluate(v=>v.pause());
await page.locator('#zoom').click({timeout:5000});
await page.keyboard.press('Escape');
}
}
await page.close();
}
const live=await browser.newPage();
const response=await live.goto('https://abdulshahrour.github.io/');
console.log('Live status',response.status(),await live.title());
await live.screenshot({path:'review-images/live.png',fullPage:true});
}finally{await browser.close()}
if(failures.length)throw new Error(failures.join(', '));
})().catch(err=>{console.error(err);process.exitCode=1});
