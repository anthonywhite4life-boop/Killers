s=open('index.src.html').read()
for k,f in [('/*ART*/','img/art.js'),('/*ENGINE*/','engine.js'),('/*APP*/','app.js')]:
    s=s.replace(k,open(f).read())
s=s.replace('/*SENSEI*/',open('sensei.js').read())
open('killers.html','w').write(s)
print(len(s))
