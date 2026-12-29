#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""test_ui.js 를 QuickJS 로 실행 (UI 스모크 테스트).

    python3 run_ui_test.py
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
        sys.exit(subprocess.call(["node", os.path.join(HERE, "test_ui.js")]))

    sources = {
        "html": read("index.html"),
        "app": read("app.js"),
        "saju": read("saju.js"),
        "content": read("content.js"),
    }
    test_src = read("test_ui.js")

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
        result = json.loads(ctx.eval("JSON.stringify(globalThis.__UI_TEST_RESULT__ || null)"))
    except Exception as e:
        print("[run_ui_test] 결과를 읽지 못했습니다:", e)
        sys.exit(1)
    sys.exit(0 if (result and result.get("ok")) else 1)


if __name__ == "__main__":
    main()
