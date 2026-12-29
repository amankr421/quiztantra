"""Offline extraction from pinned GSM8K. No network, dynamic evaluation or ML."""
import re, json, ast, hashlib, operator, collections, pathlib
from fractions import Fraction
raw=pathlib.Path('.cache/p103/math.jsonl').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='17f347dc51477c50d4efb83959dbb7c56297aba886e5544ee2aaed3024813465'
ops={ast.Add:operator.add,ast.Sub:operator.sub,ast.Mult:operator.mul,ast.Div:operator.truediv}
def solve(node):
    if isinstance(node,ast.Constant) and type(node.value) in [int,float]:
        return Fraction(str(node.value))
    if isinstance(node,ast.BinOp) and type(node.op) in ops:
        return ops[type(node.op)](solve(node.left),solve(node.right))
    raise ValueError()
def verify(expr):
    if not re.fullmatch(r'[\d()+*/ .-]{3,90}',expr): raise ValueError()
    return solve(ast.parse(expr.strip(),mode='eval').body)
topics=[
 ('Discounts and percentages',10,r'%|\bpercent'),
 ('Motion and distance',10,r'\b(?:mph|miles|kilometers|kilometres|distance|km)\b'),
 ('Work and rates',10,r'per (?:hour|minute|second)|\b(?:hourly|wage|salary|worker|employees?|paid|earn|job)\b'),
 ('Elapsed time',10,r'\b(?:hours?|minutes?|seconds?|a\.m\.|p\.m\.)\b'),
 ('Budgets and balances',10,r'\b(?:save|saves|savings|budget|account|bank|profit|income|saved|spent|money|left over|dollars?)\b'),
 ('Measurement',5,r'\b(?:inches|yards?|feet|meters?|centimeters?|grams?|pounds?|gallons?|liters?|area|square|cm|lbs|kg)\b'),
 ('Fractional quantities',5,r'half|third|quarter|fraction|[0-9]/[0-9]'),
 ('Comparisons',5,r'\b(?:twice|triple|times|more than|less than|fewer|as many|double)\b'),
 ('Calendars and totals',5,r'\b(?:days?|weeks?|months?|years?)\b'),
 ('Purchases and unit costs',10,r'\$|\bcosts?\b'),
 ('Grouping and distribution',5,r'each|every|equally|groups?|boxes|shared|per '),
 ('Combining quantities',5,r'.')]
groups=collections.defaultdict(list)
identities=set()
count=collections.Counter()
for i,line in enumerate(raw.splitlines(),1):
    row=json.loads(line)
    title=row['question'].strip()
    explanation,answer=row['answer'].split("#### ")
    answer=answer.strip().replace(',','')
    if not (50<len(title)<610 and title.endswith('?') and answer.isdigit() and len(answer)<7): continue
    if re.search(r'(?i)\b(?:kill\w*|death|died|drugs?|pills?|alcohol|wine|beer|guns?|gambl\w*|lottery|bet|cigarettes?|weapons?|bomb\w*|blood|diet|calories|sex|murders?|pregnan\w*|covid|medic\w*|bullets?|shot|shoot\w*|round\w*|approximately|estimate|nearest)\b|https?://',title+explanation): continue
    steps=re.findall('<<([^<>]+)>>',explanation)
    if not 2<=len(steps)<=7 or len(steps)!=len(explanation.strip().splitlines()):continue
    try:
        work=[]
        for step in steps:
            expr,res=step.replace(',','').split('=')
            assert verify(expr)==Fraction(res)
            work.append((expr,res))
        if Fraction(res)!=int(answer):continue
    except (AssertionError,ValueError,ZeroDivisionError,SyntaxError): continue
    if not re.search(r'>>\s*[$€£]?\s*'+answer+r'(?!\d)',explanation.replace(',','').split('<<')[-1]):continue
    cleaned=re.sub('<<[^<>]+>>','',explanation.strip())
    if re.search(r'<<|>>|https?://',cleaned) or len(cleaned)>1100: continue
    topic,category=next((t,c) for t,c,p in topics if re.search(p,title,re.I))
    key=re.sub('[^a-z ]','',title.lower()).strip()
    if key in identities: continue
    identities.add(key)
    level=0 if len(steps)==2 else 1 if len(steps)==3 else 2
    groups[category,topic,level].append([i,title,cleaned,answer,work])
selected=[]
for c,target in [(10,700),(5,600)]:
    for level,ratio in enumerate([.4,.35,.25]):
        choices=[(t,groups[c,t,level]) for t,cat,_ in topics if cat==c]
        for j in range(round(target*ratio)):
            remaining=[(t,g) for t,g in choices if g]
            if not remaining:break
            topic,pool=remaining[j%len(remaining)]
            item=pool.pop(0)
            selected.append([c,topic,level,*item])
            count[c,level]+=1
print(count,len(selected))
pathlib.Path("content/v4/quant.jsonl").write_text("".join(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n' for x in selected),encoding='utf8',newline='\n')
