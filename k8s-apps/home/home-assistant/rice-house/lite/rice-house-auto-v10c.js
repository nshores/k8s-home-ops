function fireProfile(ua,model){
 return /\bKF[A-Z0-9]{3,10}\b|\bKindle Fire\b|\bFire HD\b/i.test(ua+' '+model)||(/Android/i.test(ua)&&/Silk\//i.test(ua)&&!/AFT[A-Z0-9]+/i.test(ua))
}
function detectFire(){
 let model=navigator.userAgentData?.model||''
 try{model=window.fully?.getDeviceModel?.()||model}catch{}
 return fireProfile(navigator.userAgent,model)
}
await import(new URL(detectFire() ? './rice-house-v10c-lite.js' : './rice-house-v9.js', import.meta.url).href)
