#!/bin/bash
cd "$(dirname "$0")"
VID="$HOME/Downloads/ScreenRecording_12-15-2026 10-11-54_1.mov"
{
echo "== $(date)"
VID="$VID" python3 - <<'PY'
import sys,os,hashlib,urllib.request; sys.path.insert(0,'.appstore'); from asc import call
A='6846786761'; path=os.environ['VID']; size=os.path.getsize(path); name='RainbowChamps_review_recording.mov'
s,v=call('GET',f'/v1/apps/{A}/appStoreVersions'); vid=v['data'][0]['id']
s,d=call('GET',f'/v1/appStoreVersions/{vid}/appStoreReviewDetail'); did=d['data']['id']
s,r=call('POST','/v1/appStoreReviewAttachments',{'data':{'type':'appStoreReviewAttachments','attributes':{'fileName':name,'fileSize':size},'relationships':{'appStoreReviewDetail':{'data':{'type':'appStoreReviewDetails','id':did}}}}})
print('CREATE',s, '' if s<300 else r)
if s>=300: sys.exit(1)
aid=r['data']['id']; ops=r['data']['attributes']['uploadOperations']; print('parts',len(ops))
md5=hashlib.md5()
with open(path,'rb') as f:
    data=f.read()
md5.update(data)
for i,op in enumerate(ops):
    chunk=data[op['offset']:op['offset']+op['length']]
    h={x['name']:x['value'] for x in op.get('requestHeaders',[])}
    req=urllib.request.Request(op['url'],data=chunk,method=op['method'],headers=h)
    with urllib.request.urlopen(req,timeout=300) as resp: 
        if i%5==0 or i==len(ops)-1: print('part',i+1,'/',len(ops),resp.status)
s,r=call('PATCH',f'/v1/appStoreReviewAttachments/{aid}',{'data':{'type':'appStoreReviewAttachments','id':aid,'attributes':{'uploaded':True,'sourceFileChecksum':md5.hexdigest()}}})
print('COMMIT',s, r['data']['attributes'].get('assetDeliveryState') if s<300 else r)
PY
echo "== video done =="
} > review_video.log 2>&1
