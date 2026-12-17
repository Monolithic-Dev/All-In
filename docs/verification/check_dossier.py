"""Structural/design checks only, no actual Next.js/PostgreSQL/MCP runtime."""
import json,re,sys
from pathlib import Path
from jsonschema import Draft202012Validator,FormatChecker
root=Path(__file__).resolve().parent.parent
x=json.loads((root/'contracts/openapi.json').read_text())
schemas=x['components']['schemas']
ops=[(path,method,o) for path,ps in x['paths'].items() for method,o in ps.items()]
assert len(ops)==26 and len(set(o['operationId'] for _,_,o in ops))==26
assert len(schemas)==34
for name,s in schemas.items():
    Draft202012Validator.check_schema(s)
def walk(s):
    if isinstance(s,dict):
        if '$ref' in s: assert s['$ref'].split('/')[-1] in schemas,s
        for v in s.values():walk(v)
    elif isinstance(s,list):
        for v in s:walk(v)
walk(x)
for path,method,o in ops:
    assert o['responses'] and o['x-allin-role']
    if o['x-allin-role'] not in ('BOOTSTRAP','OPERATOR') and method!='get':
        assert any(p['name']=='X-CSRF-Token' and p['required'] for p in o['parameters'])
    if '204' in o['responses']: assert 'content' not in o['responses']['204']
    assert 'book_table' not in path and 'payment' not in path
u="123e4567-e89b-12d3-a456-426614174000"
sample={"title":"Saturday lunch","areaLabel":"Fictional area","targetSize":6,"startAt":"2026-12-19T07:00:00Z","approvedContext":True,"adultConsent":True,"mode":"FIXTURE"}
v=Draft202012Validator(schemas['Create'],format_checker=FormatChecker())
assert v.is_valid(sample) and not v.is_valid({**sample,"adultConsent":False}) and not v.is_valid({**sample,"mode":"LIVE"}) and not v.is_valid({**sample,"memberId":u})
ss=Draft202012Validator(schemas['Shared'],format_checker=FormatChecker())
shared={"occasionId":u,"rev":1,"state":"COLLECTING","mode":"FIXTURE","rosterSize":1,"expiresAt":"2026-12-19T09:00:00Z","title":"Saturday lunch","areaLabel":"Fictional area","targetSize":6,"startAt":"2026-12-19T07:00:00Z","originalLabel":None,"originalStart":None}
assert ss.is_valid(shared) and not ss.is_valid({**shared,"budgetPaise":25000}) and not ss.is_valid({**shared,"approvalCount":1})
assert len(list((root/'build_runbooks').glob('PHASE_*_DETAILED.md')))==8
links=re.findall(r'\]\(([^)]+)\)',(root/'00_START_HERE.md').read_text())
assert all((root/l).exists() for l in links)
sql=(root/'contracts/schema_reference.sql').read_text()
tables=re.findall(r'CREATE TABLE (\w+)',sql)
assert len(tables)==13 and len(set(tables))==13
test_ids=set(re.findall(r'\| (T\d+) \|',(root/'docs/21_TEST_CASES_AND_RELEASE_EVIDENCE.md').read_text()))
assert len(test_ids)==50
print(f"PASS: {len(ops)} unique operations, {len(schemas)} component schemas, refs and auth write headers; sample strictness")
print(f"PASS: {len(tables)} SQL table names checked structurally (not executed), 50 test IDs, 8 new runbooks, {len(links)} start links")
if len(sys.argv)>1:
    orig=Path(sys.argv[1])
    files=[p for p in orig.rglob('*') if p.is_file()]
    assert all((root/p.relative_to(orig)).read_bytes()==p.read_bytes() for p in files)
    print(f"PASS: all {len(files)} original files preserved byte-for-byte")
print("LIMITATION: not an OpenAPI full conformance check, not a database migration or product test, no real MCP access.")
