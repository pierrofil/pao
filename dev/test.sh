#!/bin/bash
# Lance tous les tests navigateur. Prérequis : pip playwright, Google Chrome dans /usr/bin/google-chrome
cd "$(dirname "$0")" && python3 build.py && mkdir -p shots
curl -sI localhost:8765 | grep -q 200 || { nohup python3 -m http.server 8765 -d dist >/dev/null 2>&1 & sleep 1; }
run(){ timeout 130 python3 tests/$1.py >/tmp/$1.log 2>&1; echo "$1 exit $? $(grep -E '^ERR|waiting for|Error' /tmp/$1.log | grep -v 'ERR.* \[\]' | head -3 | tr '\n' ' ')"; }; export -f run
ls tests | grep '^e2e' | sed 's/\.py//' | xargs -P 3 -I{} bash -c 'run {}' > /tmp/all
grep -v 'exit 0 $' /tmp/all; echo "$(grep -c 'exit 0 $' /tmp/all)/$(ls tests | grep -c '^e2e') tests OK"
