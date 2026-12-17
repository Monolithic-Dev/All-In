"""Deterministic internal contract design generator, no external dependencies."""
import json
from pathlib import Path
def obj(props, req=None):
    return dict(type="object",properties=props,required=list(props) if req is None else req,additionalProperties=False)
def ref(n): return {"$ref":f"#/components/schemas/{n}"}
def nullable(s):return {"anyOf":[s,{"type":"null"}]}
def enum(*v): return {"type":"string","enum":v}
def string(n=80):return {"type":"string","minLength":1,"maxLength":n}
def integer(lo,hi):return {"type":"integer","minimum":lo,"maximum":hi}
def array(s,maxn,minn=0,unique=False):return {"type":"array","items":s,"minItems":minn,"maxItems":maxn,**({"uniqueItems":True} if unique else {})}
uuid={"type":"string","format":"uuid"}; dt={"type":"string","format":"date-time"}; boolean={"type":"boolean"}; true={"const":True,"type":"boolean"}
rev=integer(1,9007199254740991); money=integer(0,1000000); duration=integer(0,240)
state=enum("COLLECTING","READY_TO_PLAN","PLAN_PROPOSED","READY_SIM","SIMULATED","NEEDS_EVIDENCE","UNRESOLVED","STALE")
mode=enum("FIXTURE","STAGING","LIVE")
base={"expectedRev":rev}
shared={"title":string(),"areaLabel":string(),"targetSize":integer(2,12),"startAt":dt,"originalLabel":nullable(string()),"originalStart":nullable(dt)}
inp={"budgetPaise":money,"acceptedMealTypes":array(enum("VEGETARIAN","VEGAN","EGG","NON_VEGETARIAN","ANY_COMPLETE"),5,1,True),"restrictions":array(enum("VEGETARIAN_ONLY","VEGAN_ONLY","NO_EGG","NO_NUTS","OTHER_UNVERIFIED"),5,unique=True),"preferredTags":array(enum("SOUTH_INDIAN","NORTH_INDIAN","CHINESE","CONTINENTAL","SNACKS","BEVERAGES","OTHER"),5,unique=True),"windowStart":dt,"windowEnd":dt,"returnBy":nullable(dt),"outboundUpperMin":duration,"returnUpperMin":duration,"transportUpperPaise":money,"permitted":boolean,"confirmed":true}
inreq=[k for k in inp if k!="returnBy"]
s={}
s["Create"]=obj({**shared,"approvedContext":true,"adultConsent":true,"mode":{"const":"FIXTURE"}},["title","areaLabel","targetSize","startAt","approvedContext","adultConsent","mode"])
s["Patch"]=obj({**base,**shared,"approvedContext":true},["expectedRev"])
s["Revision"]=obj(base)
s["PrivateInput"]=obj(inp,inreq)
s["SaveInput"]=obj({**base,**inp},["expectedRev"]+inreq)
s["Shared"]=obj({"occasionId":uuid,"rev":rev,"state":state,"mode":mode,"rosterSize":integer(1,12),"expiresAt":dt,**shared})
s["Me"]=obj({"memberId":uuid,"role":enum("HOST","MEMBER"),"csrf":string(256),"expectedRev":rev,"input":nullable(ref("PrivateInput")),"decision":nullable(enum("ACCEPT","DECLINE"))})
s["Boot"]=obj({"occasionId":uuid,"memberId":uuid,"rev":rev,"csrf":string(256)})
s["Redeem"]=obj({"token":string(128),"adultConsent":true})
s["Invite"]=obj({"inviteId":uuid,"inviteLink":string(256),"expiresAt":dt})
s["Revoked"]=obj({"revoked":true})
s["SaveResult"]=obj({"rev":rev,"input":ref("PrivateInput")})
s["Search"]=obj({**base,"query":string(80),"latitude":{"type":"number","minimum":-90,"maximum":90},"longitude":{"type":"number","minimum":-180,"maximum":180},"page":integer(1,10)},["expectedRev","query","latitude","longitude"])
s["Details"]=obj({**base,"resultId":uuid})
s["Slots"]=obj({**base,"resultId":uuid,"date":{"type":"string","format":"date"}})
s["DiscoveryItem"]=obj({"resultId":uuid,"venueLabel":string(),"roughCostForTwoPaise":nullable(money),"currency":{"const":"INR"},"sourceMode":mode,"expiresAt":dt,"limitations":array(string(180),10)})
s["SearchResult"]=obj({"items":array(ref("DiscoveryItem"),30),"nextPage":nullable(integer(1,10))})
s["DetailsResult"]=obj({"item":ref("DiscoveryItem"),"menuInformation":array(string(180),10)})
s["Slot"]=obj({"startAt":dt,"availability":enum("AVAILABLE","UNKNOWN","UNAVAILABLE"),"terms":enum("FREE_RESERVATION","PAID","UNKNOWN"),"capacityConfirmed":{"const":False}})
s["SlotsResult"]=obj({"resultId":uuid,"sourceMode":mode,"expiresAt":dt,"slots":array(ref("Slot"),210)})
s["BatchRequest"]=obj({**base,"fixtureRefs":array(string(80),210,1,True)})
s["BatchResult"]=obj({"batchId":uuid,"rev":rev,"expiresAt":dt})
s["SolveRequest"]=obj({**base,"batchId":uuid})
s["Candidate"]=obj({"candidateId":uuid,"venueLabel":string(),"startAt":dt,"sourceMode":{"const":"FIXTURE"},"changeLabel":string(120),"validUntil":dt})
s["SolveResult"]=obj({"state":state,"rev":rev,"candidates":array(ref("Candidate"),3)})
s["Propose"]=obj({**base,"candidateId":uuid})
s["ProposalResult"]=obj({"planId":uuid,"rev":rev,"validUntil":dt,"state":state})
s["OwnProposal"]=obj({"planId":uuid,"rev":rev,"mode":{"const":"FIXTURE"},"venueLabel":string(),"startAt":dt,"validUntil":dt,"ownMealLabel":string(),"mealUpperPaise":money,"taxUpperPaise":money,"feeUpperPaise":money,"travelUpperPaise":money,"bookingUpperPaise":{"const":0},"totalUpperPaise":integer(0,5000000),"budgetPaise":money,"currency":{"const":"INR"},"departureAt":dt,"returnUpperAt":dt,"evidenceStatus":{"const":"SYNTHETIC_COMPLETE"},"evidenceLabels":array(string(160),20),"decision":nullable(enum("ACCEPT","DECLINE"))})
s["Decision"]=obj({**base,"decision":enum("ACCEPT","DECLINE")})
s["DecisionResult"]=obj({"state":state,"rev":rev,"decision":enum("ACCEPT","DECLINE")})
s["SimRequest"]=obj({**base,"planId":uuid})
s["Receipt"]=obj({"receiptId":uuid,"reference":{"type":"string","pattern":"^SIM-[A-Za-z0-9-]+$","maxLength":64},"mode":{"const":"FIXTURE"},"simulated":true,"superseded":boolean,"venueLabel":string(),"startAt":dt,"createdAt":dt})
s["Error"]=obj({"error":obj({"code":enum("BAD_REQUEST","AUTH_REQUIRED","ACCESS_DENIED","NOT_FOUND","CONFLICT","STALE_PLAN","IDEMPOTENCY_CONFLICT","EXPIRED","TOO_LARGE","INVALID_INPUT","NEEDS_EVIDENCE","RATE_LIMITED","PROVIDER_UNAVAILABLE","INTERNAL_ERROR"),"message":string(180)}),"requestId":uuid})
s["Health"]=obj({"status":enum("OK","UNAVAILABLE")})
paths={}
def add(method,path,operation,role,req=None,res=None,status=200,own_null=False,extra=None):
    auth=role not in ("BOOTSTRAP","OPERATOR")
    params=[]
    for n in ["id","inviteId","planId"]:
        if "{"+n+"}" in path:params.append({"name":n,"in":"path","required":True,"schema":uuid})
    if auth and method!="get":params.append({"name":"X-CSRF-Token","in":"header","required":True,"schema":string(256)})
    if operation=="simulate":params.append({"name":"Idempotency-Key","in":"header","required":True,"schema":uuid})
    data=nullable(ref(res)) if own_null else ref(res) if res else None
    resp={"description":"Success"}
    if status!=204:resp["content"]={"application/json":{"schema":ref("Health") if role=="OPERATOR" else obj({"data":data,"requestId":uuid})}}
    responses={str(status):resp}
    if extra:
        for k in extra:responses[str(k)]=resp
    for k in (400,401,403,404,409,410,413,422,429,503,500):
        responses[str(k)]={"description":"Safe error envelope","content":{"application/json":{"schema":ref("Error")}}}
        if k==429:responses[str(k)]["headers"]={"Retry-After":{"schema":{"type":"integer","minimum":1}}}
    if role=="OPERATOR":responses["503"]={"description":"Unavailable","content":{"application/json":{"schema":ref("Health")}}}
    o={"operationId":operation,"summary":operation,"x-allin-role":role,"security":[{"cookieAuth":[]} ] if auth else [],"parameters":params,"responses":responses}
    if req:o["requestBody"]={"required":True,"content":{"application/json":{"schema":ref(req)}}}
    if role=="OPERATOR":o["servers"]=[{"url":"/"}]
    paths.setdefault(path,{})[method]=o
p="/occasions/{id}"
add("post","/occasions","create","BOOTSTRAP","Create","Boot",201)
add("post","/invites/redeem","redeem","BOOTSTRAP","Redeem","Boot",201)
add("post",p+"/invites","issueInvite","HOST","Revision","Invite",201)
add("delete",p+"/invites/{inviteId}","revokeInvite","HOST","Revision","Revoked")
add("get",p,"readShared","MEMBER_OR_HOST",res="Shared")
add("get",p+"/me","readOwn","MEMBER_OR_HOST",res="Me")
add("put",p+"/me","updateOwn","MEMBER_OR_HOST","SaveInput","SaveResult")
add("delete",p+"/me","leave","MEMBER_OR_HOST","Revision",status=204)
add("patch",p,"patch","HOST","Patch","Shared")
for action in ("freeze","reopen","repair"):add("post",p+"/"+action,action,"HOST","Revision","Shared")
add("post",p+"/discovery/search","search","HOST","Search","SearchResult")
add("post",p+"/discovery/details","details","HOST","Details","DetailsResult")
add("post",p+"/discovery/slots","slots","HOST","Slots","SlotsResult")
add("post",p+"/evidence/batch","createBatch","HOST","BatchRequest","BatchResult",201)
add("post",p+"/solve","solve","HOST","SolveRequest","SolveResult")
add("post",p+"/proposals","propose","HOST","Propose","ProposalResult",201)
add("get",p+"/proposal/me","readOwnProposal","MEMBER_OR_HOST",res="OwnProposal",own_null=True)
add("post",p+"/proposals/{planId}/decision","decide","MEMBER_OR_HOST","Decision","DecisionResult")
add("post",p+"/sim-receipt","simulate","HOST","SimRequest","Receipt",201,extra=[200])
add("get",p+"/receipt","readReceipt","MEMBER_OR_HOST",res="Receipt",own_null=True)
add("post",p+"/close","close","HOST","Revision",status=204)
add("delete","/session","logout","MEMBER_OR_HOST",status=204)
add("get","/healthz","health","OPERATOR",res="Health")
add("get","/readyz","ready","OPERATOR",res="Health")
out={"openapi":"3.1.0","info":{"title":"AllIn internal API (design baseline, not Swiggy)","version":"2.1.0","description":"Fixture-first internal contract. Service rules, role scopes, Origin/CSRF, revision, TTL and external authorization enforced separately. No real booking."},"servers":[{"url":"/api/v1"}],"paths":paths,"components":{"securitySchemes":{"cookieAuth":{"type":"apiKey","in":"cookie","name":"__Host-allin_session"}},"schemas":s}}
Path(__file__).with_name("openapi.json").write_text(json.dumps(out,indent=2)+"\n")
print(len([m for p in paths.values() for m in p]),"operations;",len(s),"schemas")
