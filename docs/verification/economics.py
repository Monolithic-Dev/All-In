"""Reproduce hypothetical economics with Decimal; no actual commercial data."""
from decimal import Decimal as D
from pathlib import Path
import csv
p=Path(__file__).resolve().parents[1]/"templates"/"economic_inputs.csv"
expected={"low":(-1766,4,-4800),"base":(715,45.5,61600),"high":(8625,125,212500),"passday_comparator":(183,31.5,47250)}
with p.open() as f:
    for row in csv.DictReader(f):
        N,a,p0,p1,G0,G1,r0,r1,c,k,F=[D(row[k]) for k in ("N","a","p0","p1","G0","G1","r0","r1","c","k","F")]
        delta=N*a*(p1*G1*r1-p0*G0*r0-c-p1*k)-F
        occasions=N*a*(p1-p0)
        gov=N*a*(p1*G1-p0*G0)
        assert (delta,occasions,gov)==tuple(D(str(x)) for x in expected[row["scenario"]])
        den=G1*r1-k
        be=(p0*G0*r0+c+F/(N*a))/den if den>0 and N*a>0 else None
        print(f'{row["scenario"]}: contribution={delta:.2f}, completions={occasions:.2f}, GOV={gov:.2f}, break-even={be:.4f}')
print("4 hypothetical arithmetic checks passed; no measured economics.")
