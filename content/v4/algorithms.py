"""Extract literal test contracts. Never import, compile or execute external examples."""
import builtins, ast, pathlib, re, json, zipfile, collections, textwrap
root=pathlib.Path('.cache/p103')
allowed=set('strings sorts algorithms graph graphs dynamic_programming data_structures conversions bit_manipulation matrix backtracking searches greedy_methods divide_and_conquer maths physics electronics boolean morse_code'.split())
def supported(name):
    return not re.search('cipher|crypto|hash|ecc|discrete_log|prime|factoriz|fermat|miller|rsa|elliptic|modular|quadratic_residue|diophant|euclidean_algorithm|random|monte_carlo|web|network|chemical|genetic|neural|encrypt|password|primality|factorisation',name,re.I)
def archive(lang,commit):
    z=zipfile.ZipFile(root/(lang+".zip"))
    if z.comment.decode()!=commit: raise ValueError(lang)
    return z
z=archive('Python','9059f70e80e3be3c987b9e7c20d63f5053b0d440')
rows=[]
def add(lang,path,topic,fn,code,desc,cases):
    code=code.strip()
    if re.search(r'(?i)mod_|_mod|moles|molarity|formula|area_rectangle|area_square|endian.*(?:32|64)|triplets_with_0_sum_two|test_|modulo',fn) or fn in ['int_to_bytes_big','bisect_right','get_1s_count','heaps','max','min','getAliquotSum','nextHigherPowerOfTwo','indexOfRightMostSetBit','clearLowestSetBit','getAbsValue','bubble_sort_recursive','distance']:return
    if any(row[3].lower()==fn.lower() for row in rows): return
    if lang=='Python':
        tree=ast.parse(code)
        if any(isinstance(x,ast.Import|ast.ImportFrom) for x in ast.walk(tree)):return
        known={n.id for n in ast.walk(tree) if isinstance(n,ast.Name) and isinstance(n.ctx,ast.Store)}|{n.arg for n in ast.walk(tree) if isinstance(n,ast.arg)}|{fn}|set(dir(builtins))
        if any(isinstance(n,ast.Name) and n.id not in known for n in ast.walk(tree)):return
    if lang=='Java':
        if set(re.findall(r'(?<![.\w])(\w+)\(',code))-{fn,'if','for','while','switch','StringBuilder','HashSet','HashMap'}:return
        if re.search(r'\b[A-Z_]{3,}\b',code):return
    if not 45<len(code)<1220 or not 18<len(desc)<470 or re.search(r'(?i)http|>>>|\[source|@param|see below|example:|copyright|license|\.com\b|<script|author|@return|leetcode|hackerrank',desc+code):return
    if len(cases)<2 or not supported(fn):return
    selected=sorted(cases,key=lambda c:len(c[0]))
    call,ans=selected[len(selected)//2]
    compare=next((c for c in selected if c[1]!=ans),None)
    if not compare:return
    if any(len(x)>114 for x in [call,ans,*compare]):return
    opts=list(dict.fromkeys(v for _,v in selected if v.lower()!=ans.lower() and len(v)<95))
    if re.fullmatch('-?[0-9]{1,8}',ans):
        n=int(ans)
        for candidate in [n-1,n+1,2*n,n+2]:
            if str(candidate) not in opts and candidate!=n and (candidate>=0 or n<0):opts.append(str(candidate))
    if len(opts)<2 or len(set(x.lower() for x in opts[:3]))<len(opts[:3]):return
    choices=[ans]+opts[:3]
    if len({x.lower().strip() for x in choices})!=len(choices):return
    level=int(len(code)>245 or bool(re.search(r'\bwhile\b',code)))+int(len(code)>640 or code.count('for ')>=2)
    desc=' '.join(desc.split())
    if not desc.endswith(('.','!','?')):desc+='.'
    rows.append([lang,path,topic,fn,level,code,call,ans,choices,desc,compare])
for name in sorted(z.namelist()):
    if not name.endswith('.py') or name.split('/')[1] not in allowed or not supported(name):continue
    text=z.read(name).decode().replace('\r','')
    if re.search(r'\b(eval|exec|input|print|requests|sys|open|os|subprocess|socket|pathlib|numpy|scipy)\b',text.split('if __name__')[0]):continue
    try:module=ast.parse(text)
    except SyntaxError:continue
    funcs={f.name for f in module.body if isinstance(f,ast.FunctionDef)}
    for f in module.body:
        if not isinstance(f,ast.FunctionDef) or f.name.startswith('_') or f.decorator_list:continue
        doc=ast.get_docstring(f) or ''
        examples=doc+'\n'+(ast.get_docstring(module) or '')
        desc=re.split(r'>>>|[Ee]xample|:param|[Rr]eferences|[Aa]rgs:|[Rr]eturns:|https?:|:return|\n\n',doc)[0].strip()
        if not desc:continue
        if any(isinstance(c,ast.Name) and c.id in funcs-{f.name} for c in ast.walk(f)):continue
        cases=[]
        for args,value in re.findall(r'>>> '+re.escape(f.name)+r'\(([^\n]{1,110})\)\n([^\n]{1,100})',examples):
            try:
                ast.literal_eval('('+args+',)')
                result=ast.literal_eval(value)
                if isinstance(result,(bool,dict,set,float)) or result is None:continue
                cases.append((f.name+'('+args+')',repr(result)))
            except (ValueError,SyntaxError,TypeError):pass
        if not cases:continue
        f.body=f.body[1:]
        if not f.body:continue
        f.type_params=[]
        f.returns=None
        for arg in f.args.args:arg.annotation=None
        code=ast.unparse(f)
        if re.search(r'(?m)^ +[A-Za-z_0-9]+: ',code) or re.search(r'\b(self|cls|np|typing|doctest)\b',code):continue
        add('Python',name.split('/',1)[1],name.split('/')[1],f.name,code,desc,cases)
def method(text,match):
    start=match.start()
    depth=0
    for pos in range(match.end()-1,len(text)):
        if text[pos]=='{':depth+=1
        elif text[pos]=='}':depth-=1
        if not depth:
            return textwrap.dedent(text[start:pos+1])
    return ''
for lang,commit in [('Java','b10048d32bc47571ad0b5231e71b2d245d90900b')]:
    z=archive(lang,commit)
    for name in sorted(z.namelist()):
        if '/src/main/java/com/thealgorithms/' not in name or not name.endswith('.java') or not supported(name):continue
        topic=name.split('/')[6]
        if topic not in 'maths bitmanipulation strings conversions dynamicprogramming matrix geometry slidingwindow recursion searches prefixsum greedyalgorithms stacks physics scheduling'.split():continue
        test=name.replace('/main/','/test/').replace('.java','Test.java')
        if test not in z.namelist():continue
        text=z.read(name).decode()
        tests=z.read(test).decode()
        classname=name.split('/')[-1][:-5]
        for m in re.finditer(r'(?m)^ +public static (?:int|long|String|char) (\w+)\([^)]*\)\s*\{',text):
            fn=m[1]
            code=method(text,m)
            if not code or re.search('System[.]|throw |new File|Runtime|random',code):continue
            head=text[:m.start()].rstrip()
            if not head.endswith('*/'):continue
            desc=re.split(r'@|<|http|\n\s*\*\s*\n',head.split('/**')[-1].split('*/')[0].strip())[0].replace('*',' ').strip()
            cases=[]
            for value,args in re.findall(r'assertEquals\((-?\d+|".*?"),\s*(?:'+classname+r'\.)?'+fn+r'\(([^;\n]{1,110})\)\);',tests):
                if re.fullmatch(r'[-\d ,]+|".{1,48}"',args):cases.append((fn+'('+args+')',value))
            add('Java',name.split('/com/thealgorithms/')[-1],topic,fn,code,desc,cases)
print(collections.Counter(r[0] for r in rows))
print(collections.Counter(r[2] for r in rows))
pathlib.Path('content/v4/algorithms.jsonl').write_text(''.join(json.dumps(t,ensure_ascii=False,separators=(',',':'))+'\n' for t in rows),encoding='utf8',newline='\n')
