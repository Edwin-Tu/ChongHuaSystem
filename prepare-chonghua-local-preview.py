"""Build an isolated Firebase emulator preview. Does not modify production files."""
import argparse
from pathlib import Path
import json

DEMO = 'demo-chonghua-local'
CONFIG = {
    'firestore': {'rules':'firestore.rules'},
    'hosting': {'public':'public','ignore':['firebase.json','**/.*','**/node_modules/**']},
    'emulators': {
        'auth': {'host':'127.0.0.1','port':9199},
        'firestore': {'host':'127.0.0.1','port':9080},
        'hosting': {'host':'127.0.0.1','port':5500},
        'ui': {'enabled':True,'host':'127.0.0.1','port':4400},
        'singleProjectMode': True,
    },
}

def transform(source):
    if 'admin-access-v1' not in source:
        raise ValueError('First install the admin-access update.')
    def replace(old,new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('Incompatible source: '+old[:100])
        source = source.replace(old,new,1)
    replace('collection, runTransaction, query, where } from', 'collection, runTransaction, query, where, connectFirestoreEmulator } from')
    replace('browserSessionPersistence } from', 'browserSessionPersistence, connectAuthEmulator } from')
    old = '''        const response = await fetch('/__/firebase/init.json');
        if (!response.ok) throw new Error('Firebase Hosting configuration unavailable');
        const config = await response.json();
        if (config.projectId !== 'learning-check-in-system' || !config.apiKey || !config.appId) {
          throw new Error('Unexpected Firebase project or incomplete configuration');
        }'''
    replace(old, '''        // Deliberately never fetch the production Hosting configuration.
        if (location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') throw new Error('Local preview must run on loopback');
        const config = {projectId:'demo-chonghua-local', apiKey:'demo-local-key', authDomain:'demo-chonghua-local.firebaseapp.com', appId:'1:123456789:web:local-test'};''')
    replace('        db = getFirestore(app);', "        db = getFirestore(app);\n        connectFirestoreEmulator(db, '127.0.0.1', 9080);")
    replace('          auth = getAuth(app);', "          auth = getAuth(app);\n          connectAuthEmulator(auth, 'http://127.0.0.1:9199');")
    replace('  <!-- Main Content -->', '  <div class="bg-amber-100 border-b border-amber-200 text-amber-700 text-center px-3 py-2 font-semibold text-sm">本機驗證模式・使用模擬帳號及測試資料，不連正式資料庫</div>\n  <!-- Main Content -->')
    # Synthetic roster: keep real names entirely out of the test database.
    start = source.index('    const DEFAULT_ROSTER = [')
    end = source.index('\n', source.index('].flatMap((names, index) => names.map(name => ({ group: GROUPS[index], name })));',start))
    source = source[:start] + '''    const DEFAULT_ROSTER = GROUPS.flatMap((group,index) => [1,2,3].map(number => ({group,name:`測試班員 ${index+1}-${number}`})));''' + source[end:]
    if 'learning-check-in-system' in source:
        raise ValueError('Remaining production-project reference in preview; refusing to create it.')
    return source

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',nargs='?',default=r'C:\WorkPlace\ChongHuaSystem')
    args=p.parse_args()
    root=Path(args.project).resolve()
    source=(root/'public/index.html').read_text(encoding='utf-8-sig')
    rules=(root/'firestore.rules').read_text(encoding='utf-8-sig')
    if 'isApprovedAdmin()' not in rules:
        raise ValueError('First install the new administrator security rules.')
    updated=transform(source)
    target=root/'local-preview'
    if target.exists():
        raise SystemExit('local-preview already exists. Rename it before generating a new preview.')
    (target/'public').mkdir(parents=True)
    (target/'public/index.html').write_text(updated,encoding='utf-8')
    (target/'firestore.rules').write_text(rules,encoding='utf-8')
    (target/'firebase.json').write_text(json.dumps(CONFIG,indent=2)+'\n',encoding='utf-8')
    print('Created isolated local preview:', target)
    print('Run these commands in PowerShell:')
    print(f'cd "{target}"')
    print('firebase emulators:start --only auth,firestore,hosting --project demo-chonghua-local')
    print('Website http://127.0.0.1:5500/ | Emulator UI http://127.0.0.1:4400/')

if __name__ == '__main__':
    main()
