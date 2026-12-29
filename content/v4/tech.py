"""Screen pinned public texts. Never execute source examples or downloaded tests."""
import ast, json, gzip, hashlib, pathlib, re, random, textwrap, collections
out=[]
def source(name,digest):
    raw=pathlib.Path('.cache/p103',name).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=digest: raise ValueError(name)
    return raw
def clean(s):
    return re.sub(r'</?(?:b|i|p|strong|em|code)>','',s.replace(chr(96),'')).strip()
for q in json.loads(source("codeprep.json","91b473418f785fafde57c5f1ed110a012fa6777ad012581dfa5034d1fdcd0a86"))["questions"]:
    if any(w in q['id'] for w in ['-injection','-unhandled','-vh-','-compiler-','-pgvector','-get-no-','-phantom']):continue
    a=q["answer"]
    body=""
    title=q["prompt"]
    if q["type"].startswith("MCQ"):
        choices={o["id"]:o["text"] for o in a["options"]}
        keys=[a["correctOptionId"]] if "correctOptionId" in a else a["correctOptionIds"]
        answers=[choices[k] for k in keys]
        opts=list(choices.values())
    elif q['type']=='TRUE_FALSE':
        opts=['True','False']
        answers=[str(a["value"])]
    elif q['type']=='FIND_THE_BUG' and len(a.get('buggyLines',[]))==1 and 'line' in title.lower():
        body='\n'.join(str(i)+'. '+s for i,s in enumerate(a["code"].splitlines(),1))
        answers=[str(a["buggyLines"][0])]
        opts=[]
    else:continue
    cat={'databases-sql':1,'ai-engineering':4,'system-design':1}.get(q['technology'],2)
    subject={'python':'Python','databases-sql':'DBMS and SQL','ai-engineering':'AI and ML theory','system-design':'Cloud Computing'}.get(q['technology'],'Web Development')
    out.append(['prep',q['id'],cat,subject,q['technologyName'],min(2,(q['difficulty']-1)//2),title,body,opts,answers,q['explanation']])
js=source('js.md','e29b5b485813216c0935a25705653cc859025e4363c80caa569b7b972ead6720').decode()
for block in re.split('^###### ',js,flags=re.M)[1:]:
    header,_,rest=block.partition('\n')
    i=int(header.split('.')[0])
    title=clean(header.split('.',1)[1])
    stem,_,why=rest.partition('<details>')
    match=re.search('#### Answer: ([A-F])\\s*\\n',why)
    if not match:continue
    opts=re.findall('^- ([A-F]): (.+)$',stem,re.M)
    choices={k:clean(v) for k,v in opts}
    if not 3<=len(choices)<=6 or match[1] not in choices or len(set(v.lower() for v in choices.values()))!=len(choices):continue
    code=re.findall(r'~~~(?:javascript|js)?\s*\n(.*?)~~~'.replace('~',chr(96)),stem,re.S)
    if len(code)!=1 or not code[0].strip() or not re.fullmatch(r'\s*',stem.split(chr(96)*3)[0]):continue
    code=code[0].strip()
    reason=clean(why[match.end():].split('</details>')[0])
    if any(b in (reason+code+stem).lower() for b in ['<img','https://','eval(','document.','fetch(','window.','<script','alert(','xmlhttprequest','cookie','this.','use strict','in node','settimeout','setinterval']):continue
    if not 80<len(reason)<1650 or len(code)>950 or re.search(r'\b(?:option|answer) [A-D]\b|[Aa]bove|below',reason):continue
    if not title.endswith('?') or re.search(r'option|answer [A-F]|all of|none of|both [A-D]',str(choices),re.I):continue
    level=2 if any(k in code for k in ['await','Promise','yield','prototype','Symbol','function*']) or len(code)>270 else int(len(code)>85 or len(reason)>520)
    out.append(['js',str(i),2,'Web Development','JavaScript',level,title,code,list(choices.values()),[choices[match[1]]],reason])
# Only read literal arguments and expected values from assert expressions.
for row in gzip.decompress(source("humaneval.gz","b796127e635a67f93fb35c04f4cb03cf06f38c8072ee7cee8833d7bee06979ef")).splitlines():
    p=json.loads(row)
    i=int(p['task_id'].split('/')[1])
    if i in [32,36,38,39,41,49,50,61,67,71,75,77,81,89,94,99,103,106,113,117,118,119,124,127,129,130,131,135,137,139,141,144,148,156,160,162]:continue
    cases=[]
    for a in ast.walk(ast.parse(p["test"])):
        if not isinstance(a,ast.Assert):continue
        v=a.test
        if not isinstance(v,ast.Compare) or len(v.ops)!=1 or not isinstance(v.ops[0],ast.Eq):continue
        if not isinstance(v.left,ast.Call) or not isinstance(v.left.func,ast.Name) or v.left.func.id!="candidate":continue
        try:
            result=ast.literal_eval(v.comparators[0])
            args=[ast.literal_eval(t) for t in v.left.args]
        except (ValueError,TypeError):continue
        if not args or isinstance(result,(dict,set,float,bool)) or len(repr(result))>65 or len(str(args))>100:continue
        cases.append((', '.join(map(repr,args)),repr(result)))
    if len(set(v.lower() for _,v in cases))<4:continue
    program=p['prompt'].rstrip()+'\n'+p['canonical_solution']
    try:func=next(f for f in ast.parse(program).body if isinstance(f,ast.FunctionDef))
    except (StopIteration,SyntaxError):continue
    doc=ast.get_docstring(func) or ''
    desc=re.split(r'>>>|[Ee]xample|[Ff]or instance|\n\s*\w+\(.*\)\s*(?:==|=>|->)',doc)[0].strip()
    if not 25<len(desc)<650 or re.search(r'https?:|[Cc]rypt|[Ee]ncrypt|[Pp]assword|[Hh]ash',program):continue
    code=p['prompt'].split('"""')[0].strip()+'\n'+p['canonical_solution'].rstrip()
    if len(code)>1000 or chr(39)*3 in code or re.search(r'\b(?:import (?:os|sys)|eval|exec|open)\b',code):continue
    x,y=sorted(cases,key=lambda c:len(c[0]))[len(cases)//2]
    sample=next(c for c in cases if c[1]!=y)
    opts=[y]
    for _,v in cases:
        if v.lower() not in [s.lower() for s in opts]:opts.append(v)
        if len(opts)==4:break
    name=p['entry_point']
    level=int(len(code)>155)+int(len(code)>300 or 'while ' in code)
    out.append(['trace',str(i),2,'Python','Function tracing',level,'In Python 3, what does '+name+'('+x+') return?',code,opts,[y],desc+'\nFor comparison, '+name+'('+sample[0]+') returns '+sample[1]+'. For the requested arguments, the result is '+y+'.'])
for t in out:
    if t[8]!=['True','False']:random.Random(t[0]+t[1]).shuffle(t[8])
print(collections.Counter(x[0] for x in out))
pathlib.Path('content/v4/tech.jsonl').write_text(''.join(json.dumps(t,ensure_ascii=False,separators=(',',':'))+'\n' for t in out),encoding='utf8',newline='\n')
