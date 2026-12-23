/* node tools/bump.js 2026.12.17.1  -> sets the release version in the main app, the team version and the Docs version */
var fs=require("fs"),path=require("path"),v=process.argv[2];if(!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(v||"")){console.error("usage: node tools/bump.js YYYY.MM.DD.N");process.exit(1)}
var root=path.join(__dirname,"..");
["","team/","ai/"].forEach(function(d){
  var f=path.join(root,d,"sw.js");fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace(/var VERSION="[^"]*"/,'var VERSION="'+v+'"'));
  f=path.join(root,d,"js/update.js");fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace(/var BUILD="[^"]*"/,'var BUILD="'+v+'"'));
  fs.writeFileSync(path.join(root,d,"version.json"),JSON.stringify({version:v})+"\n");console.log("set",d||"main",v)});
