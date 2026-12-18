#!/bin/bash
cd "$(dirname "$0")"
{
python3 - <<'PY'
import sys; sys.path.insert(0,'.appstore')
from asc import call
A='6846786761'
s,v=call('GET',f'/v1/apps/{A}/appStoreVersions?fields[appStoreVersions]=versionString,appStoreState,createdDate&limit=5')
print('VERSIONS',s)
for x in v.get('data',[]): print('  ',x['id'],x['attributes'])
s,b=call('GET',f'/v1/builds?filter[app]={A}&sort=-uploadedDate&limit=5&fields[builds]=version,processingState,uploadedDate,expired')
print('BUILDS',s)
for x in b.get('data',[]): print('  ',x['id'],x['attributes'])
PY
echo "== done $(date) =="
} > asc_status.log 2>&1
