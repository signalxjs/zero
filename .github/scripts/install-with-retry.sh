#!/usr/bin/env bash
# Runs an install command that uses apt with a time limit, and once more when
# it hangs or fails: install-with-retry.sh <limit> <command…>
#
# A hanging apt mirror once held an e2e shard until the job's 30-minute limit
# and cost a PR its place in the merge queue. CI only (Ubuntu runners).
set -uo pipefail

limit=$1
shift

for attempt in 1 2; do
    timeout --kill-after=10s "$limit" "$@" && exit 0
    code=$?
    if [ "$attempt" = 1 ]; then
        echo "::warning::'$*' failed or passed its limit of $limit (exit $code), trying once more"
        # apt runs under sudo, so `timeout` cannot stop it, and a leftover one
        # keeps the package lock the second attempt needs.
        sudo pkill -KILL -x 'apt-get|dpkg' || true
        sudo dpkg --configure -a || true
    fi
done

echo "::error::'$*' failed twice (last exit $code)"
exit "$code"
