import json,re,sys
# python3 tools/i18n/add.py tools/i18n/main_7.json js/i18n-zh.js  -> adds or replaces texts in a built dictionary (run from the repo root)
src,dst=sys.argv[1:3]
s=open(dst,encoding="utf8").read();i=s.index("window.PR_ZH=")+13;Z=json.loads(s[i:].rstrip().rstrip(";"))
tp={k:v for k,v in Z["tpl"]}
for k,v in json.load(open(src,encoding="utf8")).items():
    if re.search(r"\{\d+\}",k): tp[k]=v
    else: Z["exact"][re.sub(r"\s+"," ",k).strip()]=v
Z["tpl"]=[[k,v] for k,v in tp.items()]
open(dst,"w",encoding="utf8").write(s[:i]+json.dumps(Z,ensure_ascii=False,separators=(",",":"))+";\n")
print("exact",len(Z["exact"]),"tpl",len(tp))
