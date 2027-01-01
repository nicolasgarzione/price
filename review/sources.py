# Opens every source again and looks for the price on the page. Usage: python3 -I review/sources.py
import html,json,os,re,subprocess
from concurrent.futures import ThreadPoolExecutor
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../bank/items.json"); items=json.load(open(P))
def forms(p):
    f=[f"{p:,.2f}",f"{p:,.0f}" if p==int(p) else None,f"{p:.3f}",str(p)]
    for u,w in((1e9,"billion"),(1e6,"million")):
        if p>=u: f.append(f"{p/u:g} {w}"); break
    if p<1: c=f"{p*100:.4g}"; f+=[c+" cents",c+"¢"]
    return [x for x in f if x]
def one(i):
    u=i["sources"][0]["url"]; p=i["price"]
    if "bls.gov" in u: return i["id"],"official data, read through the BLS service"
    r=subprocess.run(["curl","-sL","-m","25","-A","Mozilla/5.0","-w","\n%{http_code}",u],capture_output=True).stdout.decode("utf8","ignore"); b,c=r.rsplit("\n",1)
    t=re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]*>"," ",b)))
    if c!="200": return i["id"],"page did not open: "+c
    return i["id"],"price found" if any(re.search(r"(?<![\d,.])"+re.escape(f)+r"(?!\d|,\d)",t) for f in forms(p)) else "PRICE NOT FOUND"
with ThreadPoolExecutor(8) as ex: res=dict(ex.map(one,items))
for i in items: i["source_check"]=res[i["id"]]
fresh={x["id"]:x for x in json.load(open(P))}   # keep any reviews made meanwhile
for i in items: fresh[i["id"]]["source_check"]=i["source_check"]
json.dump(list(fresh.values()),open(P,"w"),ensure_ascii=False,indent=1)
for k,v in res.items():
    if fresh[k]["status"]=="scheduled" and v not in("price found",) and "official" not in v: print(k,"|",v)
print(sum(v=="price found" for v in res.values()),"found")
