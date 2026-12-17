"""Offline synthetic reference checks, not product/application or MCP tests."""
from copy import deepcopy
from datetime import datetime, timedelta
from pathlib import Path
import json
import unittest

FIXTURE = Path(__file__).resolve().parents[1] / "templates" / "demo_scenario.json"
def ts(v): return datetime.fromisoformat(v.replace("Z","+00:00"))
def conjunction(states):
    return "FAIL" if "FAIL" in states else "UNKNOWN" if "UNKNOWN" in states else "PASS"
def known_bool(value):
    return "UNKNOWN" if value is None else ("PASS" if value is True else "FAIL")
def classify(s, c, now=None):
    now = now or ts(s["clock"])
    if now >= ts(s["eventExpiry"]): return "UNKNOWN", None
    shared = [known_bool(c.get("slotKnown")),known_bool(c.get("dietKnown")),known_bool(c.get("mealAdequate"))]
    cap = c.get("capacity")
    shared.append("UNKNOWN" if cap is None else "PASS" if cap >= len(s["members"]) else "FAIL")
    shared.append("PASS" if c.get("validUntil") and ts(c["validUntil"]) > now else "UNKNOWN")
    amounts = [c.get(k) for k in ("mealPaise","taxPaise","mandatoryPaise","bookingPaise","travelPaise")]
    if any(x is not None and (type(x) is not int or x<0) for x in amounts): return "FAIL", None
    total = sum(amounts) if all(x is not None for x in amounts) else None
    if c.get("bookingPaise") not in (None,0): shared.append("UNKNOWN") # paid excluded
    start = ts(c["startAt"])
    for m0 in s["members"]:
        m = dict(s["memberDefaults"], **m0)
        states = [known_bool(m.get("permitted"))]
        states.append("UNKNOWN" if total is None or m.get("capPaise") is None else "PASS" if total<=m["capPaise"] else "FAIL")
        mins = [c.get("durationMin"), c.get("returnUpperMin"), c.get("bufferMin"), m.get("outboundUpperMin")]
        if any(n is None for n in mins): states.append("UNKNOWN")
        elif any(type(n) is not int or n<0 for n in mins): states.append("FAIL")
        else:
            back = start + timedelta(minutes=sum(mins[:3]))
            depart = start - timedelta(minutes=mins[3])
            states.append("PASS" if depart>=ts(m["earliest"]) and back<=ts(m["latest"]) else "FAIL")
        shared.extend(states)
    return conjunction(shared), total
def rank(s):
    orig = s["original"]
    eligible = [c for c in s["candidates"] if classify(s,c)[0]=="PASS"]
    return sorted(eligible,key=lambda c:(c["venueId"]!=orig["venueId"],
        abs((ts(c["startAt"])-ts(orig["startAt"])).total_seconds()), c["venueId"]))[:3]
def fixture(): return json.loads(FIXTURE.read_text())

class ReferenceTests(unittest.TestCase):
    def setUp(self): self.s=fixture();self.a=self.s["candidates"][1]
    def test_original_fails(self): self.assertEqual(classify(self.s,self.s["candidates"][0])[0],"FAIL")
    def test_a_passes(self): self.assertEqual(classify(self.s,self.a),("PASS",23900))
    def test_minimal_change(self): self.assertEqual(rank(self.s)[0]["venueId"],"a")
    def test_repair(self):
        self.a["mealPaise"]=25900
        self.assertEqual(rank(self.s)[0]["venueId"],"b")
    def test_missing_tax(self):
        self.a["taxPaise"]=None
        self.assertEqual(classify(self.s,self.a)[0],"UNKNOWN")
    def test_capacity_unknown(self):
        self.a["capacity"]=None
        self.assertEqual(classify(self.s,self.a)[0],"UNKNOWN")
    def test_too_few_seats(self):
        self.a["capacity"]=5
        self.assertEqual(classify(self.s,self.a)[0],"FAIL")
    def test_boundary(self):
        self.s["members"][0]["capPaise"]=23900
        self.assertEqual(classify(self.s,self.a)[0],"PASS")
    def test_one_paise_over(self):
        self.s["members"][0]["capPaise"]=23899
        self.assertEqual(classify(self.s,self.a)[0],"FAIL")
    def test_return_boundary(self):
        self.s["memberDefaults"]["latest"]="2026-12-19T09:15:00Z"
        self.assertEqual(classify(self.s,self.a)[0],"PASS")
    def test_return_late(self):
        self.s["memberDefaults"]["latest"]="2026-12-19T09:14:00Z"
        self.assertEqual(classify(self.s,self.a)[0],"FAIL")
    def test_no_permission(self):
        self.s["members"][0]["permitted"]=False
        self.assertEqual(classify(self.s,self.a)[0],"FAIL")
    def test_diet_unknown(self):
        self.a["dietKnown"]=None
        self.assertEqual(classify(self.s,self.a)[0],"UNKNOWN")
    def test_expiry(self):
        self.a["validUntil"]=self.s["clock"]
        self.assertEqual(classify(self.s,self.a)[0],"UNKNOWN")
    def test_no_plan(self):
        self.s["members"][0]["capPaise"]=100
        self.assertEqual(rank(self.s),[])
    def test_paid_excluded(self):
        self.a["bookingPaise"]=100
        self.assertEqual(classify(self.s,self.a)[0],"UNKNOWN")
    def test_negative_rejected(self):
        self.a["taxPaise"]=-1
        self.assertEqual(classify(self.s,self.a)[0],"FAIL")
    def test_roster_order_invariant(self):
        original = rank(self.s)
        self.s["members"].reverse()
        self.assertEqual(rank(self.s),original)
if __name__=="__main__": unittest.main(verbosity=2)
