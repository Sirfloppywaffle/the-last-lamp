"""Unreleased history notes, one file per PR, so two PRs never clash on the same lines of docs/HISTORY.md.

Each PR adds docs/changes/<topic>.md (its branch name without claude/): one line, a bullet in the shape of
docs/HISTORY.md's entries. They wait there until a release folds them in.

  python tools/changes.py --list   print the notes waiting, newest first
  python tools/changes.py          fold them into HISTORY.md's Unreleased list, newest first, and delete the files

Newest means the latest commit that added the file (a file not yet committed counts as newest).
Windows calls Python "python"; Linux and macOS, "python3".
"""
import os, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'docs', 'changes')
HISTORY = os.path.join(ROOT, 'docs', 'HISTORY.md')
HEAD = '## Unreleased\n'


def added_at(path):
    try:
        out = subprocess.run(['git', 'log', '--diff-filter=A', '--format=%ct', '-1', '--', path],
                             cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return int(out) if out else time.time()
    except OSError:
        return time.time()


def notes():
    files = sorted(f for f in os.listdir(DIR) if f.endswith('.md') and f != 'README.md')
    out = []
    for f in files:
        p = os.path.join(DIR, f)
        with open(p, encoding='utf-8') as fh:
            text = fh.read().strip()
        out.append((added_at(p), f, p, text))
    out.sort(key=lambda n: (-n[0], n[1]))
    return out


def main():
    ns = notes()
    if '--list' in sys.argv:
        for _, f, _, text in ns:
            print(f + ': ' + text)
        if not ns:
            print('no notes waiting in docs/changes/')
        return
    if not ns:
        print('no notes waiting in docs/changes/')
        return
    with open(HISTORY, encoding='utf-8') as fh:
        hist = fh.read()
    i = hist.find(HEAD)
    if i < 0:
        sys.exit('docs/HISTORY.md has no "## Unreleased" heading')
    i += len(HEAD)
    hist = hist[:i] + ''.join(text + '\n' for *_, text in ns) + hist[i:]
    with open(HISTORY, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(hist)
    for _, _, p, _ in ns:
        os.remove(p)
    print(f'folded {len(ns)} note(s) into the Unreleased list of docs/HISTORY.md')


if __name__ == '__main__':
    main()
