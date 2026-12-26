const path=require('node:path');
module.exports=async function(browser){
  const page=await browser.newPage({viewport:{width:480,height:480},hasTouch:true,isMobile:true,userAgent:'Android Offline HmiKiosk',locale:'ru-RU'});
  const errors=[];
  try{
    await page.route('**/*',r=>r.abort());
    page.on('pageerror',err=>errors.push(err.message));
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"><style>body{margin:0}</style>');
    for(const file of ['../custom_components/hmi_panel/www/hmi-room-card.js','fixture-icons.js','room-regression.js']){
      await page.addScriptTag({path:path.resolve(__dirname,file)});
    }
    await page.exposeFunction('saveSample',async name=>{
      if(!['home','modes','offline','menu'].includes(name))throw Error('Unknown fixture');
      await page.screenshot({path:path.join(__dirname,'artifacts','regression-'+name+'.png')});
    });
    await page.exposeFunction('tapFixture',(x,y)=>page.touchscreen.tap(x,y));
    const report=await page.evaluate(()=>window.checkRoomPanel(window.saveSample,window.tapFixture));
    if(errors.length)throw Error(errors.join('\n'));
    return report;
  }finally{await page.close();}
};
if(require.main===module)(async()=>{
  const browser=await require('playwright').chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
  try{console.log(JSON.stringify(await module.exports(browser)));}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
