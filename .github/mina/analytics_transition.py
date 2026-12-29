"""One exact forward-only transition; preserve all ordinary publication contracts."""
from hashlib import sha256
from risk import tree,read,git

ORIGIN='8dd18487337d7bf9f29e962c19a1e52055861780'
ORIGIN_TREE='bde791e320cc193b312ffcd37b51e672afe41518'
CORE='.github/mina/check.py'
OLD_CORE='ee8d97977b992ed850ed6a3875ff9722d5f177ec'
NEW_CORE='c534940c17a54d4bb636fda1da37f1cd9df620ed'
MODULE=".github/mina/analytics_transition.py"
GUARD={CORE,MODULE}
SOURCE={'mina-measure.js': ('429351037c9c2803d6d06d27c0c4f10e135ef3dd', 'd20ac91ccf2feebfc59416e61d50c42a3f9c95a1'), 'tests/mina-measure.test.js': (None, '286308640324b6d96c2048ebafd9bbfdfcba0bad')}
HASHES={'mina-measure.js': ('c99c7827f89220abb23bad53d1bdc13d4ccd3e6de014d51d797ab90c0155bd1e', '083ee596039d17f388c3e68686f33081e9a89c0dd4016ff3599de6d34d6cb810'), 'tests/mina-measure.test.js': (None, 'f71265c82142026a3dd4883c0178997f4fa08924781764a38507d3362948463a')}


def delta(a,b):
    return {p for p in a.keys()|b.keys() if a.get(p)!=b.get(p)}

def check(origin,before,after,level):
    assert level==4,'Consent transition requires L4'
    assert delta(origin,before)==GUARD,'Base is not the independently installed guard-only change'
    assert origin.get(CORE)==('100644',OLD_CORE) and before.get(CORE)==('100644',NEW_CORE),'Wrong guard revision'
    assert MODULE not in origin and before.get(MODULE,(None,None))[0]=='100644','Guard module must already exist'
    assert delta(before,after)==set(SOURCE),'Unexpected delta or guard modification'
    for p,(old,new) in SOURCE.items():
        was=('100644',old) if old else None
        assert before.get(p)==origin.get(p)==was,p
        assert after.get(p)==('100644',new),p
        assert old!=new,p

def authorize(base,level):
    assert git('rev-parse',ORIGIN+'^{tree}').decode().strip()==ORIGIN_TREE
    git('merge-base','--is-ancestor',ORIGIN,base)
    check(tree(ORIGIN),tree(base),tree('HEAD'),level)
    for p,(old,new) in HASHES.items():
        if old is not None:assert sha256(read(base,p)).hexdigest()==old,p
        assert sha256(read('HEAD',p)).hexdigest()==new,p
    print('Authorized exact pre-reviewed forward consent transition')
    return frozenset(SOURCE)


def selftest():
    origin={p:('100644',old) for p,(old,new) in SOURCE.items() if old}
    origin.update({CORE:('100644',OLD_CORE),'preserved':('100644','original')})
    before={**origin,CORE:('100644',NEW_CORE),MODULE:('100644','installed')}
    after={**before,**{p:('100644',new) for p,(old,new) in SOURCE.items()}}
    check(origin,before,after,4)
    p=next(iter(SOURCE)); new=SOURCE[p][1]
    checks=[
        lambda:check(origin,before,after,3),
        lambda:check(origin,origin,after,4),
        lambda:check(origin,before,{**after,'extra':('100644','other')},4),
        lambda:check(origin,before,{k:v for k,v in after.items() if k!=p},4),
        lambda:check(origin,before,{**after,p:('100644','tampered')},4),
        lambda:check(origin,{**before,p:('100644','tampered')},after,4),
        lambda:check(origin,before,{**after,MODULE:('100644','changed')},4),
        lambda:check(origin,before,{**after,p:('100755',new)},4),
        lambda:check(origin,after,before,4),
        lambda:check(origin,{**before,'preserved':('100644','modified')},after,4),
        lambda:check(origin,{**before,CORE:('100644','unreviewed')},after,4),
        lambda:check(origin,{k:v for k,v in before.items() if k!=MODULE},after,4),
    ]
    for f in checks:
        try:f()
        except AssertionError:pass
        else:raise RuntimeError('Unsafe transition was accepted')
    print('One-shot transition: 12 injected invalid revisions rejected')

if __name__=='__main__':
    selftest()
