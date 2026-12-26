// Threshold the lit frame before a separable quarter-resolution Gaussian pass.
function bloomPass(gl,program){
 const quad=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,quad)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const post=gl.createProgram()
 function compile(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(post,shader)
 }
 compile(gl.VERTEX_SHADER,`attribute vec2 point;varying vec2 uv;void main(){uv=point*.5+.5;gl_Position=vec4(point,0.,1.);}`)
 compile(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 uv;uniform sampler2D frame;uniform vec2 axis;uniform float pass;
 void main(){
 vec3 color=texture2D(frame,uv).rgb;
 if(pass<.5){
 float peak=max(color.r,max(color.g,color.b));
 color*=smoothstep(.83,.995,peak)*smoothstep(.58,.90,color.g);
 }else{
 color*=.227027;
 color+=.316216*(texture2D(frame,uv+axis*1.384615).rgb+texture2D(frame,uv-axis*1.384615).rgb);
 color+=.070270*(texture2D(frame,uv+axis*3.230769).rgb+texture2D(frame,uv-axis*3.230769).rgb);
 }
 gl_FragColor=vec4(color*(pass>1.5?.46:1.),pass>1.5?.0:1.);
 }`)
 gl.linkProgram(post)
 if(!gl.getProgramParameter(post,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(post))
 const point=gl.getAttribLocation(post,'point'),axis=gl.getUniformLocation(post,'axis'),pass=gl.getUniformLocation(post,'pass')
 const textures=[gl.createTexture(),gl.createTexture(),gl.createTexture()]
 const target=gl.createFramebuffer()
 let width=0,height=0
 return (w,h)=>{
  const sw=Math.max(1,w>>2),sh=Math.max(1,h>>2)
  gl.activeTexture(gl.TEXTURE4)
  if(w!==width||h!==height){
   width=w;height=h
   textures.forEach((t,i)=>{
    gl.bindTexture(gl.TEXTURE_2D,t)
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,i?sw:w,i?sh:h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   })
  }
  gl.bindTexture(gl.TEXTURE_2D,textures[0])
  gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h)
  gl.useProgram(post);gl.disable(gl.DEPTH_TEST)
  gl.uniform1i(gl.getUniformLocation(post,'frame'),4)
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0)
  gl.viewport(0,0,sw,sh);gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  for(let i=0;i<3;i++){
   gl.bindTexture(gl.TEXTURE_2D,textures[i])
   if(i<2)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,textures[i+1],0)
   else{
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE)
   }
   gl.uniform1f(pass,i);gl.uniform2f(axis,i===1?1.65/sw:0,i===2?1.65/sh:0)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.useProgram(program)
  gl.disableVertexAttribArray(point)
 }
}
