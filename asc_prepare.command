#!/bin/bash
cd "$(dirname "$0")"
{
python3 - <<'PY'
import sys; sys.path.insert(0,'.appstore')
from asc import call
A='6846786761'; V='3.0'
WHATS = ("A warm child's voice now reads everything aloud.\n"
 "Learn: ten class 3 topics in Maths and General Knowledge, told as picture stories.\n"
 "Two new games: Crossword and Detective VJ.\n"
 "Colouring pages redrawn with far more to fill, and a colour guide that names the colours each picture really has.\n"
 "India: fourteen traditional floor and wall designs from thirteen states, from Odia jhoti to Kerala pookalam.\n"
 "Colour by sweeping a finger across the picture, not tap by tap.\n"
 "A calmer, more uniform look all through the app.\n"
 "Parents can rate the app from the Parents' area.")
s,v=call('GET',f'/v1/apps/{A}/appStoreVersions?limit=10&fields[appStoreVersions]=versionString,appStoreState')
vers={x['attributes']['versionString']:x['id'] for x in v.get('data',[])}
print('EXISTING',s,vers)
vid=vers.get(V)
if not vid:
    s,r=call('POST','/v1/appStoreVersions',{'data':{'type':'appStoreVersions','attributes':{
        'platform':'IOS','versionString':V,'releaseType':'AFTER_APPROVAL'},
        'relationships':{'app':{'data':{'type':'apps','id':A}}}}})
    print('CREATE_VERSION',s, r if s>=300 else r['data']['id'])
    vid = r['data']['id'] if s<300 else None
if vid:
    print('VERSION_ID',vid)
    s,l=call('GET',f'/v1/appStoreVersions/{vid}/appStoreVersionLocalizations?limit=20&fields[appStoreVersionLocalizations]=locale,whatsNew')
    print('LOCALES',s,[(x['id'],x['attributes']['locale']) for x in l.get('data',[])])
    for x in l.get('data',[]):
        s2,r2=call('PATCH',f"/v1/appStoreVersionLocalizations/{x['id']}",{'data':{'type':'appStoreVersionLocalizations','id':x['id'],'attributes':{'whatsNew':WHATS}}})
        print('  WHATS_NEW',x['attributes']['locale'],s2, '' if s2<300 else r2)
PY
echo "== done $(date) =="
} > asc_prepare.log 2>&1
