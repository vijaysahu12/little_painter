#!/bin/bash
# Pushes this branch to github.com/vijaysahu12/little_painter. Log: push_branch.log
cd "$(dirname "$0")"
{
echo "== $(date)"
B=$(git branch --show-current)
echo "branch $B"
GIT_TERMINAL_PROMPT=0 git push -u origin "$B" 2>&1
echo "PUSH_EXIT=$?"
git log --oneline -3
echo "== push done =="
} > push_branch.log 2>&1
