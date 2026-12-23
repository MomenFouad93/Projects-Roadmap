import re,json,sys,os,html
SRC="/home/claude/projects-roadmap/ai/js"
FILES=[f for f in os.listdir(SRC) if f.endswith(".js") and not f.startswith("i18n")]
def tokenize(s):
    i=0;n=len(s);T=[];prev=None
    while i<n:
        c=s[i]
        if c in " \t\r\n": i+=1;continue
        if s.startswith("//",i):
            j=s.find("\n",i);i=n if j<0 else j;continue
        if s.startswith("/*",i):
            j=s.find("*/",i+2);i=n if j<0 else j+2;continue
        if c in "\"'`":
            q=c;j=i+1;buf=[]
            while j<n and s[j]!=q:
                if s[j]=="\\" and j+1<n:
                    e=s[j+1];buf.append({"n":"\n","t":"\t","u":None}.get(e,e) if e!="u" else chr(int(s[j+2:j+6],16)));j+= 6 if e=="u" else 2;continue
                buf.append(s[j]);j+=1
            T.append(("S","".join(x for x in buf if x is not None)));i=j+1;prev="S";continue
        if c=="/" and prev in (None,"(",",","=",":","[","!","&","|","?","{","}",";","return","+","OP"):
            # regex literal
            j=i+1;cls=False
            while j<n:
                if s[j]=="\\": j+=2;continue
                if s[j]=="[":cls=True
                elif s[j]=="]":cls=False
                elif s[j]=="/" and not cls: break
                elif s[j]=="\n": break
                j+=1
            j+=1
            while j<n and s[j].isalpha(): j+=1
            T.append(("R",s[i:j]));i=j;prev="R";continue
        m=re.match(r"[A-Za-z_$][\w$]*",s[i:])
        if m:
            w=m.group(0);T.append(("I",w));i+=len(w);prev="return" if w=="return" else "I";continue
        m=re.match(r"\d[\d.eE]*",s[i:])
        if m: T.append(("N",m.group(0)));i+=len(m.group(0));prev="N";continue
        m=re.match(r"===|!==|==|!=|<=|>=|&&|\|\||\+\+|--|=>|[-+*/%<>=!&|^~?:.,;()\[\]{}]",s[i:])
        if m:
            o=m.group(0);T.append(("P",o));i+=len(o)
            prev=o if o in "(,=:[!&|?{};+" else ("OP" if o in ("&&","||","===","!==","==","!=","<=",">=","=>","-","*","%","<",">") else ")")
            continue
        i+=1
    return T
STOP={",",";",")","]","}",":","?"}
def chains(T):
    out=[];i=0;n=len(T)
    while i<n:
        if T[i][0]=="S":
            parts=[];j=i;ph=0
            # collect chain: operand (+ operand)*
            while True:
                if j<n and T[j][0]=="S" and (j+1>=n or T[j+1][1] in ("+",)+tuple(STOP) or T[j+1][0]!="P" or T[j+1][1] in ("+",",",";",")","]","}",":","?")):
                    parts.append(("L",T[j][1]));j+=1
                else:
                    # expression operand until top-level + or stop
                    d=0;k=j
                    while k<n:
                        t=T[k]
                        if t[0]=="P" and t[1] in "([{": d+=1
                        elif t[0]=="P" and t[1] in ")]}":
                            if d==0: break
                            d-=1
                        elif d==0 and t[0]=="P" and (t[1] in ("+",",",";",":","?")): break
                        k+=1
                    if k==j: break
                    parts.append(("X",None));j=k
                if j<n and T[j]==("P","+"): j+=1;continue
                break
            if any(p[0]=="L" for p in parts): out.append(parts)
            i=max(j,i+1)
        else: i+=1
    return out
TAG=re.compile(r"<[^>]*>")
def segs(parts):
    # build template with placeholders; split on HTML tags
    s="";k=0
    for p in parts:
        if p[0]=="L": s+=p[1].replace("{","\u0001").replace("}","\u0002")
        else: s+="{%d}"%k;k+=1
    res=[]
    for seg in TAG.split(s):
        seg=html.unescape(seg)
        x=re.sub(r"\s+"," ",seg).strip()
        if not re.search(r"[A-Za-z]{2}",x): continue
        # renumber placeholders
        ids=re.findall(r"\{(\d+)\}",x);mp={}
        for d in ids:
            if d not in mp: mp[d]=str(len(mp))
        x=re.sub(r"\{(\d+)\}",lambda m:"{"+mp[m.group(1)]+"}",x)
        x=x.replace("\u0001","{").replace("\u0002","}")
        res.append(x)
    return res
CODEISH=re.compile(r"^[\w$.\-#\[\]=:\"' >~*+/(),]*$")
def ui(x):
    if len(x)<2 or len(x)>600: return False
    lit=re.sub(r"\{\d+\}","",x)
    if not re.search(r"[A-Za-z]{2}",lit): return False
    if re.search(r"(function\(|=>|\$\(|\.prototype|querySelector|getElement|[{};]\s*$|^[.#][a-z])",lit): return False
    if re.match(r"^[a-z][a-zA-Z0-9]*$",lit.strip()) and "{" not in x: return False  # identifiers: ids, keys, lowercase single words
    if re.match(r"^(https?:|data:|application/|image/|text/|[a-z]+/[a-z])",lit): return False
    if re.match(r"^[a-z\-]+(\s[a-z\-]+)*$",lit) and len(lit.split())<=3 and not re.search(r"\s",lit.strip()) : return False
    if re.search(r"^[\w\-]+(\.[\w\-]+)+$",lit): return False   # file names, props
    if re.match(r"^(?:[a-z]+[A-Z]\w*|[A-Z_]{3,})$",lit): return False
    if re.match(r"^[\w\-]+(\s+[\w\-]+)*$",lit) and re.search(r"(^|\s)(tb|ib|pri|btn|ico|sub|row1|grow|wide|chk|fl|kv|rg)(\s|$)",lit): return False
    return True
allk={}
for f in FILES:
    s=open(os.path.join(SRC,f),encoding="utf8").read()
    for ch in chains(tokenize(s)):
        for x in segs(ch):
            if ui(x): allk.setdefault(x,set()).add(f)
H=open("/home/claude/projects-roadmap/ai/index.html").read()
for x in re.findall(r">([^<>]*[A-Za-z][^<>]*)<",H)+re.findall(r'(?:title|placeholder|aria-label|content)="([^"]*[A-Za-z][^"]*)"',H):
    x=re.sub(r"\s+"," ",html.unescape(x)).strip()
    if ui(x): allk.setdefault(x,set()).add("index.html")
json.dump({k:sorted(v) for k,v in allk.items()},open("/home/claude/i18n/static.json","w"),ensure_ascii=False,indent=0)
print(len(allk))
