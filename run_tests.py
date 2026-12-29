#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""test_pwa.js 를 QuickJS(파이썬 quickjs 패키지)로 실행한다. Node 가 없어도 검증 가능.

    python3 run_tests.py

종료 코드 0 = 전체 통과, 1 = 실패.
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def read(path):
    with open(os.path.join(HERE, path), "r", encoding="utf-8") as f:
        return f.read()


def main():
    try:
        import quickjs  # type: ignore
    except Exception:
        # quickjs 패키지가 없으면 Node 로 시도
        print("[run_tests] python quickjs 패키지가 없어 Node 로 실행합니다.")
        sys.exit(subprocess.call(["node", os.path.join(HERE, "test_pwa.js")]))

    sources = {
        "saju": read("saju.js"),
        "content": read("content.js"),
        "golden": read("fixtures/golden.json"),
    }
    test_src = read("test_pwa.js")

    ctx = quickjs.Context()
    ctx.set_memory_limit(256 * 1024 * 1024)
    ctx.set_max_stack_size(4 * 1024 * 1024)
    ctx.eval("""
        globalThis.__logs = [];
        globalThis.console = {
          log: function(){
            var a = [];
            for (var i = 0; i < arguments.length; i++) a.push(String(arguments[i]));
            globalThis.__logs.push(a.join(' '));
          }
        };
    """)
    ctx.eval("globalThis.__SOURCES__ = " + json.dumps(sources))
    ctx.eval(test_src)

    logs = json.loads(ctx.eval("JSON.stringify(globalThis.__logs || [])"))
    for line in logs:
        print(line)

    try:
        result = json.loads(ctx.eval("JSON.stringify(globalThis.__TEST_RESULT__ || null)"))
    except Exception as e:
        print("[run_tests] 결과를 읽지 못했습니다:", e)
        sys.exit(1)
    if not result or not result.get("ok"):
        sys.exit(1)
    sys.exit(0)


if __name__ == "__main__":
    main()
