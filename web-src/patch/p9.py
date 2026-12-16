p='app.tsx'
s=open(p).read()
old='''    const basis = (): Basis => {\n      if (s.sky.on && skyFrame) {'''
new='''    (window as unknown as { __skyLook?: unknown }).__skyLook = (az: number, alt: number) => { s.sky.mode = "drag"; s.sky.dragAz = az; s.sky.dragAlt = alt; };\n    (window as unknown as { __setSimMs?: unknown }).__setSimMs = (ms: number) => { s.simMs = ms; };\n\n    const basis = (): Basis => {\n      if (s.sky.on && skyFrame) {'''
assert s.count(old)==1
s=s.replace(old,new)
open(p,'w').write(s)
print("ok")
