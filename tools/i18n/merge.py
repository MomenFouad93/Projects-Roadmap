import json,re
R=json.load(open("runtime.json"));S=json.load(open("static.json"))
seen=[k for k,v in R["seen"]]
db=R["db"]
# data from imported test plans (not sample): exclude
imp=set()
for x in db["p"]+db["i"]+db["o"]+db["ph"]:
    if x: imp.add(x)
static=set(S.keys())
MON="Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec"
DATE=[r"(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{2}/\d{2}/\d{2}",r"\d{1,2} (?:%s) \d{4}"%MON,r"\d{1,2} (?:%s)"%MON,r"(?:%s) \d{4}"%MON,r"\d{4}-\d{2}-\d{2}",r"\d{1,2}:\d{2}"]
names=sorted([x for x in imp if len(x)>=3],key=len,reverse=True)
def gen(s):
    t=s
    for d in DATE: t=re.sub(d,"\x00",t)
    for nm in names:
        if nm in t and nm not in static: t=t.replace(nm,"\x00")
    t=re.sub(r"(?<![\w])[-+]?\d+(?:[.,]\d+)*(?:%|)?(?![\w])","\x00",t)
    k=0;out=""
    for ch in t:
        if ch=="\x00": out+="{%d}"%k;k+=1
        else: out+=ch
    return out
keys={}
for s in seen:
    if s in imp and s not in static: continue
    if re.search(r"[\u0600-\u06FF\u4e00-\u9fff]",s) and not re.search(r"[A-Za-z]{3}",re.sub(r"[\u0600-\u06FF\u4e00-\u9fff]","",s)): continue
    g=gen(s)
    lit=re.sub(r"\{\d+\}","",g)
    if not re.search(r"[A-Za-z]{2}",lit): continue
    if re.fullmatch(r"(?:Activity|Package|Preparation step|Execution step) .*",s): continue
    keys.setdefault(g,{"ex":s,"src":"run"})
for s,f in S.items():
    if s not in keys: keys[s]={"ex":"","src":"code:"+",".join(f)}
# drop junk
def junk(k):
    if re.search(r"\[data-|^[.#\w-]+\[|AND\(|\$[A-Z]|^[a-z-]+:[a-z]|\bfont\b-|px\b|rgba?\(|^Century Gothic$|^Calibri$|^Inter$",k): return True
    if re.fullmatch(r"[a-z0-9_ \-/().%#°]+",k) and len(k.split())<=3 and "{" not in k: return True   # lowercase keyword lists
    return False
keys={k:v for k,v in keys.items() if not junk(k)}
json.dump(keys,open("keys.json","w"),ensure_ascii=False,indent=0)
print(len(keys), sum(1 for v in keys.values() if v["src"]=="run"))
import random;random.seed(3)
for k in random.sample(list(keys),40): print(repr(k))
