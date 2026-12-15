#!/bin/bash
cd "$(dirname "$0")"
{
echo "== $(date)"
python3 - <<'PY'
import sys; sys.path.insert(0,'.appstore'); from asc import call
A='6846786761'
notes=open('.appstore/review_notes.txt').read().strip()
s,v=call('GET',f'/v1/apps/{A}/appStoreVersions?fields[appStoreVersions]=versionString,appStoreState')
print('VERSIONS',s,[(x['id'],x['attributes']) for x in v.get('data',[])])
vid=v['data'][0]['id']
s,d=call('GET',f'/v1/appStoreVersions/{vid}/appStoreReviewDetail')
print('DETAIL_GET',s)
did=d['data']['id']; print('old notes len',len(d['data']['attributes'].get('notes') or ''))
s,r=call('PATCH',f'/v1/appStoreReviewDetails/{did}',{'data':{'type':'appStoreReviewDetails','id':did,'attributes':{'notes':notes}}})
print('PATCH',s, r if s>=300 else 'ok, new len %d'%len(r['data']['attributes']['notes']))
PY
echo "== notes done =="
} > review_notes.log 2>&1
