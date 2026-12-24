import json,re,glob,sys
# python3 build.py       -> ai/   (Docs version)
# python3 build.py next  -> next/ (Next version, with next_*.json on top)
NX="next" in sys.argv
M={}
for f in sorted(glob.glob("/home/claude/i18n/zh_*.json"))+sorted(glob.glob("/home/claude/i18n/fix_*.json"))+(sorted(glob.glob("/home/claude/i18n/next_*.json")) if NX else []):
    d=json.load(open(f))
    for k,v in d.items():
        if (v is None or v==k):
            if "/fix_" in f: M.pop(k,None)
            continue
        M[k]=v
ex={};tp=[]
for k,v in M.items():
    if re.search(r"\{\d+\}",k): tp.append([k,v])
    else: ex[re.sub(r"\s+"," ",k).strip()]=v
js="/* Simplified Chinese text for Project Roadmap Docs. exact: whole texts; tpl: texts with {0} {1} parts filled in at run time. Built by tools from the translation files. */\nwindow.PR_ZH="+json.dumps({"exact":ex,"tpl":tp},ensure_ascii=False,separators=(",",":"))+";\n"
open("/home/claude/projects-roadmap/"+("next" if NX else "ai")+"/js/i18n-zh.js","w").write(js)
print("exact",len(ex),"tpl",len(tp))
