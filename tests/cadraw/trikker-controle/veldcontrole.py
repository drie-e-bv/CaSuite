import sys,re,os,xml.etree.ElementTree as ET
# gebruik: python3 veldcontrole.py schema.txt bestand1.trik ...
SCHEMA=sys.argv.pop(1)
s=open(SCHEMA,encoding='utf-8',errors='replace').read().split('\n')
cls={};base={};enums={};cur=None
for l in s:
  m=re.match(r'CLASS Bluebits\.Trikker\.Model\.(\w+) : ([\w.]+)',l)
  if m: cur=m.group(1);cls[cur]={};base[cur]=m.group(2).split('.')[-1];continue
  m=re.match(r'ENUM Bluebits\.Trikker\.Model\.(\w+): (.*)',l)
  if m:
    vals=set()
    for v in m.group(2).split(): vals.add(v.split('=',1)[1] if '=' in v else v)
    enums[m.group(1)]=vals;cur=None;continue
  if l.startswith('CLASS') or l.startswith('ENUM'): cur=None;continue
  m=re.match(r'\s+@(\w+)\(([^)]*)\):(\S+)',l)
  if m and cur: cls[cur][m.group(2) or m.group(1)]=m.group(3)
def props(c):
  d={}
  while c in cls: d={**cls[c],**d}; c=base.get(c)
  return d
nodes={c for c in cls if 'Node' in (lambda c: [c:=base.get(c) for _ in range(6)])(c) or c=='Node'}
err={}
def chk(f):
  for e in ET.parse(f).iter():
    t=e.tag
    if t not in cls: continue
    P=props(t)
    for k,v in e.attrib.items():
      if k.startswith('{'): continue
      if k not in P: err.setdefault(('ONBEKEND VELD',t,k,v[:30]),0); continue
      ty=P[k]
      bad=False
      if ty in enums: bad=v not in enums[ty]
      elif ty in('Int32','Int64'): bad=not re.fullmatch(r'-?\d+',v)
      elif ty in('Single','Double','Decimal'): bad=not re.fullmatch(r'-?\d+(\.\d+)?([eE][-+]?\d+)?',v)
      if bad: err[('FOUTE WAARDE',t,k,v[:30]+'  ('+ty+(': '+' '.join(sorted(enums[ty]))[:150] if ty in enums else '')+')')]=1
for f in sys.argv[1:]:
  err.clear(); chk(f); print('==',f.split('/')[-1],len(err))
  for x in sorted(err): print('  ',*x)
