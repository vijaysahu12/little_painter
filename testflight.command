#!/bin/bash
cd "$(dirname "$0")"
A=6846786761
{
echo "== $(date)"
python3 - <<'PY'
import sys,json; sys.path.insert(0,'.appstore'); from asc import call
A='6846786761'
s,v=call('GET',f'/v1/apps/{A}/appStoreVersions?fields[appStoreVersions]=versionString,appStoreState'); print('VERSIONS',s,[(x['attributes']['versionString'],x['attributes'].get('appStoreState')) for x in v.get('data',[])])
s,u=call('GET','/v1/users?limit=50'); users=[(x['id'],x['attributes']['username'],x['attributes']['firstName'],x['attributes']['lastName'],x['attributes']['roles']) for x in u.get('data',[])]; print('USERS',s,users)
s,b=call('GET',f'/v1/builds?filter[app]={A}&fields[builds]=version,processingState,usesNonExemptEncryption,expired'); print('BUILDS',s,[(x['id'],x['attributes']) for x in b.get('data',[])])
s,g=call('GET',f'/v1/apps/{A}/betaGroups'); groups=[(x['id'],x['attributes']['name'],x['attributes'].get('isInternalGroup')) for x in g.get('data',[])]; print('GROUPS',s,groups)
gid=next((x[0] for x in groups if x[2]),None)
if not gid:
    s,r=call('POST','/v1/betaGroups',{'data':{'type':'betaGroups','attributes':{'name':'Family testers','isInternalGroup':True,'hasAccessToAllBuilds':True},'relationships':{'app':{'data':{'type':'apps','id':A}}}}})
    print('CREATE_GROUP',s, r if s>=300 else r['data']['id']); gid=r.get('data',{}).get('id') if isinstance(r,dict) else None
for (uid,email,fn,ln,roles) in users:
    s,r=call('POST','/v1/betaTesters',{'data':{'type':'betaTesters','attributes':{'email':email,'firstName':fn,'lastName':ln},'relationships':{'betaGroups':{'data':[{'type':'betaGroups','id':gid}]}}}})
    print('ADD_TESTER',email,s, r if s>=300 else 'ok')
s,t=call('GET',f'/v1/betaGroups/{gid}/betaTesters'); print('GROUP_TESTERS',s,[(x['attributes']['email'],x['attributes'].get('state')) for x in t.get('data',[])])
for x in b.get('data',[]):
    s,d=call('GET',f"/v1/builds/{x['id']}/buildBetaDetail"); print('BETA_DETAIL',s,d.get('data',{}).get('attributes') if isinstance(d,dict) else d)
PY
echo "== testflight done =="
} > testflight.log 2>&1
