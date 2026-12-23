import json,re,glob
M={}
for f in sorted(glob.glob("/home/claude/i18n/zh_*.json"))+sorted(glob.glob("/home/claude/i18n/fix_*.json")):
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
open("/home/claude/projects-roadmap/ai/js/i18n-zh.js","w").write(js)
print("exact",len(ex),"tpl",len(tp))
