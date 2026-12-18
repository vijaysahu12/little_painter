#!/bin/bash
cd "$(dirname "$0")"
{
python3 - <<'PY'
import sys,json; sys.path.insert(0,'.appstore')
from asc import call
A='6846786761'; V='3.0'
s,v=call('GET',f'/v1/apps/{A}/appStoreVersions?limit=10&fields[appStoreVersions]=versionString,appStoreState')
vers={x['attributes']['versionString']:x['id'] for x in v.get('data',[])}
new=vers[V]; old=vers.get('2.7')
s,b=call('GET',f'/v1/builds?filter[app]={A}&filter[version]=12&limit=1')
bid=b['data'][0]['id']; print('BUILD 12',bid)
s,r=call('PATCH',f'/v1/appStoreVersions/{new}/relationships/build',{'data':{'type':'builds','id':bid}})
print('ATTACH_BUILD',s, '' if s<300 else r)
# copy the contact details from the version that is live, and put in the new notes
notes=open('.appstore/review_notes.txt',encoding='utf-8').read().strip()
contact={}
if old:
    s,d=call('GET',f'/v1/appStoreVersions/{old}/appStoreReviewDetail')
    if s<300 and d.get('data'):
        a=d['data']['attributes']
        for k in ('contactFirstName','contactLastName','contactPhone','contactEmail','demoAccountRequired'):
            if a.get(k) is not None: contact[k]=a[k]
        print('CONTACT_COPIED',[k for k in contact])
s,d=call('GET',f'/v1/appStoreVersions/{new}/appStoreReviewDetail')
attrs=dict(contact); attrs['notes']=notes
if s<300 and d.get('data'):
    did=d['data']['id']
    s2,r2=call('PATCH',f'/v1/appStoreReviewDetails/{did}',{'data':{'type':'appStoreReviewDetails','id':did,'attributes':attrs}})
    print('REVIEW_DETAIL_PATCH',s2,'' if s2<300 else r2)
else:
    s2,r2=call('POST','/v1/appStoreReviewDetails',{'data':{'type':'appStoreReviewDetails','attributes':attrs,
        'relationships':{'appStoreVersion':{'data':{'type':'appStoreVersions','id':new}}}}})
    print('REVIEW_DETAIL_CREATE',s2,'' if s2<300 else r2)
s,v2=call('GET',f'/v1/appStoreVersions/{new}?include=build&fields[appStoreVersions]=versionString,appStoreState')
print('VERSION_NOW',s,v2.get('data',{}).get('attributes'),[x['id'] for x in v2.get('included',[])])
PY
echo "== done $(date) =="
} > asc_attach.log 2>&1
