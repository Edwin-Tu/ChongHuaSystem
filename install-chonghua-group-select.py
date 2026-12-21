"""Add linked group/member selectors to the ChongHuaSystem check-in form."""
import argparse
import shutil
from datetime import datetime
from pathlib import Path

FORM = '''        <!-- Step 1: Group and member (linked-group-member-v1) -->
        <div class="space-y-2">
          <div class="grid grid-cols-2 gap-3">
            <div class="min-w-0 space-y-2">
              <label for="member-group-select" class="block text-sm font-semibold text-ink-900">1. 選擇組別</label>
              <select id="member-group-select" onchange="handleGroupSelect()" class="w-full min-w-0 px-2 sm:px-4 py-3.5 rounded-2xl bg-parchment border border-stone-200 text-ink-900 text-base font-medium focus:outline-none focus:ring-2 focus:ring-sage-600 focus:bg-white transition">
                <option value="">請選擇組別</option>
              </select>
            </div>
            <div class="min-w-0 space-y-2">
              <label for="member-select" class="block text-sm font-semibold text-ink-900">選擇姓名</label>
              <select id="member-select" onchange="handleMemberSelect(this.value)" disabled class="w-full min-w-0 px-2 sm:px-4 py-3.5 rounded-2xl bg-parchment border border-stone-200 text-ink-900 text-base font-medium focus:outline-none focus:ring-2 focus:ring-sage-600 focus:bg-white disabled:opacity-60 transition">
                <option value="">請先選組別</option>
              </select>
            </div>
          </div>
          <span id="member-status-hint" class="text-xs text-sage-700 font-medium hidden">✓ 今日已完成打卡（可更新內容）</span>
        </div>

'''

LOGIC = r'''    function renderMemberDropdown() {
      const groupEl = document.getElementById('member-group-select');
      const memberEl = document.getElementById('member-select');
      const previousGroup = groupEl.value;
      const previousMember = roster.find(r => r.name === memberEl.value);
      groupEl.innerHTML = '<option value="">請選擇組別</option>' + GROUPS.map(group =>
        `<option value="${escapeHtml(group)}">${escapeHtml(group)}</option>`).join('');
      groupEl.value = previousMember?.group || (GROUPS.includes(previousGroup) ? previousGroup : '');
      renderNamesForGroup(previousMember?.name || '');
    }

    function renderNamesForGroup(preferredName = '') {
      const group = document.getElementById('member-group-select').value;
      const memberEl = document.getElementById('member-select');
      const members = GROUPS.includes(group) ? roster.filter(r => r.group === group) : [];
      const placeholder = !group ? '請先選組別' : !members.length ? '本組尚無班員' : '請選擇姓名';
      memberEl.innerHTML = `<option value="">${placeholder}</option>` + members.map(({name}) =>
        `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
      memberEl.disabled = !members.length;
      memberEl.value = members.some(r => r.name === preferredName) ? preferredName : '';
      updateSelectedMemberHint();
      renderBonusForm();
    }

    window.handleGroupSelect = function() {
      // Changing the group always clears the prior selection to prevent misattribution.
      renderNamesForGroup();
    };

'''

def transform(source):
    if 'linked-group-member-v1' in source:
        raise ValueError('Group/member selector is already installed.')
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('Incompatible source: ' + old[:80])
        source = source.replace(old, new, 1)
    def region(start, end, new):
        nonlocal source
        if source.count(start) != 1 or source.count(end) != 1:
            raise ValueError('Source region missing or ambiguous: ' + start)
        a = source.index(start); b = source.index(end, a)
        source = source[:a] + new + source[b:]
    region('        <!-- Step 1: Member Name -->', '        <!-- Step 2: Scripture Selection', FORM)
    region('    function renderMemberDropdown() {', '    function updateSelectedMemberHint() {', LOGIC)
    replace('''      const selectEl = document.getElementById('member-select');
      selectEl.value = name;
      handleMemberSelect();
      switchTab('checkin');''', '''      const member = roster.find(r => r.name === name);
      if (!member) { showToast('班員已不在目前名單，請重新選擇。'); return; }
      document.getElementById('member-group-select').value = member.group;
      renderNamesForGroup(member.name);
      switchTab('checkin');''')
    replace('''        showToast("請先選擇您的班員姓名喔！");
        document.getElementById('member-select').focus();''', '''        const groupEl = document.getElementById('member-group-select');
        const memberEl = document.getElementById('member-select');
        if (!groupEl.value || memberEl.disabled) {
          showToast('請先選擇有班員的組別！');
          groupEl.focus();
        } else {
          showToast('請先選擇您的班員姓名喔！');
          memberEl.focus();
        }''')
    return source

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', nargs='?', default=r'C:\WorkPlace\ChongHuaSystem')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    root = Path(args.project).resolve()
    target = root / 'public' / 'index.html'
    if not (root / 'firebase.json').is_file() or not target.is_file():
        raise SystemExit('Not a ChongHuaSystem project: ' + str(root))
    raw = target.read_bytes()
    updated = transform(raw.decode('utf-8').replace('\r\n', '\n'))
    if b'\r\n' in raw:
        updated = updated.replace('\n', '\r\n')
    if args.check:
        print('Anchor validation passed. No files changed.')
        return
    backup = root / ('index.pre-group-select-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f') + '.bak')
    shutil.copy2(target, backup)
    tmp = target.with_name('index.group-select.tmp')
    tmp.write_bytes(updated.encode('utf-8'))
    tmp.replace(target)
    print('Updated:', target)
    print('Backup:', backup)
    print('Not deployed. No Firestore schema changes.')

if __name__ == '__main__':
    main()
