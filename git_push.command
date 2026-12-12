#!/bin/bash
# Commits this folder and pushes it to github.com/vijaysahu12/little_painter (branch main). Log: git_push.log
cd "$(dirname "$0")"
{
echo "== start $(date)"
[ -d .git ] || git init -b main
git remote get-url origin >/dev/null 2>&1 || git remote add origin https://github.com/vijaysahu12/little_painter.git
git remote -v
git config user.name; git config user.email
echo "== remote branches"; GIT_TERMINAL_PROMPT=0 git ls-remote --heads origin
git add -A
MSG_FILE=.commit_msg; [ -f "$MSG_FILE" ] && set -- "$(cat $MSG_FILE)"
echo "== staged files"; git status --short
git commit -m "${1:-Update Little Painter}"
if GIT_TERMINAL_PROMPT=0 git ls-remote --heads origin | grep -q "refs/heads/main"; then
  GIT_TERMINAL_PROMPT=0 git pull origin main --allow-unrelated-histories --no-rebase --no-edit
fi
GIT_TERMINAL_PROMPT=0 git push -u origin main
echo "PUSH_EXIT=$?"
git log --oneline | head -5
echo "== done $(date)"
} > git_push.log 2>&1
