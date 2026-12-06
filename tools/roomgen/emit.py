import json, sys
def emit(var, rooms, path):
    out = ["import type { RoomDef } from '../room';", "", f"export const {var}: RoomDef[] = ["]
    for r in rooms:
        rows = r['rows']
        W = r.get('w',1)*30
        for i,l in enumerate(rows):
            if len(l)!=W: print('BAD', r['id'], i, len(l), file=sys.stderr)
        if len(rows)!=r.get('h',1)*17: print('BADH', r['id'], len(rows), file=sys.stderr)
        out.append("  {")
        r.setdefault('w',1); r.setdefault('h',1)
        for k in ['id','zone','name','x','y','w','h','dark','indoor','music','boss','wind','note']:
            if k in r:
                v=r[k]
                if k in ('w','h') and v==1 and False: pass
                out.append(f"    {k}: {json.dumps(v, ensure_ascii=False).replace(chr(34), chr(39)) if isinstance(v,str) else ('true' if v is True else v)},")
        out.append("    rows: [")
        for l in rows: out.append(f"      '{l}',")
        out.append("    ],")
        if r.get('ents'):
            out.append("    ents: [")
            for e in r['ents']:
                parts=[]
                for k,v in e.items():
                    if isinstance(v,str): parts.append(f"{k}: '{v}'")
                    elif v is True: parts.append(f"{k}: true")
                    elif isinstance(v,list): parts.append(f"{k}: {json.dumps(v, ensure_ascii=False)}")
                    else: parts.append(f"{k}: {v}")
                out.append("      { " + ", ".join(parts) + " },")
            out.append("    ],")
        if r.get('legend'):
            out.append("    legend: {")
            for ch,e in r['legend'].items():
                parts=[]
                for k,v in e.items():
                    parts.append(f"{k}: '{v}'" if isinstance(v,str) else f"{k}: {v}")
                out.append(f"      '{ch}': {{ " + ", ".join(parts) + " },")
            out.append("    },")
        out.append("  },")
    out.append("];")
    open(path,'w',encoding='utf8',newline='\n').write("\n".join(out)+"\n")
